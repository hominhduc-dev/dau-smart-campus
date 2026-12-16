import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Headers,
  HttpCode,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
  Res,
  UnprocessableEntityException,
} from "@nestjs/common";
import { and, desc, eq, gte, inArray, isNull, or, sql } from "drizzle-orm";
import type { Response } from "express";
import { z } from "zod";
import { type AuthUser, CurrentUser, Roles } from "../auth/auth.js";
import { type Db, InjectDb, type Tx } from "../db/db.module.js";
import { alertAcks, alerts, auditLogs, idempotencyKeys, incidents, outboxEvents, rooms, staff, users } from "../db/schema.js";
import { type AlertKindCode, PRESENCE_HOURS, type Target, ZONES, type ZoneCode, selectAudience } from "../domain/audience.js";
import { IdempotencyKey } from "../incidents/incidents.schemas.js";

const ZoneEnum = z.enum(Object.keys(ZONES) as [ZoneCode, ...ZoneCode[]]);
const KindEnum = z.enum(["CAMPUS", "FACULTY", "CLASS", "AREA", "PERSONAL", "EMERGENCY"]);
/** Tiêu chí người nhận (FR-ALERT-06): khu vực cho AREA/EMERGENCY, đơn vị cho FACULTY/CLASS, người cho PERSONAL */
const TargetSchema = z.object({
  zone: ZoneEnum.optional(),
  unit: z.string().trim().min(2).max(80).optional(),
  userId: z.string().trim().min(1).max(40).optional(),
});
const targetOk = (kind: AlertKindCode, t: Target) =>
  kind === "AREA" ? !!t.zone : kind === "FACULTY" || kind === "CLASS" ? !!t.unit : kind === "PERSONAL" ? !!t.userId : true;
const TARGET_MSG = "Chọn khu vực (theo khu vực), nhập khoa/lớp (theo khoa/lớp) hoặc chọn người nhận (cá nhân)";

export const AudienceQuery = z
  .object({ kind: KindEnum, zone: ZoneEnum.optional(), unit: z.string().trim().max(80).optional(), userId: z.string().trim().max(40).optional() })
  .refine((q) => targetOk(q.kind, q), { message: TARGET_MSG });

export const CreateAlertBody = z
  .object({
    kind: KindEnum,
    target: TargetSchema.default({}),
    level: z.enum(["CRITICAL", "WARNING", "INFO"]),
    area: z.string().trim().min(2).max(160),
    title: z.string().trim().min(4).max(160),
    body: z.string().trim().min(4).max(2000),
    incidentId: z.string().regex(/^SC-\d{4,}$/).optional(),
    requireAck: z.boolean().default(false),
    /** Người phát tick "Tôi xác nhận" – bắt buộc với cảnh báo khẩn (AI chỉ đề xuất) */
    confirm: z.boolean().default(false),
  })
  .refine((b) => !isEmergencyAlert(b) || b.confirm, { message: "Cảnh báo khẩn cần người có thẩm quyền xác nhận", path: ["confirm"] })
  .refine((b) => targetOk(b.kind, b.target), { message: TARGET_MSG, path: ["target"] });
/**
 * Cảnh báo khẩn = loại EMERGENCY hoặc mức CRITICAL ("Nghiêm trọng – sơ tán") ở bất kỳ loại nào (D43):
 * bắt buộc xác nhận, yêu cầu báo an toàn, phát `alert.emergency` (web mở toàn màn hình, Web Push khẩn).
 */
export function isEmergencyAlert(b: { kind: string; level: string }): boolean {
  return b.kind === "EMERGENCY" || b.level === "CRITICAL";
}

export const AckBody = z.object({ status: z.enum(["SEEN", "SAFE", "HELP"]) });
const AlertId = z.string().regex(/^ALERT-\d{4,}$/, "Mã cảnh báo dạng ALERT-0043");

