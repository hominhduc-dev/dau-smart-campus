import { ConflictException, ForbiddenException, Injectable, NotFoundException, UnprocessableEntityException } from "@nestjs/common";
import { and, asc, desc, eq, getTableColumns, inArray, or, sql } from "drizzle-orm";
import { type Db, InjectDb, type Tx } from "../db/db.module.js";
import { deadlineCalculator } from "../db/settings.js";
import {
  auditLogs,
  categories,
  equipment,
  hiddenChats,
  idempotencyKeys,
  incidentStatusEvents,
  incidents,
  messages,
  outboxEvents,
  rooms,
  slaPolicies,
  staff,
  users,
  workReports,
  type IncidentStatus,
  type Priority,
  type StatusEventMeta,
} from "../db/schema.js";
import type { AuthUser } from "../auth/auth.js";
import { classifyByRules } from "../domain/classify.js";
import { scoreCandidates } from "../domain/dispatch.js";
import { ESCALATION_TARGET, nextEscalationLevel, reprioritize, resumeDeadline } from "../domain/sla.js";
import { AI_SOURCE_VI, PRIORITY_VI } from "../domain/labels.js";
import {
  ASSIGNABLE,
  OPEN_STATUSES,
  REPORT_OUTCOME,
  SYSTEM_TEXT,
  checkReport,
  checkTransition,
  overdueRevertTarget,
  type Relation,
  type ReportOutcome,
} from "../domain/lifecycle.js";
import { parseQr, requiresPresence } from "../domain/presence.js";
import { DEDUPE_WINDOW_MIN, MERGEABLE, findDuplicate } from "../domain/dedupe.js";
import type { ClassificationRef, CreateIncident, Escalate, Reclassify, Transition } from "./incidents.schemas.js";

type IncidentRow = typeof incidents.$inferSelect;

/** Ghi một domain event vào outbox – luôn gọi bên trong transaction nghiệp vụ */
async function emit(tx: Tx, type: string, incidentId: string, payload: Record<string, unknown>) {
  await tx.insert(outboxEvents).values({ type, aggregateId: incidentId, payload: { incidentId, ...payload } });
}

const formatId = (seq: number) => `SC-${String(seq).padStart(4, "0")}`;
const clock = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Ho_Chi_Minh" });

/** Duyệt phân loại: sự cố đã xong thì thôi; phân loại khác bản quản lý đang thấy (AI vừa đổi) → 409 */
function assertReviewable(inc: IncidentRow, expected?: ClassificationRef) {
  if (inc.status === "RESOLVED") throw new ConflictException("Sự cố đã hoàn thành – không duyệt phân loại nữa");
  if (expected && (inc.category !== expected.category || inc.priority !== expected.priority || inc.aiSource !== expected.aiSource)) {
    throw new ConflictException({
      statusCode: 409,
      code: "CLASSIFICATION_CHANGED",
      message: "Phân loại vừa thay đổi (AI hoặc người khác vừa cập nhật) – xem lại trước khi duyệt",
    });
  }
}

@Injectable()
export class IncidentsService {
  constructor(@InjectDb() private readonly db: Db) {}

