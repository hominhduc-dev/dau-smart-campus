import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from "@nestjs/common";
import { and, asc, eq, inArray, isNotNull, like, sql } from "drizzle-orm";
import type { AuthUser } from "../auth/auth.js";
import { type Db, InjectDb, type Tx } from "../db/db.module.js";
import { auditLogs, equipment, idempotencyKeys, incidents, outboxEvents, rooms } from "../db/schema.js";
import { OPEN_STATUSES } from "../domain/lifecycle.js";
import type { CreateEquipment, UpdateEquipment } from "./equipment.schemas.js";

type EquipmentRow = typeof equipment.$inferSelect;

/** Thiết bị hỏng từ ngần này lần trong 90 ngày → gợi ý thay thế (luật cố định, D20) */
export const REPLACE_THRESHOLD = 3;

/** Ghi sự kiện thiết bị vào outbox – chỉ quản lý nhận (không có reporterId/assigneeId, xem audienceOf) */
async function emit(tx: Tx, type: string, code: string, payload: Record<string, unknown>) {
  await tx.insert(outboxEvents).values({ type, aggregateId: code, payload: { equipmentCode: code, ...payload } });
}

/** Thống kê sự cố theo thiết bị: số lần hỏng 90 ngày, lần gần nhất, số sự cố đang mở */
function incidentStats(db: Db | Tx) {
  return db
    .select({
      code: incidents.equipmentCode,
      failures90d: sql<number>`count(*) filter (where ${incidents.createdAt} >= now() - interval '90 days')::int`.as("failures90d"),
      lastIncidentAt: sql<Date | null>`max(${incidents.createdAt})`.as("last_incident_at"),
      openIncidents: sql<number>`count(*) filter (where ${inArray(incidents.status, OPEN_STATUSES)})::int`.as("open_incidents"),
    })
    .from(incidents)
    .where(isNotNull(incidents.equipmentCode))
    .groupBy(incidents.equipmentCode)
    .as("stats");
}

@Injectable()
export class EquipmentService {
  constructor(@InjectDb() private readonly db: Db) {}

  /** GET /equipment?roomCode= – kèm số liệu sự cố tính từ bảng incidents (không có cột giả) */
  async list(roomCode?: string) {
    const stats = incidentStats(this.db);
    const rows = await this.db
      .select({
        code: equipment.code,
        name: equipment.name,
        roomCode: equipment.roomCode,
        status: equipment.status,
        failures90d: stats.failures90d,
        lastIncidentAt: stats.lastIncidentAt,
        openIncidents: stats.openIncidents,
      })
      .from(equipment)
      .leftJoin(stats, eq(stats.code, equipment.code))
      .where(roomCode ? eq(equipment.roomCode, roomCode) : undefined)
      .orderBy(asc(equipment.roomCode), asc(equipment.code));
    return rows.map((r) => {
      const failures90d = r.failures90d ?? 0;
      return {
        ...r,
        failures90d,
        openIncidents: r.openIncidents ?? 0,
        lastIncidentAt: r.lastIncidentAt ? new Date(r.lastIncidentAt).toISOString() : null,
        replaceSuggested: failures90d >= REPLACE_THRESHOLD,
      };
    });
  }

  /** GET /equipment/:code – công khai, cho trang báo sự cố mở từ QR thiết bị */
  async publicDetail(code: string) {
    const [row] = await this.db
      .select({ code: equipment.code, name: equipment.name, roomCode: equipment.roomCode, roomSlug: rooms.slug, status: equipment.status })
      .from(equipment)
      .innerJoin(rooms, eq(rooms.code, equipment.roomCode))
      .where(eq(equipment.code, code))
      .limit(1);
    if (!row) throw new NotFoundException("Không có thiết bị này");
    const [stat] = await this.db
      .select({ n: sql<number>`count(*)::int` })
      .from(incidents)
      .where(and(eq(incidents.equipmentCode, code), sql`${incidents.createdAt} >= now() - interval '90 days'`));
    return { ...row, failures90d: stat?.n ?? 0 };
  }

