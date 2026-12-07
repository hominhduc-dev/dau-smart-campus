import { BadRequestException, Body, Controller, Get, Headers, Injectable, Module, NotFoundException, Param, Patch, Post, Put, Query, Res } from "@nestjs/common";
import type { Response } from "express";
import { and, asc, desc, eq, gte, ilike, inArray, lt, or, sql } from "drizzle-orm";
import { z } from "zod";
import { type AuthUser, CurrentUser, Roles } from "../auth/auth.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { IdempotencyKey } from "../incidents/incidents.schemas.js";
import { CreateUserBody, UpdateUserBody, UserIdParam, UsersService } from "./users.js";
import {
  appSettings,
  auditLogs,
  bookings,
  categories,
  categoryEnum,
  equipment,
  incidentStatusEvents,
  incidents,
  outboxEvents,
  priorityEnum,
  rooms,
  slaPolicies,
  staff,
  users,
} from "../db/schema.js";
import { BUSINESS_HOURS_KEY, businessHoursOn, slaCalendar } from "../db/settings.js";
import { type KpiIncident, operationsKpi } from "../domain/kpi.js";

const RANGE_DAYS = { "7d": 7, "30d": 30, semester: 120 } as const;
export const StatsQuery = z.object({ range: z.enum(["7d", "30d", "semester"]).default("30d") });
export const AuditQuery = z.object({
  q: z.string().trim().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
});
export const EventsQuery = z.object({ aggregateId: z.string().regex(/^(SC|ALERT)-\d{4,}$/).optional() });
const Minutes = z.number().int().min(15).max(14 * 24 * 60);
export const SlaBody = z.object({ EMERGENCY: Minutes, HIGH: Minutes, MEDIUM: Minutes, LOW: Minutes });
export const SlaSettingsBody = z.object({ businessHours: z.boolean() });
export const CategoryParam = z.enum(categoryEnum.enumValues);
/** Từ khoá: chữ thường, bỏ khoảng trắng thừa, không trùng – luật dự phòng so khớp `includes` trên mô tả đã hạ chữ thường */
const Keywords = z
  .array(z.string().trim().toLowerCase().min(2, "Từ khoá cần ít nhất 2 ký tự").max(40))
  .min(1, "Cần ít nhất 1 từ khoá")
  .max(40)
  .transform((ks) => [...new Set(ks.map((k) => k.replace(/\s+/g, " ")))]);
export const CategoryBody = z
  .object({ team: z.string().trim().min(2).max(60).optional(), defaultPriority: z.enum(priorityEnum.enumValues).optional(), keywords: Keywords.optional() })
  .refine((b) => b.team !== undefined || b.defaultPriority !== undefined || b.keywords !== undefined, "Không có gì để sửa");

/** Khu vực trên Dashboard: xưởng tách riêng, còn lại theo khối nhà */
export const AREA = sql<string>`CASE WHEN ${rooms.kind} LIKE 'Xưởng%' THEN 'Khu xưởng'
  WHEN ${rooms.block} = 'Khối nhà số 1' THEN 'Khối 1'
  WHEN ${rooms.block} = 'Khối nhà số 2' THEN 'Khối 2'
  WHEN ${rooms.block} = 'Khối nhà số 3' THEN 'Khối 3'
  ELSE 'Khối nối' END`;

@Injectable()
export class AdminService {
  constructor(@InjectDb() private readonly db: Db) {}