/** Sự kiện thông báo phát cho mọi người dùng đang kết nối (cờ broadcast – xem audienceOf) */
async function emit(tx: Tx, type: string, alertId: string, payload: Record<string, unknown>) {
  await tx.insert(outboxEvents).values({ type, aggregateId: alertId, payload: { alertId, ...payload } });
}

@Injectable()
export class AlertsService {
  constructor(@InjectDb() readonly db: Db) {}

  /**
   * Người nhận theo loại + tiêu chí (domain/audience.ts). null = mọi người.
   * "Trong khu vực" = có hoạt động ở phòng thuộc khu vực trong PRESENCE_HOURS giờ (báo / theo dõi / được giao sự cố)
   * hoặc là KTV đang trong ca phụ trách tầng có phòng thuộc khu vực.
   */
  async audience(q: Db | Tx, kind: AlertKindCode, target: Target): Promise<{ ids: string[] | null; count: number }> {
    const active = await q.select({ id: users.id, role: users.role, unit: users.unit }).from(users).where(eq(users.active, true));
    const present = new Set<string>();
    const zone = target.zone ?? "MAIN";
    if ((kind === "AREA" || kind === "EMERGENCY") && zone !== "MAIN") {
      const inZone = (await q.select().from(rooms)).filter(ZONES[zone].has);
      const codes = inZone.map((r) => r.code);
      const floors = [...new Set(inZone.map((r) => r.floor))];
      const since = new Date(Date.now() - PRESENCE_HOURS * 3_600_000);
      const recent = codes.length
        ? await q
            .select({ reporterId: incidents.reporterId, assigneeId: incidents.assigneeId, followerIds: incidents.followerIds })
            .from(incidents)
            .where(and(inArray(incidents.roomCode, codes), or(gte(incidents.createdAt, since), gte(incidents.updatedAt, since))))
        : [];
      for (const r of recent) for (const id of [r.reporterId, r.assigneeId, ...r.followerIds]) if (id) present.add(id);
      if (floors.length) {
        for (const s of await q.select({ id: staff.userId }).from(staff).where(and(eq(staff.onShift, true), inArray(staff.floor, floors)))) present.add(s.id);
      }
    }
    const ids = selectAudience(
      kind,
      target,
      active.map((u) => ({ ...u, present: present.has(u.id) })),
    );
    return { ids, count: ids ? ids.length : active.length };
  }