  /**
   * POST /incidents – tạo sự cố, idempotent theo Idempotency-Key.
   * Khoá, sự cố, lịch sử, tin nhắn hệ thống, outbox và audit ghi trong CÙNG một transaction:
   * hoặc tất cả cùng có, hoặc không có gì (RQ1 – không mất sự kiện, không tạo trùng).
   */
  async create(user: AuthUser, key: string, body: CreateIncident): Promise<{ incident: IncidentRow; duplicate: boolean; merged: boolean }> {
    return this.db.transaction(async (tx) => {
      // Khoá dòng phòng: các báo cáo cùng phòng xếp hàng, nên hai người báo cùng lúc vẫn gộp đúng (FR-REP-07)
      const [room] = await tx.select().from(rooms).where(eq(rooms.code, body.roomCode)).limit(1).for("update");
      if (!room) throw new UnprocessableEntityException(`Không có phòng ${body.roomCode}`);
      if (body.equipmentCode) {
        const [eqp] = await tx.select().from(equipment).where(eq(equipment.code, body.equipmentCode)).limit(1);
        if (!eqp || eqp.roomCode !== room.code) throw new UnprocessableEntityException("Thiết bị không thuộc phòng đã chọn");
      }

      // Gửi lại cùng khoá → trả đúng kết quả lần đầu (tạo mới hoặc đã gộp)
      const [seen] = await tx.select().from(idempotencyKeys).where(eq(idempotencyKeys.key, key)).limit(1);
      if (seen) return this.replay(tx, user, seen);

      const cats = await tx.select().from(categories);
      const ai = classifyByRules(`${body.title} ${body.description}`, cats, body.categoryHint);

      // Gộp báo cáo trùng: cùng phòng, cùng thiết bị (hoặc cùng danh mục), sự cố còn mở và mới tạo gần đây
      const now = new Date();
      const windowMin = Number(process.env.DEDUPE_WINDOW_MIN ?? DEDUPE_WINDOW_MIN);
      const open =
        windowMin > 0
          ? await tx
              .select()
              .from(incidents)
              .where(and(eq(incidents.roomCode, room.code), inArray(incidents.status, MERGEABLE), sql`${incidents.createdAt} >= ${new Date(now.getTime() - windowMin * 60_000)}`))
          : [];
      const hit = findDuplicate({ roomCode: room.code, equipmentCode: body.equipmentCode, category: ai.category }, open, now, windowMin);
      if (hit) {
        const target = open.find((i) => i.id === hit.id)!;
        await tx.insert(idempotencyKeys).values({ key, userId: user.id, scope: "incident.create", resourceId: target.id });
        const follow = target.reporterId !== user.id && !target.followerIds.includes(user.id);
        const [merged] = await tx
          .update(incidents)
          .set({
            duplicates: target.duplicates + 1,
            photos: Math.min(99, target.photos + Math.max(body.photos, body.photoUrls.length)),
            photoUrls: [...target.photoUrls, ...body.photoUrls].slice(0, 10),
            followerIds: follow ? [...target.followerIds, user.id] : target.followerIds,
            updatedAt: now,
          })
          .where(eq(incidents.id, target.id))
          .returning();
        await tx.insert(messages).values({
          incidentId: target.id,
          kind: "SYSTEM",
          text: `Gộp báo cáo trùng của ${user.name}: “${body.title}”${body.photos ? ` (+${body.photos} ảnh)` : ""} – sự cố này đã có ${merged.duplicates + 1} báo cáo`,
        });
        await emit(tx, "incident.duplicate_merged", target.id, {
          reporterId: target.reporterId,
          assigneeId: target.assigneeId,
          followerId: user.id,
          duplicates: merged.duplicates,
          photos: merged.photos,
        });
        await tx.insert(auditLogs).values({
          actorId: user.id,
          actorLabel: user.name,
          action: "incident.merge_duplicate",
          objectType: "incident",
          objectId: target.id,
          diff: { duplicates: [target.duplicates, merged.duplicates], title: body.title, equipmentCode: body.equipmentCode ?? null, category: ai.category },
        });
        return { incident: merged, duplicate: false, merged: true };
      }

      // Cấp mã trước để ghi khoá idempotency. Request trùng khoá chạy song song sẽ chờ ở dòng INSERT
      // (unique key) tới khi transaction đầu commit, rồi rơi vào nhánh "đã có".
      const [{ seq }] = await tx.execute<{ seq: number }>(sql`SELECT nextval(pg_get_serial_sequence('incidents', 'seq'))::int AS seq`).then((r) => r.rows);
      const id = formatId(seq);
      const claimed = await tx
        .insert(idempotencyKeys)
        .values({ key, userId: user.id, scope: "incident.create", resourceId: id })
        .onConflictDoNothing()
        .returning();

      if (claimed.length === 0) {
        const [prev] = await tx.select().from(idempotencyKeys).where(eq(idempotencyKeys.key, key)).limit(1);
        return this.replay(tx, user, prev);
      }
      const [policy] = await tx.select().from(slaPolicies).where(eq(slaPolicies.priority, ai.priority)).limit(1);
      const slaDeadline = (await deadlineCalculator(tx))(new Date(), policy?.minutes ?? 1440, ai.priority);

      const [incident] = await tx
        .insert(incidents)
        .values({
          id,
          seq,
          title: body.title,
          description: body.description,
          roomCode: room.code,
          equipmentCode: body.equipmentCode,
          reporterId: user.id,
          category: ai.category,
          priority: ai.priority,
          aiSource: ai.source,
          aiConfidence: ai.confidence,
          aiNote: ai.note,
          photos: Math.max(body.photos, body.photoUrls.length),
          photoUrls: body.photoUrls,
          slaDeadline,
        })
        .returning();

      await tx.insert(incidentStatusEvents).values({ incidentId: id, to: "NEW", actorId: user.id, actorLabel: user.name });
      await tx.insert(messages).values({ incidentId: id, kind: "SYSTEM", text: `Hệ thống đã tạo luồng trao đổi cho sự cố #${id}` });
      await emit(tx, "incident.created", id, {
        reporterId: user.id,
        roomCode: room.code,
        floor: room.floor,
        category: ai.category,
        priority: ai.priority,
        slaDeadline: slaDeadline.toISOString(),
      });
      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "incident.create",
        objectType: "incident",
        objectId: id,
        diff: { roomCode: room.code, equipmentCode: body.equipmentCode ?? null, category: ai.category, priority: ai.priority, aiSource: ai.source },
      });
      return { incident, duplicate: false, merged: false };
    });
  }

  /** Khoá idempotency đã dùng: trả bản ghi lần đầu. Đã gộp ⇔ khoá ghi sau thời điểm tạo sự cố (tạo mới thì cùng transaction, cùng now()) */
  private async replay(tx: Tx, user: AuthUser, prev: typeof idempotencyKeys.$inferSelect) {
    if (prev.userId !== user.id || prev.scope !== "incident.create") {
      throw new ConflictException("Idempotency-Key đã được dùng cho một yêu cầu khác");
    }
    const [existing] = await tx.select().from(incidents).where(eq(incidents.id, prev.resourceId)).limit(1);
    return { incident: existing, duplicate: true, merged: prev.createdAt.getTime() > existing.createdAt.getTime() };
  }

  /** Tên người báo và KTV đi kèm sự cố – tài khoản tạo mới không có trong dữ liệu giả lập của web */
  private static readonly PEOPLE = {
    reporterName: sql<string | null>`(SELECT u.name FROM users u WHERE u.id = ${incidents.reporterId})`,
    assigneeName: sql<string | null>`(SELECT u.name FROM users u WHERE u.id = ${incidents.assigneeId})`,
  };

  /** GET /incidents – SV/GV thấy sự cố mình báo, KTV thấy việc được giao, quản lý thấy tất cả */
  async list(user: AuthUser, status?: IncidentStatus[]) {
    const scope =
      user.role === "MANAGER"
        ? undefined
        : user.role === "TECHNICIAN"
          ? or(eq(incidents.assigneeId, user.id), eq(incidents.reporterId, user.id))
          : or(eq(incidents.reporterId, user.id), sql`${user.id} = ANY(${incidents.followerIds})`);
    const filter = status?.length ? inArray(incidents.status, status) : undefined;
    return this.db
      .select({ ...getTableColumns(incidents), ...IncidentsService.PEOPLE })
      .from(incidents)
      .where(and(scope, filter))
      .orderBy(desc(incidents.createdAt))
      .limit(200);
  }

  /**
   * GET /incidents?detail=true – như list, kèm lịch sử, tin nhắn, báo cáo của từng sự cố (cùng dạng GET /incidents/:id).
   * 4 truy vấn cho cả danh sách thay vì web gọi GET /incidents/:id cho từng sự cố (1 + N yêu cầu, ~4N truy vấn).
   */
  async listDetailed(user: AuthUser, status?: IncidentStatus[]) {
    const rows = await this.list(user, status);
    if (!rows.length) return [];
    const { history, chat, reports } = await this.extrasOf(rows.map((r) => r.id));
    return rows.map((r) => ({ ...r, history: history.get(r.id) ?? [], messages: chat.get(r.id) ?? [], reports: reports.get(r.id) ?? [] }));
  }

  /** GET /incidents/:id – kèm lịch sử trạng thái và tin nhắn */
  async detail(user: AuthUser, id: string) {
    const inc = await this.getVisible(this.db, user, id);
    const [[people], extras] = await Promise.all([
      this.db.select(IncidentsService.PEOPLE).from(incidents).where(eq(incidents.id, id)),
      this.extrasOf([id]),
    ]);
    return { ...inc, ...people, history: extras.history.get(id) ?? [], messages: extras.chat.get(id) ?? [], reports: extras.reports.get(id) ?? [] };
  }

  /** Lịch sử trạng thái, tin nhắn, báo cáo xử lý của các sự cố – mỗi loại một truy vấn, nhóm theo mã sự cố */
  private async extrasOf(ids: string[]) {
    const [history, chat, reports] = await Promise.all([
      this.db.select().from(incidentStatusEvents).where(inArray(incidentStatusEvents.incidentId, ids)).orderBy(asc(incidentStatusEvents.at), asc(incidentStatusEvents.id)),
      this.db
        .select({ incidentId: messages.incidentId, id: messages.id, kind: messages.kind, text: messages.text, at: messages.at, authorId: messages.authorId, authorName: users.name })
        .from(messages)
        .leftJoin(users, eq(users.id, messages.authorId))
        .where(inArray(messages.incidentId, ids))
        .orderBy(asc(messages.at), asc(messages.id)),
      this.db
        .select({
          incidentId: workReports.incidentId,
          id: workReports.id,
          outcome: workReports.outcome,
          note: workReports.note,
          materials: workReports.materials,
          photos: workReports.photos,
          photoUrls: workReports.photoUrls,
          workMin: workReports.workMin,
          technicianId: workReports.technicianId,
          technicianName: users.name,
          createdAt: workReports.createdAt,
        })
        .from(workReports)
        .innerJoin(users, eq(users.id, workReports.technicianId))
        .where(inArray(workReports.incidentId, ids))
        .orderBy(asc(workReports.createdAt), asc(workReports.id)),
    ]);
    // Tin nhắn và báo cáo giữ đúng dạng GET /incidents/:id (không kèm incidentId); lịch sử vốn có incidentId
    return {
      history: groupBy(history, (h) => h.incidentId, (h) => h),
      chat: groupBy(chat, (m) => m.incidentId, ({ incidentId: _, ...m }) => m),
      reports: groupBy(reports, (r) => r.incidentId, ({ incidentId: _, ...r }) => r),
    };
  }

  /**
   * PATCH /incidents/:id/status – kiểm tra máy trạng thái và quyền,
   * khoá dòng (FOR UPDATE) + so phiên bản để hai người bấm cùng lúc không ghi đè nhau.
   */
  async transition(user: AuthUser, id: string, body: Transition) {
    const { to, report } = body;
    const note = body.note?.trim() || undefined;
    return this.db.transaction(async (tx) => {
      const inc = await this.getVisible(tx, user, id, true);
      if (body.version !== undefined && inc.version !== body.version) {
        throw new ConflictException("Sự cố vừa được người khác cập nhật – tải lại để xem trạng thái mới");
      }
      const actor = { role: user.role, relation: relationOf(inc, user) };
      const check = checkTransition(inc.status, to, actor);
      if (!check.ok) {
        if (check.reason === "FORBIDDEN") throw new ForbiddenException("Bạn không được chuyển sự cố sang trạng thái này");
        throw new ConflictException(`Không thể chuyển từ ${inc.status} sang ${to}`);
      }

      // FR-LIFE-07: KTV bắt đầu xử lý phải quét đúng QR của phòng (hoặc thiết bị trong phòng)
      const meta: StatusEventMeta | undefined = requiresPresence(inc.status, to, actor)
        ? { presence: await this.verifyPresence(tx, inc, body.presence?.qr) }
        : undefined;

      // FR-LIFE-08: KTV được giao báo kết quả (khắc phục / tạm hoãn / trả việc) kèm ghi chú, ảnh, vật tư
      const outcome: ReportOutcome | undefined =
        actor.role === "TECHNICIAN" && actor.relation === "assignee" ? (REPORT_OUTCOME as Partial<Record<IncidentStatus, ReportOutcome>>)[to] : undefined;
      if (outcome) {
        const ok = checkReport(outcome, note, report?.photos ?? 0);
        if (!ok.ok) throw new UnprocessableEntityException({ statusCode: 422, code: "REPORT_INCOMPLETE", message: ok.message });
      }

      const now = new Date();
      const [updated] = await tx
        .update(incidents)
        .set({
          status: to,
          version: inc.version + 1,
          updatedAt: now,
          resolvedAt: to === "RESOLVED" ? now : inc.resolvedAt,
          // Trả việc: bỏ người được giao để điều phối phân công lại (đồng hồ SLA vẫn chạy)
          ...(to === "NEW" ? { assigneeId: null } : {}),
          // Tạm hoãn dừng đồng hồ SLA; tiếp tục thì cộng phần đã dừng vào hạn
          ...(to === "ON_HOLD" ? { slaPausedAt: now } : {}),
          ...(inc.status === "ON_HOLD" && inc.slaPausedAt ? { slaDeadline: resumeDeadline(inc.slaDeadline, inc.slaPausedAt, now), slaPausedAt: null } : {}),
        })
        .where(and(eq(incidents.id, id), eq(incidents.version, inc.version)))
        .returning();

      await tx.insert(incidentStatusEvents).values({ incidentId: id, from: inc.status, to, actorId: user.id, actorLabel: user.name, note, meta });
      const reportRow = outcome
        ? {
            incidentId: id,
            technicianId: user.id,
            outcome,
            note: note!,
            materials: report?.materials ?? [],
            photos: Math.max(report?.photos ?? 0, report?.photoUrls?.length ?? 0),
            photoUrls: report?.photoUrls ?? [],
            workMin: report?.workMin ?? null,
          }
        : undefined;
      if (reportRow) await tx.insert(workReports).values(reportRow);

      const text = meta?.presence
        ? `Kỹ thuật viên đã quét QR ${meta.presence.via === "room" ? "phòng" : `thiết bị ${meta.presence.code}`} – có mặt tại ${inc.roomCode}, bắt đầu xử lý`
        : inc.status === "AWAITING_CONFIRMATION" && to === "IN_PROGRESS"
          ? "Chưa khắc phục xong – sự cố mở lại để xử lý tiếp"
          : SYSTEM_TEXT[to];
      if (text) await tx.insert(messages).values({ incidentId: id, kind: "SYSTEM", text: note ? `${text}: ${note}` : text });
      await emit(tx, "incident.status_changed", id, {
        from: inc.status,
        to,
        reporterId: inc.reporterId,
        // Trả việc: vẫn gửi người vừa trả để máy của họ bỏ việc khỏi danh sách
        assigneeId: inc.assigneeId,
        version: updated.version,
        ...(outcome ? { outcome } : {}),
      });
      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "incident.status_change",
        objectType: "incident",
        objectId: id,
        diff: {
          status: [inc.status, to],
          note: note ?? null,
          ...(meta?.presence ? { presence: meta.presence } : {}),
          ...(to === "NEW" ? { assigneeId: [inc.assigneeId, null] } : {}),
          ...(reportRow ? { report: { outcome, materials: reportRow.materials, photos: reportRow.photos, workMin: reportRow.workMin } } : {}),
        },
      });
      return updated;
    });
  }

  /** QR vừa quét phải là QR của phòng sự cố, hoặc của một thiết bị đang đặt trong phòng đó */
  private async verifyPresence(tx: Tx, inc: IncidentRow, qr: string | undefined) {
    const fail = (code: string, message: string, extra: Record<string, unknown> = {}) =>
      new UnprocessableEntityException({ statusCode: 422, code, message, ...extra });
    if (!qr) throw fail("PRESENCE_REQUIRED", `Quét QR tại ${inc.roomCode} để xác nhận có mặt trước khi bắt đầu xử lý`);
    const target = parseQr(qr);
    if (!target) throw fail("QR_INVALID", "Mã QR không phải của hệ thống – quét QR dán ở cửa phòng hoặc trên thiết bị");
    const [hit] =
      target.kind === "room"
        ? await tx.select({ roomCode: rooms.code }).from(rooms).where(eq(rooms.slug, target.slug)).limit(1)
        : await tx.select({ roomCode: equipment.roomCode }).from(equipment).where(eq(equipment.code, target.code)).limit(1);
    if (!hit) throw fail("QR_INVALID", "Không tìm thấy phòng hoặc thiết bị trong mã QR");
    if (hit.roomCode !== inc.roomCode) {
      throw fail("WRONG_ROOM", `Mã QR thuộc ${hit.roomCode}, sự cố ở ${inc.roomCode} – tới đúng phòng rồi quét lại`, { scannedRoom: hit.roomCode });
    }
    return target.kind === "room" ? { via: "room" as const, code: target.slug } : { via: "equipment" as const, code: target.code };
  }

  /** GET /incidents/:id/candidates – bảng điểm điều phối (RQ3) */
  async candidates(id: string) {
    const [inc] = await this.db
      .select({ category: incidents.category, floor: rooms.floor })
      .from(incidents)
      .innerJoin(rooms, eq(rooms.code, incidents.roomCode))
      .where(eq(incidents.id, id))
      .limit(1);
    if (!inc) throw new NotFoundException(`Không có sự cố ${id}`);
    const pool = await this.db
      .select({
        userId: staff.userId,
        name: users.name,
        team: staff.team,
        skills: staff.skills,
        capacity: staff.capacity,
        floor: staff.floor,
        speed: staff.speed,
        openTasks: sql<number>`(SELECT count(*)::int FROM ${incidents} WHERE ${incidents.assigneeId} = ${staff.userId} AND ${inArray(incidents.status, OPEN_STATUSES)})`,
      })
      .from(staff)
      .innerJoin(users, eq(users.id, staff.userId))
      .where(and(eq(staff.onShift, true), eq(users.active, true)));
    return { category: inc.category, floor: inc.floor, candidates: scoreCandidates(inc.category, inc.floor, pool) };
  }

  /** POST /incidents/:id/assign – quản lý phân công (thường chọn người điểm cao nhất) */
  async assign(user: AuthUser, id: string, staffId: string) {
    const { candidates } = await this.candidates(id);
    const pick = candidates.find((c) => c.userId === staffId);
    if (!pick) throw new UnprocessableEntityException("Nhân viên không trong ca hoặc không tồn tại");

    return this.db.transaction(async (tx) => {
      const inc = await this.getVisible(tx, user, id, true);
      if (!ASSIGNABLE.includes(inc.status)) throw new ConflictException(`Không thể phân công khi sự cố ở trạng thái ${inc.status}`);
      const scoreText = pick.score.toFixed(2).replace(".", ",");
      const [updated] = await tx
        .update(incidents)
        .set({ assigneeId: staffId, status: "ASSIGNED", version: inc.version + 1, updatedAt: new Date() })
        .where(and(eq(incidents.id, id), eq(incidents.version, inc.version)))
        .returning();
      await tx
        .insert(incidentStatusEvents)
        .values({ incidentId: id, from: inc.status, to: "ASSIGNED", actorId: user.id, actorLabel: user.name, note: `${pick.name} · điểm ${scoreText}` });
      await tx.insert(messages).values({ incidentId: id, kind: "SYSTEM", text: `Đã phân công ${pick.name} (điểm ${scoreText})` });
      await emit(tx, "incident.assigned", id, {
        from: inc.status,
        to: "ASSIGNED",
        reporterId: inc.reporterId,
        assigneeId: staffId,
        previousAssigneeId: inc.assigneeId,
        score: pick.score,
        version: updated.version,
      });
      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "incident.assign",
        objectType: "incident",
        objectId: id,
        diff: { assignee: [inc.assigneeId, staffId], score: pick.score },
      });
      return updated;
    });
  }

  /**
   * POST /incidents/:id/classification/confirm – quản lý chấp nhận phân loại hiện tại (FR-AI-04).
   * So khớp phân loại (không dùng version: KTV đổi trạng thái không làm việc duyệt bị từ chối).
   * Đã duyệt rồi → trả về luôn, không ghi gì thêm. Không tăng version vì phân loại không đổi.
   */
  async confirmClassification(user: AuthUser, id: string, expected: ClassificationRef) {
    return this.db.transaction(async (tx) => {
      const inc = await this.getVisible(tx, user, id, true);
      assertReviewable(inc);
      if (inc.classificationReviewedAt) return inc;
      assertReviewable(inc, expected);
      const [updated] = await tx
        .update(incidents)
        .set({ classificationReviewedAt: new Date(), classificationReviewedBy: user.name })
        .where(eq(incidents.id, id))
        .returning();
      await emit(tx, "incident.classification_confirmed", id, {
        reporterId: inc.reporterId,
        assigneeId: inc.assigneeId,
        category: inc.category,
        priority: inc.priority,
        aiSource: inc.aiSource,
        reviewedBy: user.name,
      });
      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "incident.classification_confirm",
        objectType: "incident",
        objectId: id,
        diff: { source: inc.aiSource, category: inc.category, priority: inc.priority, confidence: inc.aiConfidence },
      });
      return updated;
    });
  }

  /**
   * POST /incidents/:id/escalate – quản lý chuyển cấp thủ công trước khi SLA tự chuyển (FR-SLA-08).
   * Bậc 0 → 1 (trưởng tổ) → 2 (Phòng Quản trị). Không đổi trạng thái; SLA engine không hạ bậc khi quá hạn.
   * Gửi lại cùng expectedLevel sau khi đã chuyển → 200 không ghi gì (bấm lặp, mạng chập chờn).
   */
  async escalate(user: AuthUser, id: string, body: Escalate) {
    return this.db.transaction(async (tx) => {
      const inc = await this.getVisible(tx, user, id, true);
      if (inc.status === "RESOLVED") throw new ConflictException("Sự cố đã hoàn thành – không chuyển cấp");
      if (inc.escalationLevel > body.expectedLevel) return inc;
      if (inc.escalationLevel < body.expectedLevel) {
        throw new ConflictException({ statusCode: 409, code: "ESCALATION_CHANGED", message: "Bậc chuyển cấp vừa thay đổi – tải lại để xem" });
      }
      const level = nextEscalationLevel(inc.status, inc.escalationLevel);
      if (!level) throw new ConflictException({ statusCode: 409, code: "MAX_ESCALATION", message: "Sự cố đã ở bậc chuyển cấp cao nhất" });
      const now = new Date();
      const [updated] = await tx
        .update(incidents)
        .set({ escalationLevel: level, version: inc.version + 1, updatedAt: now })
        .where(eq(incidents.id, id))
        .returning();
      await tx.insert(messages).values({
        incidentId: id,
        kind: "SYSTEM",
        text: `${user.name} chuyển cấp bậc ${level} (${ESCALATION_TARGET[level]}): ${body.reason}`,
        at: now,
      });
      await emit(tx, "incident.escalated", id, {
        reporterId: inc.reporterId,
        assigneeId: inc.assigneeId,
        escalationLevel: level,
        version: updated.version,
        manual: true,
        by: user.name,
        reason: body.reason,
      });
      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "incident.escalate",
        objectType: "incident",
        objectId: id,
        diff: { escalationLevel: [inc.escalationLevel, level], reason: body.reason },
      });
      return updated;
    });
  }

  /**
   * PATCH /incidents/:id/classification – quản lý sửa danh mục / mức ưu tiên (FR-AI-04).
   * Đổi mức → hạn SLA dời đúng chênh lệch thời hạn giữa hai mức (domain/sla.ts#reprioritize):
   * - hạn mới đã qua khi đồng hồ đang chạy → 409 SLA_DEADLINE_PAST, trừ khi acknowledgePastDeadline;
   * - đang OVERDUE mà hạn mới còn ở tương lai → quay về trạng thái trước khi quá hạn, xoá bậc chuyển cấp;
   * - hạn lùi xa hơn và mốc 75% còn ở tương lai → được nhắc lại.
   */
  async reclassify(user: AuthUser, id: string, body: Reclassify) {
    return this.db.transaction(async (tx) => {
      const inc = await this.getVisible(tx, user, id, true);
      assertReviewable(inc, body.expected);
      const now = new Date();
      const cats = await tx.select().from(categories);
      const nameOf = (code: string) => cats.find((c) => c.code === code)?.name ?? code;

      let { slaDeadline, slaWarnedAt, status, escalationLevel } = inc;
      if (body.priority !== inc.priority) {
        const policies = await tx.select().from(slaPolicies);
        const deadlineOf = await deadlineCalculator(tx);
        // Thời hạn hiệu dụng (phút đồng hồ) của mỗi mức tính từ lúc tạo – chế độ giờ làm việc kéo dài qua đêm/ngày nghỉ
        const minutes = (p: Priority) =>
          (deadlineOf(inc.createdAt, policies.find((x) => x.priority === p)?.minutes ?? 1440, p).getTime() - inc.createdAt.getTime()) / 60_000;
        const r = reprioritize(inc, minutes(inc.priority), minutes(body.priority), now);
        if (r.pastDue && !body.acknowledgePastDeadline) {
          throw new ConflictException({
            statusCode: 409,
            code: "SLA_DEADLINE_PAST",
            message: `Hạn SLA mới (${clock.format(r.deadline)}) đã qua – sự cố sẽ chuyển Quá hạn ngay khi lưu`,
            slaDeadline: r.deadline.toISOString(),
          });
        }
        slaDeadline = r.deadline;
        if (r.resetWarn) slaWarnedAt = null;
        if (inc.status === "OVERDUE" && r.deadline > now) {
          const [last] = await tx
            .select({ from: incidentStatusEvents.from })
            .from(incidentStatusEvents)
            .where(and(eq(incidentStatusEvents.incidentId, id), eq(incidentStatusEvents.to, "OVERDUE")))
            .orderBy(desc(incidentStatusEvents.at), desc(incidentStatusEvents.id))
            .limit(1);
          const target = overdueRevertTarget(last?.from);
          if (!target) {
            throw new ConflictException({ statusCode: 409, code: "REASSIGN_FIRST", message: "Phân công lại trước khi hạ mức ưu tiên của sự cố quá hạn" });
          }
          status = target;
          escalationLevel = 0;
        }
      }

      const [updated] = await tx
        .update(incidents)
        .set({
          category: body.category,
          priority: body.priority,
          aiSource: "MANUAL",
          aiConfidence: 1,
          aiNote: `Sửa tay bởi ${user.name}. Trước đó: ${nameOf(inc.category)} · ${PRIORITY_VI[inc.priority]} (${AI_SOURCE_VI[inc.aiSource]}).`,
          classificationReviewedAt: now,
          classificationReviewedBy: user.name,
          slaDeadline,
          slaWarnedAt,
          status,
          escalationLevel,
          version: inc.version + 1,
          updatedAt: now,
        })
        .where(eq(incidents.id, id))
        .returning();

      const who = { reporterId: inc.reporterId, assigneeId: inc.assigneeId };
      if (status !== inc.status) {
        await tx.insert(incidentStatusEvents).values({
          incidentId: id,
          from: inc.status,
          to: status,
          actorId: user.id,
          actorLabel: user.name,
          note: `Hạ mức ưu tiên – hạn SLA mới ${clock.format(slaDeadline)}`,
        });
        await emit(tx, "incident.status_changed", id, { from: inc.status, to: status, ...who, version: updated.version, escalationLevel: 0 });
      }
      await tx.insert(messages).values({ incidentId: id, kind: "SYSTEM", text: `${user.name} sửa phân loại: ${nameOf(body.category)} · mức ${PRIORITY_VI[body.priority]}` });
      const reassignSuggested = !!inc.assigneeId && body.category !== inc.category;
      await emit(tx, "incident.reclassified", id, {
        ...who,
        category: body.category,
        priority: body.priority,
        previous: { category: inc.category, priority: inc.priority, aiSource: inc.aiSource },
        slaDeadline: slaDeadline.toISOString(),
        version: updated.version,
        reassignSuggested,
      });
      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "incident.reclassify",
        objectType: "incident",
        objectId: id,
        diff: {
          category: [inc.category, body.category],
          priority: [inc.priority, body.priority],
          previousSource: inc.aiSource,
          ...(slaDeadline.getTime() !== inc.slaDeadline.getTime() ? { slaDeadline: [inc.slaDeadline.toISOString(), slaDeadline.toISOString()] } : {}),
          ...(status !== inc.status ? { status: [inc.status, status], escalationLevel: [inc.escalationLevel, 0] } : {}),
        },
      });
      return { ...updated, reassignSuggested };
    });
  }

  /** POST /incidents/:id/messages – chat theo sự cố */
  async postMessage(user: AuthUser, id: string, text: string) {
    return this.db.transaction(async (tx) => {
      const inc = await this.getVisible(tx, user, id);
      const [msg] = await tx.insert(messages).values({ incidentId: id, kind: "USER", authorId: user.id, text }).returning();
      await emit(tx, "chat.message_sent", id, {
        messageId: msg.id,
        authorId: user.id,
        authorName: user.name,
        text,
        reporterId: inc.reporterId,
        assigneeId: inc.assigneeId,
      });
      return { ...msg, authorName: user.name };
    });
  }

  /** POST /incidents/:id/rating – người báo chấm sao sau khi sự cố đã hoàn thành (chấm lại được) */
  async rate(user: AuthUser, id: string, stars: number) {
    return this.db.transaction(async (tx) => {
      const inc = await this.getVisible(tx, user, id, true);
      if (inc.reporterId !== user.id) throw new ForbiddenException("Chỉ người báo sự cố được đánh giá");
      if (inc.status !== "RESOLVED") throw new ConflictException("Chỉ đánh giá được sự cố đã hoàn thành");
      const [updated] = await tx.update(incidents).set({ rating: stars, updatedAt: new Date() }).where(eq(incidents.id, id)).returning();
      await emit(tx, "incident.rated", id, { rating: stars, reporterId: inc.reporterId, assigneeId: inc.assigneeId });
      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "incident.rate",
        objectType: "incident",
        objectId: id,
        diff: { rating: [inc.rating, stars] },
      });
      return updated;
    });
  }

  /** GET /incidents/hidden-chats – danh sách mã sự cố người dùng đã ẩn khỏi màn Tin nhắn */
  async listHiddenChats(user: AuthUser) {
    const rows = await this.db
      .select({ incidentId: hiddenChats.incidentId })
      .from(hiddenChats)
      .where(eq(hiddenChats.userId, user.id));
    return { incidentIds: rows.map((r) => r.incidentId) };
  }

  /** PUT /incidents/:id/hide-chat – ẩn cuộc trò chuyện khỏi danh sách của riêng người dùng (lũy đẳng, giữ nguyên sự cố/nhật ký) */
  async hideChat(user: AuthUser, id: string) {
    return this.db.transaction(async (tx) => {
      await this.getVisible(tx, user, id);
      await tx.insert(hiddenChats).values({ userId: user.id, incidentId: id }).onConflictDoNothing();
      return { ok: true, hidden: true, incidentId: id };
    });
  }

  /** DELETE /incidents/:id/hide-chat – hoàn tác ẩn cuộc trò chuyện */
  async unhideChat(user: AuthUser, id: string) {
    await this.db.delete(hiddenChats).where(and(eq(hiddenChats.userId, user.id), eq(hiddenChats.incidentId, id)));
    return { ok: true, hidden: false, incidentId: id };
  }

  /** Lấy sự cố nếu người dùng được xem; lock = SELECT … FOR UPDATE trong transaction */
  private async getVisible(q: Db | Tx, user: AuthUser, id: string, lock = false): Promise<IncidentRow> {
    const base = q.select().from(incidents).where(eq(incidents.id, id)).limit(1);
    const [inc] = lock ? await base.for("update") : await base;
    if (!inc) throw new NotFoundException(`Không có sự cố ${id}`);
    if (user.role !== "MANAGER" && relationOf(inc, user) === "other" && !inc.followerIds.includes(user.id)) throw new NotFoundException(`Không có sự cố ${id}`);
    return inc;
  }
}

function relationOf(inc: IncidentRow, user: AuthUser): Relation {
  if (inc.assigneeId === user.id) return "assignee";
  if (inc.reporterId === user.id) return "reporter";
  return "other";
}

/** Nhóm các dòng theo khoá, giữ thứ tự gốc trong từng nhóm */
function groupBy<T, R>(rows: T[], key: (row: T) => string, map: (row: T) => R): Map<string, R[]> {
  const out = new Map<string, R[]>();
  for (const row of rows) {
    const k = key(row);
    const list = out.get(k);
    if (list) list.push(map(row));
    else out.set(k, [map(row)]);
  }
  return out;
}