  /** GET /stats – số liệu Dashboard trong khoảng thời gian và khoảng liền trước (để so sánh xu hướng) */
  async stats(range: keyof typeof RANGE_DAYS, now = new Date()) {
    const days = RANGE_DAYS[range];
    const from = new Date(now.getTime() - days * 86_400_000);
    const prevFrom = new Date(from.getTime() - days * 86_400_000);
    const summary = async (a: Date, b: Date) => {
      const [r] = await this.db
        .select({
          total: sql<number>`count(*)::int`,
          closed: sql<number>`count(*) FILTER (WHERE ${incidents.status} = 'RESOLVED')::int`,
          avgHours: sql<number | null>`avg(extract(epoch FROM ${incidents.resolvedAt} - ${incidents.createdAt}) / 3600) FILTER (WHERE ${incidents.resolvedAt} IS NOT NULL)`,
          onTime: sql<number>`count(*) FILTER (WHERE ${incidents.resolvedAt} IS NOT NULL AND ${incidents.resolvedAt} <= ${incidents.slaDeadline})::int`,
          rating: sql<number | null>`avg(${incidents.rating})`,
          votes: sql<number>`count(${incidents.rating})::int`,
        })
        .from(incidents)
        .where(and(gte(incidents.createdAt, a), lt(incidents.createdAt, b)));
      return { ...r, avgHours: r.avgHours === null ? null : Number(r.avgHours), rating: r.rating === null ? null : Number(r.rating) };
    };
    const [cur, prev, areas, high, bookingUsage, topRooms] = await Promise.all([
      summary(from, now),
      summary(prevFrom, from),
      this.db
        .select({ area: AREA, n: sql<number>`count(*)::int` })
        .from(incidents)
        .innerJoin(rooms, eq(rooms.code, incidents.roomCode))
        .where(gte(incidents.createdAt, from))
        .groupBy(AREA),
      this.db.select().from(slaPolicies).where(eq(slaPolicies.priority, "HIGH")).limit(1),
      this.db
        .select({
          approvedMinutes: sql<number>`coalesce(sum(${bookings.endMin} - ${bookings.startMin}) FILTER (WHERE ${bookings.status} = 'APPROVED'), 0)::int`,
          approvedCount: sql<number>`count(*) FILTER (WHERE ${bookings.status} = 'APPROVED')::int`,
          pendingCount: sql<number>`count(*) FILTER (WHERE ${bookings.status} = 'PENDING')::int`,
        })
        .from(bookings)
        .where(gte(bookings.createdAt, from)),
      this.db
        .select({
          label: sql<string>`coalesce(${bookings.roomCode}, 'Thiết bị dùng chung')`,
          minutes: sql<number>`coalesce(sum(${bookings.endMin} - ${bookings.startMin}), 0)::int`,
        })
        .from(bookings)
        .where(and(gte(bookings.createdAt, from), eq(bookings.status, "APPROVED")))
        .groupBy(bookings.roomCode)
        .orderBy(desc(sql`sum(${bookings.endMin} - ${bookings.startMin})`))
        .limit(4),
    ]);
    // 6 phòng/thiết bị đặt trọng điểm × 11 giờ/ngày (07:00–18:00) × số ngày
    const totalCapacityMin = 6 * 11 * 60 * days;
    const approvedMinutes = bookingUsage[0]?.approvedMinutes ?? 0;
    const utilizationPct = totalCapacityMin > 0 ? Math.min(100, Math.round((approvedMinutes / totalCapacityMin) * 100)) : 0;
    const perRoomCapacity = 11 * 60 * days;
    const resourceUsage = topRooms.map((r) => ({
      label: r.label,
      pct: perRoomCapacity > 0 ? Math.min(100, Math.round((r.minutes / perRoomCapacity) * 100)) : 0,
    }));
    return {
      range,
      ...cur,
      prev: { total: prev.total, avgHours: prev.avgHours },
      areas: Object.fromEntries(areas.map((a) => [a.area, a.n])),
      slaHighHours: (high[0]?.minutes ?? 240) / 60,
      resourceUtilization: {
        pct: utilizationPct,
        approvedHours: Math.round((approvedMinutes / 60) * 10) / 10,
        approvedCount: bookingUsage[0]?.approvedCount ?? 0,
        pendingCount: bookingUsage[0]?.pendingCount ?? 0,
      },
      resourceUsage,
    };
  }