  /** POST /alerts – idempotent theo Idempotency-Key; thông báo + outbox + audit cùng một transaction */
  async create(user: AuthUser, key: string, b: z.infer<typeof CreateAlertBody>) {
    return this.db.transaction(async (tx) => {
      if (b.incidentId) {
        const [inc] = await tx.select({ id: incidents.id }).from(incidents).where(eq(incidents.id, b.incidentId)).limit(1);
        if (!inc) throw new UnprocessableEntityException(`Không có sự cố ${b.incidentId}`);
      }
      const [{ seq }] = await tx.execute<{ seq: number }>(sql`SELECT nextval(pg_get_serial_sequence('alerts', 'seq'))::int AS seq`).then((r) => r.rows);
      const id = `ALERT-${String(seq).padStart(4, "0")}`;
      const claimed = await tx.insert(idempotencyKeys).values({ key, userId: user.id, scope: "alert.create", resourceId: id }).onConflictDoNothing().returning();
      if (!claimed.length) {
        const [prev] = await tx.select().from(idempotencyKeys).where(eq(idempotencyKeys.key, key)).limit(1);
        if (prev.userId !== user.id || prev.scope !== "alert.create") throw new ConflictException("Idempotency-Key đã được dùng cho một yêu cầu khác");
        const [existing] = await tx.select().from(alerts).where(eq(alerts.id, prev.resourceId)).limit(1);
        return { alert: existing, duplicate: true };
      }

      const { ids, count: n } = await this.audience(tx, b.kind, b.target);
      if (b.kind === "PERSONAL" && !ids?.includes(b.target.userId!)) throw new UnprocessableEntityException("Không có người nhận này (hoặc tài khoản đã khoá)");
      const emergency = isEmergencyAlert(b);
      const [alert] = await tx
        .insert(alerts)
        .values({
          id,
          seq,
          kind: b.kind,
          level: b.level,
          area: b.area,
          title: b.title,
          body: b.body,
          incidentId: b.incidentId,
          requireAck: emergency || b.requireAck,
          recipients: n,
          audienceIds: ids,
          target: b.target,
          createdBy: user.id,
          confirmedBy: emergency ? user.id : null,
        })
        .returning();
      await emit(tx, emergency ? "alert.emergency" : "alert.sent", id, {
        ...(ids ? { audienceIds: ids } : { broadcast: true }),
        kind: b.kind,
        level: b.level,
        area: b.area,
        title: b.title,
        body: b.body, // nội dung cho Web Push (PushService)
        requireAck: alert.requireAck,
      });
      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: emergency ? "alert.emergency" : "alert.send",
        objectType: "alert",
        objectId: id,
        diff: { kind: b.kind, level: b.level, area: b.area, target: b.target, recipients: n, confirmedBy: alert.confirmedBy },
      });
      return { alert, duplicate: false };
    });
  }

  /** GET /alerts – 30 thông báo mới nhất, kèm trạng thái xác nhận của chính người hỏi */
  list(user: AuthUser) {
    return this.db
      .select({
        id: alerts.id,
        kind: alerts.kind,
        level: alerts.level,
        area: alerts.area,
        title: alerts.title,
        body: alerts.body,
        incidentId: alerts.incidentId,
        requireAck: alerts.requireAck,
        recipients: alerts.recipients,
        createdAt: alerts.createdAt,
        resolvedAt: alerts.resolvedAt,
        confirmedByName: users.name,
        myAck: sql<string | null>`(SELECT status FROM alert_acks a WHERE a.alert_id = ${alerts.id} AND a.user_id = ${user.id})`,
      })
      .from(alerts)
      .leftJoin(users, eq(users.id, alerts.confirmedBy))
      // FR-ALERT-06: chỉ thông báo gửi tới mình (hoặc gửi mọi người); quản lý xem tất cả
      .where(user.role === "MANAGER" ? undefined : or(isNull(alerts.audienceIds), sql`${user.id} = ANY(${alerts.audienceIds})`))
      .orderBy(desc(alerts.createdAt))
      .limit(30);
  }

  /** POST /alerts/:id/ack – xem / an toàn / cần hỗ trợ; ghi đè trạng thái mới nhất, "đã xem" không ghi đè an toàn/cần hỗ trợ */
  async ack(user: AuthUser, id: string, status: "SEEN" | "SAFE" | "HELP") {
    return this.db.transaction(async (tx) => {
      const [alert] = await tx.select().from(alerts).where(eq(alerts.id, id)).limit(1);
      if (!alert || (user.role !== "MANAGER" && alert.audienceIds && !alert.audienceIds.includes(user.id))) throw new NotFoundException(`Không có thông báo ${id}`);
      const [row] = await tx
        .insert(alertAcks)
        .values({ alertId: id, userId: user.id, status })
        .onConflictDoUpdate({
          target: [alertAcks.alertId, alertAcks.userId],
          set: { status: sql`CASE WHEN excluded.status = 'SEEN' THEN ${alertAcks.status} ELSE excluded.status END`, at: sql`now()` },
        })
        .returning();
      // Chỉ phát cho điều phối (không có cờ broadcast, không có người liên quan)
      await emit(tx, "alert.ack", id, { status: row.status, userId: user.id, userName: user.name });
      if (row.status === "HELP") {
        await tx.insert(auditLogs).values({ actorId: user.id, actorLabel: user.name, action: "alert.help", objectType: "alert", objectId: id, diff: { status: "HELP" } });
      }
      return row;
    });
  }

  /** GET /alerts/:id/stats – theo dõi realtime sau khi phát */
  async stats(id: string) {
    const [alert] = await this.db.select().from(alerts).where(eq(alerts.id, id)).limit(1);
    if (!alert) throw new NotFoundException(`Không có thông báo ${id}`);
    const rows = await this.db
      .select({ status: alertAcks.status, n: sql<number>`count(*)::int` })
      .from(alertAcks)
      .where(eq(alertAcks.alertId, id))
      .groupBy(alertAcks.status);
    const helpUsers = await this.db
      .select({ id: users.id, name: users.name, unit: users.unit, at: alertAcks.at })
      .from(alertAcks)
      .innerJoin(users, eq(users.id, alertAcks.userId))
      .where(and(eq(alertAcks.alertId, id), eq(alertAcks.status, "HELP")))
      .orderBy(desc(alertAcks.at));
    const by = Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<Record<"SEEN" | "SAFE" | "HELP", number>>;
    const safe = by.SAFE ?? 0;
    const help = by.HELP ?? 0;
    return { id, recipients: alert.recipients, seen: (by.SEEN ?? 0) + safe + help, safe, help, resolvedAt: alert.resolvedAt, helpUsers };
  }

  /** POST /alerts/:id/resolve – kết thúc cảnh báo khẩn, ứng dụng người dùng tắt banner */
  async resolve(user: AuthUser, id: string) {
    return this.db.transaction(async (tx) => {
      const [u] = await tx.update(alerts).set({ resolvedAt: new Date() }).where(and(eq(alerts.id, id), isNull(alerts.resolvedAt))).returning();
      if (!u) throw new ConflictException("Thông báo không tồn tại hoặc đã kết thúc");
      await emit(tx, "alert.resolved", id, { ...(u.audienceIds ? { audienceIds: u.audienceIds } : { broadcast: true }), kind: u.kind });
      await tx.insert(auditLogs).values({ actorId: user.id, actorLabel: user.name, action: "alert.resolve", objectType: "alert", objectId: id, diff: null });
      return u;
    });
  }
}

