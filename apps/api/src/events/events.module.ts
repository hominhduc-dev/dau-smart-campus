import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  Headers,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
  Res,
} from "@nestjs/common";
import type { Response } from "express";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { type AuthUser, CurrentUser, Roles } from "../auth/auth.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { auditLogs, eventRegistrations, events, idempotencyKeys, outboxEvents, users } from "../db/schema.js";
import { IdempotencyKey } from "../incidents/incidents.schemas.js";

const SlugParam = z.string().regex(/^[a-z0-9-]{2,80}$/, "Slug không hợp lệ");

export const CreateEventBody = z.object({
  type: z.enum(["Workshop", "Triển lãm", "Hội thảo", "Cuộc thi"]),
  org: z.string().trim().min(2).max(80),
  title: z.string().trim().min(4).max(160),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeLabel: z.string().trim().min(2).max(60),
  place: z.string().trim().min(2).max(120),
  placeNote: z.string().trim().max(160).optional(),
  capacity: z.coerce.number().int().min(5).max(2000),
  description: z.string().trim().min(5).max(2000),
});

export const CheckInEventBody = z.object({
  userId: z.string().trim().min(1).max(60),
});

function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

@Injectable()
export class EventsService {
  constructor(@InjectDb() private readonly db: Db) {}

  async list(user: AuthUser) {
    const [evRows, counts, myRegs] = await Promise.all([
      this.db.select().from(events).orderBy(asc(events.eventDate), asc(events.title)),
      this.db
        .select({
          eventId: eventRegistrations.eventId,
          registered: sql<number>`count(*) FILTER (WHERE ${eventRegistrations.status} IN ('REGISTERED', 'CHECKED_IN'))::int`,
          checkedIn: sql<number>`count(*) FILTER (WHERE ${eventRegistrations.status} = 'CHECKED_IN')::int`,
          feedback: sql<number>`count(${eventRegistrations.feedback})::int`,
          avgRating: sql<number | null>`avg(${eventRegistrations.rating})`,
        })
        .from(eventRegistrations)
        .groupBy(eventRegistrations.eventId),
      this.db.select().from(eventRegistrations).where(eq(eventRegistrations.userId, user.id)),
    ]);

    const countMap = new Map(counts.map((c) => [c.eventId, c]));
    const myMap = new Map(myRegs.map((r) => [r.eventId, r.status]));

    return evRows.map((e) => {
      const c = countMap.get(e.id);
      const registered = c?.registered ?? 0;
      const myStatus = myMap.get(e.id) ?? null;
      const state: "reg" | "open" | "wait" =
        myStatus === "REGISTERED" || myStatus === "CHECKED_IN" ? "reg" : registered >= e.capacity ? "wait" : "open";
      return {
        ...e,
        registered,
        checkedIn: c?.checkedIn ?? 0,
        feedbackCount: c?.feedback ?? 0,
        avgRating: c?.avgRating ? Number(c.avgRating) : null,
        myStatus,
        state,
      };
    });
  }

  async detail(user: AuthUser, slug: string) {
    const all = await this.list(user);
    const found = all.find((e) => e.slug === slug);
    if (!found) throw new NotFoundException("Không có sự kiện này");
    return found;
  }