  /**
   * GET /stats/operations – chỉ số hiệu quả vận hành của sự cố tạo trong kỳ, kèm kỳ liền trước (FR-ADM-07).
   * Tính trong `domain/kpi.ts` từ lịch sử trạng thái; ở đây chỉ nạp dữ liệu và gắn tên KTV, tên thiết bị.
   */
  async operations(range: keyof typeof RANGE_DAYS, now = new Date()) {
    const days = RANGE_DAYS[range];
    const from = new Date(now.getTime() - days * 86_400_000);
    const prevFrom = new Date(from.getTime() - days * 86_400_000);
    const rows = await this.db
      .select({
        id: incidents.id,
        priority: incidents.priority,
        equipmentCode: incidents.equipmentCode,
        assigneeId: incidents.assigneeId,
        createdAt: incidents.createdAt,
        resolvedAt: incidents.resolvedAt,
      })
      .from(incidents)
      .where(and(gte(incidents.createdAt, prevFrom), lt(incidents.createdAt, now)));
    const events = rows.length
      ? await this.db
          .select({ incidentId: incidentStatusEvents.incidentId, to: incidentStatusEvents.to, at: incidentStatusEvents.at })
          .from(incidentStatusEvents)
          .where(
            inArray(
              incidentStatusEvents.incidentId,
              rows.map((r) => r.id),
            ),
          )
          .orderBy(asc(incidentStatusEvents.at), asc(incidentStatusEvents.id))
      : [];
    const byIncident = new Map<string, KpiIncident["events"]>();
    for (const e of events) byIncident.set(e.incidentId, [...(byIncident.get(e.incidentId) ?? []), { to: e.to, at: e.at }]);
    const all: KpiIncident[] = rows.map((r) => ({ ...r, events: byIncident.get(r.id) ?? [{ to: "NEW", at: r.createdAt }] }));
    const cur = all.filter((i) => i.createdAt >= from);
    const prev = all.filter((i) => i.createdAt < from);
    const k = operationsKpi(cur, now);
    const p = operationsKpi(prev, from, cur);

    const techIds = k.load.technicians.map((t) => t.id);
    const eqCodes = k.equipment.map((e) => e.code);
    const [names, eqNames] = await Promise.all([
      techIds.length ? this.db.select({ id: users.id, name: users.name }).from(users).where(inArray(users.id, techIds)) : [],
      eqCodes.length ? this.db.select({ code: equipment.code, name: equipment.name, roomCode: equipment.roomCode }).from(equipment).where(inArray(equipment.code, eqCodes)) : [],
    ]);
    return {
      range,
      ...k,
      load: { ...k.load, technicians: k.load.technicians.map((t) => ({ ...t, name: names.find((n) => n.id === t.id)?.name ?? t.id })) },
      equipment: k.equipment.map((e) => {
        const info = eqNames.find((n) => n.code === e.code);
        return { ...e, name: info?.name ?? e.code, roomCode: info?.roomCode ?? null };
      }),
      prev: {
        created: p.created,
        resolved: p.resolved,
        resolveHoursMedian: p.resolveHours.median,
        assignMinutesMedian: p.assignMinutes.median,
        slaRate: p.sla.rate,
        firstTimeFixRate: p.firstTimeFix.rate,
        loadCv: p.load.cv,
        repeatRate: p.repeat.rate,
      },
    };
  }

  /** GET /audit-logs – mới nhất trước; tìm theo người, hành động, đối tượng */
  audit(q: string | undefined, limit: number) {
    const like = q ? `%${q}%` : undefined;
    return this.db
      .select()
      .from(auditLogs)
      .where(like ? or(ilike(auditLogs.actorLabel, like), ilike(auditLogs.action, like), ilike(auditLogs.objectId, like), sql`${auditLogs.diff}::text ILIKE ${like}`) : undefined)
      .orderBy(desc(auditLogs.at), desc(auditLogs.id))
      .limit(limit);
  }

  /** GET /audit-logs/events – chuỗi domain event (outbox) của một sự cố; không truyền mã → sự cố có sự kiện gần nhất */
  async events(aggregateId?: string) {
    const id =
      aggregateId ??
      (await this.db.select({ id: outboxEvents.aggregateId }).from(outboxEvents).where(ilike(outboxEvents.aggregateId, "SC-%")).orderBy(desc(outboxEvents.id)).limit(1))[0]?.id;
    if (!id) return { aggregateId: null, events: [] };
    const events = await this.db
      .select({ id: outboxEvents.id, type: outboxEvents.type, createdAt: outboxEvents.createdAt, publishedAt: outboxEvents.publishedAt })
      .from(outboxEvents)
      .where(eq(outboxEvents.aggregateId, id))
      .orderBy(outboxEvents.id)
      .limit(50);
    return { aggregateId: id, events };
  }

  slaPolicies() {
    return this.db.select().from(slaPolicies);
  }