@Controller("alerts")
export class AlertsController {
  constructor(private readonly alerts: AlertsService) {}

  @Post()
  @Roles("MANAGER")
  async create(
    @CurrentUser() user: AuthUser,
    @Headers("idempotency-key") rawKey: string | undefined,
    @Body({ schema: CreateAlertBody }) body: z.infer<typeof CreateAlertBody>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const key = IdempotencyKey.safeParse(rawKey);
    if (!key.success) throw new BadRequestException(key.error.issues[0]?.message ?? "Thiếu header Idempotency-Key");
    const r = await this.alerts.create(user, key.data, body);
    res.status(r.duplicate ? 200 : 201);
    return { id: r.alert.id, duplicate: r.duplicate, alert: r.alert };
  }

  /** Xem trước số người nhận trước khi phát (FR-ALERT-06) */
  @Get("audience")
  @Roles("MANAGER")
  async preview(@Query({ schema: AudienceQuery }) q: z.infer<typeof AudienceQuery>) {
    const { count } = await this.alerts.audience(this.alerts.db, q.kind, q);
    return { recipients: count };
  }

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.alerts.list(user);
  }

  @Post(":id/ack")
  @HttpCode(200)
  ack(@CurrentUser() user: AuthUser, @Param("id", { schema: AlertId }) id: string, @Body({ schema: AckBody }) body: z.infer<typeof AckBody>) {
    return this.alerts.ack(user, id, body.status);
  }

  @Get(":id/stats")
  @Roles("MANAGER")
  stats(@Param("id", { schema: AlertId }) id: string) {
    return this.alerts.stats(id);
  }

  @Post(":id/resolve")
  @Roles("MANAGER")
  @HttpCode(200)
  resolve(@CurrentUser() user: AuthUser, @Param("id", { schema: AlertId }) id: string) {
    return this.alerts.resolve(user, id);
  }
}

@Module({ controllers: [AlertsController], providers: [AlertsService] })
export class AlertsModule {}