  /**
   * POST /equipment – idempotent theo Idempotency-Key. Mã do server sinh trong transaction có khoá dòng phòng,
   * nên hai yêu cầu song song cho cùng phòng không lấy trùng số. Thiết bị + outbox + audit cùng một transaction.
   */
  async create(user: AuthUser, key: string, body: CreateEquipment): Promise<{ equipment: EquipmentRow; duplicate: boolean }> {
    return this.db.transaction(async (tx) => {
      const [room] = await tx.select().from(rooms).where(eq(rooms.code, body.roomCode)).for("update").limit(1);
      if (!room) throw new UnprocessableEntityException(`Không có phòng ${body.roomCode}`);

      const prefix = `TB-${room.slug.toUpperCase()}-`;
      const taken = await tx.select({ code: equipment.code }).from(equipment).where(like(equipment.code, `${prefix}%`));
      const max = Math.max(0, ...taken.map((t) => Number(t.code.slice(prefix.length))).filter(Number.isInteger));
      const code = `${prefix}${String(max + 1).padStart(2, "0")}`;

      const claimed = await tx
        .insert(idempotencyKeys)
        .values({ key, userId: user.id, scope: "equipment.create", resourceId: code })
        .onConflictDoNothing()
        .returning();
      if (claimed.length === 0) {
        const [prev] = await tx.select().from(idempotencyKeys).where(eq(idempotencyKeys.key, key)).limit(1);
        if (prev.userId !== user.id || prev.scope !== "equipment.create") throw new ConflictException("Idempotency-Key đã được dùng cho một yêu cầu khác");
        const [existing] = await tx.select().from(equipment).where(eq(equipment.code, prev.resourceId)).limit(1);
        return { equipment: existing, duplicate: true };
      }

      const [row] = await tx.insert(equipment).values({ code, name: body.name, roomCode: room.code, status: body.status }).returning();
      await emit(tx, "equipment.created", code, { roomCode: room.code, name: body.name, status: body.status });
      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "equipment.create",
        objectType: "equipment",
        objectId: code,
        diff: { roomCode: room.code, name: body.name, status: body.status },
      });
      return { equipment: row, duplicate: false };
    });
  }

  /**
   * PATCH /equipment/:code – đổi tên, chuyển phòng, đổi trạng thái.
   * - Tên/trạng thái/phòng khác bản quản lý đang thấy → 409 EQUIPMENT_CHANGED.
   * - Chuyển phòng khi còn sự cố đang mở → 409 MOVE_BLOCKED (sự cố gắn với phòng cũ).
   * - Đặt "Hoạt động" khi còn sự cố đang mở → 409 OPEN_INCIDENTS, trừ khi acknowledgeOpenIncidents.
   * Mã thiết bị không đổi khi chuyển phòng: QR đã dán vẫn dùng được.
   */
  async update(user: AuthUser, code: string, body: UpdateEquipment): Promise<{ equipment: EquipmentRow; changed: boolean }> {
    return this.db.transaction(async (tx) => {
      const [cur] = await tx.select().from(equipment).where(eq(equipment.code, code)).for("update").limit(1);
      if (!cur) throw new NotFoundException("Không có thiết bị này");
      if (cur.name !== body.expected.name || cur.status !== body.expected.status || cur.roomCode !== body.expected.roomCode) {
        throw new ConflictException({ statusCode: 409, code: "EQUIPMENT_CHANGED", message: "Thiết bị vừa được người khác cập nhật – xem lại trước khi lưu" });
      }

      const changes: Record<string, [unknown, unknown]> = {};
      if (body.name !== undefined && body.name !== cur.name) changes.name = [cur.name, body.name];
      if (body.roomCode !== undefined && body.roomCode !== cur.roomCode) changes.roomCode = [cur.roomCode, body.roomCode];
      if (body.status !== undefined && body.status !== cur.status) changes.status = [cur.status, body.status];
      if (Object.keys(changes).length === 0) return { equipment: cur, changed: false };

      if (changes.roomCode) {
        const [room] = await tx.select({ code: rooms.code }).from(rooms).where(eq(rooms.code, body.roomCode!)).limit(1);
        if (!room) throw new UnprocessableEntityException(`Không có phòng ${body.roomCode}`);
      }
      if (changes.roomCode || (changes.status && body.status === "OK")) {
        const open = await tx
          .select({ id: incidents.id })
          .from(incidents)
          .where(and(eq(incidents.equipmentCode, code), inArray(incidents.status, OPEN_STATUSES)))
          .orderBy(asc(incidents.id));
        const ids = open.map((o) => o.id);
        if (ids.length && changes.roomCode) {
          throw new ConflictException({ statusCode: 409, code: "MOVE_BLOCKED", message: `Thiết bị còn sự cố đang mở (${ids.join(", ")}) – xử lý xong trước khi chuyển phòng`, incidentIds: ids });
        }
        if (ids.length && changes.status && !body.acknowledgeOpenIncidents) {
          throw new ConflictException({
            statusCode: 409,
            code: "OPEN_INCIDENTS",
            message: `Thiết bị còn sự cố đang mở (${ids.join(", ")}) – vẫn đặt "Hoạt động"?`,
            incidentIds: ids,
          });
        }
      }

      const [row] = await tx
        .update(equipment)
        .set({ name: body.name ?? cur.name, roomCode: body.roomCode ?? cur.roomCode, status: body.status ?? cur.status })
        .where(eq(equipment.code, code))
        .returning();
      await emit(tx, "equipment.updated", code, { roomCode: row.roomCode, status: row.status, changes });
      await tx.insert(auditLogs).values({ actorId: user.id, actorLabel: user.name, action: "equipment.update", objectType: "equipment", objectId: code, diff: changes });
      return { equipment: row, changed: true };
    });
  }
}