  /** PUT /sla-policies – áp dụng cho sự cố tạo sau thời điểm lưu; ghi audit + phát cho điều phối */
  async saveSla(user: AuthUser, body: z.infer<typeof SlaBody>) {
    return this.db.transaction(async (tx) => {
      const before = Object.fromEntries((await tx.select().from(slaPolicies).for("update")).map((p) => [p.priority, p.minutes]));
      const diff: Record<string, [number | undefined, number]> = {};
      for (const [priority, minutes] of Object.entries(body) as [keyof typeof body, number][]) {
        if (before[priority] === minutes) continue;
        diff[priority] = [before[priority], minutes];
        await tx.insert(slaPolicies).values({ priority, minutes }).onConflictDoUpdate({ target: slaPolicies.priority, set: { minutes } });
      }
      if (Object.keys(diff).length) {
        await tx.insert(outboxEvents).values({ type: "sla.policy_updated", aggregateId: "SLA", payload: { diff } });
        await tx.insert(auditLogs).values({ actorId: user.id, actorLabel: user.name, action: "sla.update", objectType: "sla_policy", objectId: "SLA", diff });
      }
      return tx.select().from(slaPolicies);
    });
  }

  /** GET /sla-settings – chế độ tính hạn (FR-SLA-07) */
  async slaSettings() {
    const cal = slaCalendar();
    return {
      businessHours: await businessHoursOn(this.db),
      window: { start: cal.startMin, end: cal.endMin },
      closedWeekdays: cal.closedWeekdays,
      holidays: [...cal.holidays].sort(),
    };
  }

  /** PUT /sla-settings – áp dụng cho hạn tính sau thời điểm lưu (sự cố mới, đổi mức ưu tiên); EMERGENCY luôn 24/7 */
  async saveSlaSettings(user: AuthUser, body: z.infer<typeof SlaSettingsBody>) {
    await this.db.transaction(async (tx) => {
      const [cur] = await tx.select().from(appSettings).where(eq(appSettings.key, BUSINESS_HOURS_KEY)).for("update").limit(1);
      const before = cur?.value === true;
      if (before === body.businessHours) return;
      await tx
        .insert(appSettings)
        .values({ key: BUSINESS_HOURS_KEY, value: body.businessHours })
        .onConflictDoUpdate({ target: appSettings.key, set: { value: body.businessHours, updatedAt: new Date() } });
      const diff = { businessHours: [before, body.businessHours] };
      await tx.insert(outboxEvents).values({ type: "sla.policy_updated", aggregateId: "SLA", payload: { diff } });
      await tx.insert(auditLogs).values({ actorId: user.id, actorLabel: user.name, action: "sla.update", objectType: "sla_policy", objectId: "SLA_MODE", diff });
    });
    return this.slaSettings();
  }

  /** GET /categories – kèm số sự cố 30 ngày */
  categories(now = new Date()) {
    const from = new Date(now.getTime() - 30 * 86_400_000);
    return this.db
      .select({
        code: categories.code,
        name: categories.name,
        team: categories.team,
        defaultPriority: categories.defaultPriority,
        keywords: categories.keywords,
        count30d: sql<number>`(SELECT count(*)::int FROM incidents i WHERE i.category = ${categories.code} AND i.created_at >= ${from})`,
      })
      .from(categories);
  }

  /**
   * PATCH /categories/:code – sửa tổ phụ trách, ưu tiên mặc định, từ khoá luật dự phòng (FR-ADM-05).
   * Mã danh mục cố định (gắn với kỹ năng KTV và công thức điều phối – D27); áp dụng cho lần phân loại sau.
   */
  async updateCategory(user: AuthUser, code: z.infer<typeof CategoryParam>, body: z.infer<typeof CategoryBody>) {
    await this.db.transaction(async (tx) => {
      const [cur] = await tx.select().from(categories).where(eq(categories.code, code)).for("update");
      if (!cur) throw new NotFoundException("Không có danh mục này");
      const diff: Record<string, [unknown, unknown]> = {};
      if (body.team !== undefined && body.team !== cur.team) diff.team = [cur.team, body.team];
      if (body.defaultPriority !== undefined && body.defaultPriority !== cur.defaultPriority) diff.defaultPriority = [cur.defaultPriority, body.defaultPriority];
      if (body.keywords !== undefined && body.keywords.join("|") !== cur.keywords.join("|")) diff.keywords = [cur.keywords, body.keywords];
      if (!Object.keys(diff).length) return;
      await tx
        .update(categories)
        .set({ team: body.team ?? cur.team, defaultPriority: body.defaultPriority ?? cur.defaultPriority, keywords: body.keywords ?? cur.keywords })
        .where(eq(categories.code, code));
      await tx.insert(outboxEvents).values({ type: "category.updated", aggregateId: code, payload: { code, diff } });
      await tx.insert(auditLogs).values({ actorId: user.id, actorLabel: user.name, action: "category.update", objectType: "category", objectId: code, diff });
    });
    return (await this.categories()).find((c) => c.code === code);
  }