  async create(user: AuthUser, key: string, body: z.infer<typeof CreateEventBody>) {
    return this.db.transaction(async (tx) => {
      const [idem] = await tx.select().from(idempotencyKeys).where(eq(idempotencyKeys.key, key)).limit(1);
      if (idem) {
        if (idem.userId !== user.id || idem.scope !== "event.create") {
          throw new ConflictException("Idempotency-Key đã dùng cho yêu cầu khác");
        }
        const [existing] = await tx.select().from(events).where(eq(events.id, idem.resourceId)).limit(1);
        if (!existing) throw new ConflictException("Idempotency-Key không khớp tài nguyên");
        return { event: existing, duplicate: true };
      }

      const id = `EV-${Date.now().toString(36).toUpperCase()}`;
      const baseSlug = slugify(body.title) || id.toLowerCase();
      const [dupSlug] = await tx.select({ id: events.id }).from(events).where(eq(events.slug, baseSlug)).limit(1);
      const slug = dupSlug ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

      const [ev] = await tx
        .insert(events)
        .values({ id, slug, ...body, placeNote: body.placeNote ?? null, createdBy: user.id })
        .returning();

      await tx.insert(idempotencyKeys).values({ key, userId: user.id, scope: "event.create", resourceId: id });
      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "event.create",
        objectType: "event",
        objectId: id,
        diff: { title: body.title, eventDate: body.eventDate, capacity: body.capacity },
      });
      await tx.insert(outboxEvents).values({
        type: "event.created",
        aggregateId: id,
        payload: { eventId: id, slug, title: body.title, broadcast: true },
      });
      return { event: ev, duplicate: false };
    });
  }

  async register(user: AuthUser, slug: string) {
    return this.db.transaction(async (tx) => {
      const [ev] = await tx.select().from(events).where(eq(events.slug, slug)).for("update").limit(1);
      if (!ev) throw new NotFoundException("Không có sự kiện này");

      const [existing] = await tx
        .select()
        .from(eventRegistrations)
        .where(and(eq(eventRegistrations.eventId, ev.id), eq(eventRegistrations.userId, user.id)))
        .limit(1);

      if (existing && (existing.status === "REGISTERED" || existing.status === "CHECKED_IN")) {
        return { status: existing.status, duplicate: true };
      }

      const [{ n }] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(eventRegistrations)
        .where(and(eq(eventRegistrations.eventId, ev.id), inArray(eventRegistrations.status, ["REGISTERED", "CHECKED_IN"])));

      const status = n >= ev.capacity ? ("WAITLIST" as const) : ("REGISTERED" as const);
      if (existing) {
        await tx
          .update(eventRegistrations)
          .set({ status })
          .where(and(eq(eventRegistrations.eventId, ev.id), eq(eventRegistrations.userId, user.id)));
      } else {
        await tx.insert(eventRegistrations).values({ eventId: ev.id, userId: user.id, status });
      }

      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "event.register",
        objectType: "event",
        objectId: ev.id,
        diff: { status },
      });
      await tx.insert(outboxEvents).values({
        type: "event.registered",
        aggregateId: ev.id,
        payload: { eventId: ev.id, slug: ev.slug, userId: user.id, status, broadcast: true },
      });
      return { status, duplicate: false };
    });
  }

  async unregister(user: AuthUser, slug: string) {
    return this.db.transaction(async (tx) => {
      const [ev] = await tx.select().from(events).where(eq(events.slug, slug)).for("update").limit(1);
      if (!ev) throw new NotFoundException("Không có sự kiện này");

      const [existing] = await tx
        .select()
        .from(eventRegistrations)
        .where(and(eq(eventRegistrations.eventId, ev.id), eq(eventRegistrations.userId, user.id)))
        .limit(1);
      if (!existing || existing.status === "CANCELLED") return { status: "CANCELLED" };

      const wasRegistered = existing.status === "REGISTERED";
      await tx
        .update(eventRegistrations)
        .set({ status: "CANCELLED" })
        .where(and(eq(eventRegistrations.eventId, ev.id), eq(eventRegistrations.userId, user.id)));

      await tx.insert(outboxEvents).values({
        type: "event.unregistered",
        aggregateId: ev.id,
        payload: { eventId: ev.id, slug: ev.slug, broadcast: true },
      });

      if (wasRegistered) {
        const [nextWait] = await tx
          .select()
          .from(eventRegistrations)
          .where(and(eq(eventRegistrations.eventId, ev.id), eq(eventRegistrations.status, "WAITLIST")))
          .orderBy(asc(eventRegistrations.createdAt))
          .limit(1);
        if (nextWait) {
          await tx
            .update(eventRegistrations)
            .set({ status: "REGISTERED" })
            .where(and(eq(eventRegistrations.eventId, ev.id), eq(eventRegistrations.userId, nextWait.userId)));
          await tx.insert(outboxEvents).values({
            type: "event.waitlist_promoted",
            aggregateId: ev.id,
            payload: { eventId: ev.id, slug: ev.slug, userId: nextWait.userId, audienceIds: [nextWait.userId] },
          });
        }
      }
      return { status: "CANCELLED" };
    });
  }

  async checkIn(actor: AuthUser, slug: string, userId: string) {
    return this.db.transaction(async (tx) => {
      const [ev] = await tx.select().from(events).where(eq(events.slug, slug)).limit(1);
      if (!ev) throw new NotFoundException("Không có sự kiện này");

      const [reg] = await tx
        .select()
        .from(eventRegistrations)
        .where(and(eq(eventRegistrations.eventId, ev.id), eq(eventRegistrations.userId, userId)))
        .limit(1);
      if (!reg || reg.status === "CANCELLED") throw new NotFoundException("Người dùng chưa đăng ký sự kiện này");

      const [updated] = await tx
        .update(eventRegistrations)
        .set({ status: "CHECKED_IN", checkedInAt: new Date() })
        .where(and(eq(eventRegistrations.eventId, ev.id), eq(eventRegistrations.userId, userId)))
        .returning();

      await tx.insert(auditLogs).values({
        actorId: actor.id,
        actorLabel: actor.name,
        action: "event.check_in",
        objectType: "event",
        objectId: ev.id,
        diff: { userId },
      });
      await tx.insert(outboxEvents).values({
        type: "event.checked_in",
        aggregateId: ev.id,
        payload: { eventId: ev.id, slug: ev.slug, userId, audienceIds: [userId] },
      });
      return updated;
    });
  }

  async exportCsv(slug: string) {
    const [ev] = await this.db.select().from(events).where(eq(events.slug, slug)).limit(1);
    if (!ev) throw new NotFoundException("Không có sự kiện này");
    const rows = await this.db
      .select({
        userId: users.id,
        name: users.name,
        email: users.email,
        unit: users.unit,
        status: eventRegistrations.status,
        checkedInAt: eventRegistrations.checkedInAt,
      })
      .from(eventRegistrations)
      .innerJoin(users, eq(users.id, eventRegistrations.userId))
      .where(eq(eventRegistrations.eventId, ev.id))
      .orderBy(desc(eventRegistrations.createdAt));

    const esc = (v: unknown) => {
      const s = String(v ?? "");
      const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const header = ["Mã", "Họ tên", "Email", "Đơn vị", "Trạng thái", "Check-in"].map(esc).join(",");
    const lines = rows.map((r) => [r.userId, r.name, r.email, r.unit, r.status, r.checkedInAt?.toISOString() ?? ""].map(esc).join(","));
    return `\uFEFF${[header, ...lines].join("\r\n")}`;
  }
}