  /** GET /users – tài khoản (không trả mật khẩu) kèm tổ và số việc đang mở của nhân viên */
  users() {
    return this.db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        unit: users.unit,
        active: users.active,
        team: staff.team,
        openTasks: sql<number>`(SELECT count(*)::int FROM incidents i WHERE i.assignee_id = ${users.id} AND i.status NOT IN ('RESOLVED','AWAITING_CONFIRMATION'))`,
      })
      .from(users)
      .leftJoin(staff, eq(staff.userId, users.id))
      .orderBy(users.role, users.name);
  }
}

@Controller()
@Roles("MANAGER")
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly usersSvc: UsersService,
  ) {}

  @Get("stats")
  stats(@Query({ schema: StatsQuery }) q: z.infer<typeof StatsQuery>) {
    return this.admin.stats(q.range);
  }

  @Get("stats/operations")
  operations(@Query({ schema: StatsQuery }) q: z.infer<typeof StatsQuery>) {
    return this.admin.operations(q.range);
  }

  @Get("audit-logs")
  audit(@Query({ schema: AuditQuery }) q: z.infer<typeof AuditQuery>) {
    return this.admin.audit(q.q, q.limit);
  }

  @Get("audit-logs/events")
  events(@Query({ schema: EventsQuery }) q: z.infer<typeof EventsQuery>) {
    return this.admin.events(q.aggregateId);
  }

  @Get("sla-policies")
  sla() {
    return this.admin.slaPolicies();
  }

  @Put("sla-policies")
  saveSla(@CurrentUser() user: AuthUser, @Body({ schema: SlaBody }) body: z.infer<typeof SlaBody>) {
    return this.admin.saveSla(user, body);
  }

  @Get("sla-settings")
  slaSettings() {
    return this.admin.slaSettings();
  }

  @Put("sla-settings")
  saveSlaSettings(@CurrentUser() user: AuthUser, @Body({ schema: SlaSettingsBody }) body: z.infer<typeof SlaSettingsBody>) {
    return this.admin.saveSlaSettings(user, body);
  }

  @Get("categories")
  categories() {
    return this.admin.categories();
  }

  @Patch("categories/:code")
  updateCategory(
    @CurrentUser() user: AuthUser,
    @Param("code", { schema: CategoryParam }) code: z.infer<typeof CategoryParam>,
    @Body({ schema: CategoryBody }) body: z.infer<typeof CategoryBody>,
  ) {
    return this.admin.updateCategory(user, code, body);
  }

  @Get("users")
  users() {
    return this.admin.users();
  }

  /** Thêm tài khoản (FR-AUTH-06). Bắt buộc Idempotency-Key · 201 tạo mới kèm mật khẩu tạm · 200 + duplicate khi gửi lại */
  @Post("users")
  async createUser(
    @CurrentUser() user: AuthUser,
    @Headers("idempotency-key") rawKey: string | undefined,
    @Body({ schema: CreateUserBody }) body: z.infer<typeof CreateUserBody>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const key = IdempotencyKey.safeParse(rawKey);
    if (!key.success) throw new BadRequestException(key.error.issues[0]?.message ?? "Thiếu header Idempotency-Key");
    const r = await this.usersSvc.create(user, key.data, body);
    res.status(r.duplicate ? 200 : 201);
    return r;
  }

  /** Khoá / mở khoá tài khoản (FR-AUTH-06) */
  @Patch("users/:id")
  setActive(
    @CurrentUser() user: AuthUser,
    @Param("id", { schema: UserIdParam }) id: string,
    @Body({ schema: UpdateUserBody }) body: z.infer<typeof UpdateUserBody>,
  ) {
    return this.usersSvc.setActive(user, id, body.active);
  }
}

@Module({ controllers: [AdminController], providers: [AdminService, UsersService] })
export class AdminModule {}