@Controller("events")
export class EventsController {
  constructor(private readonly svc: EventsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.svc.list(user);
  }

  @Get(":slug")
  detail(@CurrentUser() user: AuthUser, @Param("slug", { schema: SlugParam }) slug: string) {
    return this.svc.detail(user, slug);
  }

  @Roles("MANAGER", "LECTURER")
  @Post()
  async create(
    @CurrentUser() user: AuthUser,
    @Headers("idempotency-key") rawKey: string | undefined,
    @Body({ schema: CreateEventBody }) body: z.infer<typeof CreateEventBody>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const key = IdempotencyKey.safeParse(rawKey);
    if (!key.success) throw new BadRequestException(key.error.issues[0]?.message ?? "Thiếu header Idempotency-Key");
    const r = await this.svc.create(user, key.data, body);
    res.status(r.duplicate ? 200 : 201);
    return r;
  }

  @Post(":slug/register")
  register(@CurrentUser() user: AuthUser, @Param("slug", { schema: SlugParam }) slug: string) {
    return this.svc.register(user, slug);
  }

  @Delete(":slug/register")
  unregister(@CurrentUser() user: AuthUser, @Param("slug", { schema: SlugParam }) slug: string) {
    return this.svc.unregister(user, slug);
  }

  @Roles("MANAGER", "LECTURER")
  @Post(":slug/check-in")
  checkIn(
    @CurrentUser() user: AuthUser,
    @Param("slug", { schema: SlugParam }) slug: string,
    @Body({ schema: CheckInEventBody }) body: z.infer<typeof CheckInEventBody>,
  ) {
    return this.svc.checkIn(user, slug, body.userId);
  }

  @Roles("MANAGER", "LECTURER")
  @Get(":slug/export")
  async exportCsv(@Param("slug", { schema: SlugParam }) slug: string, @Res() res: Response) {
    const csv = await this.svc.exportCsv(slug);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="su-kien-${slug}.csv"`);
    res.send(csv);
  }
}

@Module({ controllers: [EventsController], providers: [EventsService], exports: [EventsService] })
export class EventsModule {}
