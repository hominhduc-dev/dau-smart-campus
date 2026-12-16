import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Headers,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
  Res,
  UnprocessableEntityException,
} from "@nestjs/common";
import type { Response } from "express";
import { and, asc, desc, eq, inArray, lt, gt, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { type AuthUser, CurrentUser, Roles } from "../auth/auth.js";
import { type Db, InjectDb, type Tx } from "../db/db.module.js";
import { auditLogs, bookings, equipment, idempotencyKeys, incidents, outboxEvents, rooms, users } from "../db/schema.js";
import { OPEN_STATUSES } from "../domain/lifecycle.js";
import { IdempotencyKey } from "../incidents/incidents.schemas.js";

const DateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày phải có dạng YYYY-MM-DD");
const TimeStr = z.string().regex(/^\d{2}:\d{2}$/, "Giờ phải có dạng HH:MM");

export function toMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function formatMin(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export const CreateBookingBody = z
  .object({
    targetType: z.enum(["ROOM", "EQUIPMENT"]),
    roomCode: z.string().trim().min(1).max(60).optional(),
    equipmentCode: z.string().trim().min(1).max(40).optional(),
    date: DateStr,
    startTime: TimeStr,
    endTime: TimeStr,
    purpose: z.string().trim().min(3).max(240),
    attendees: z.coerce.number().int().min(1).max(500).default(1),
    via: z.enum(["Web", "PWA", "Trợ lý AI"]).default("Web"),
  })
  .refine((b) => (b.targetType === "ROOM" ? !!b.roomCode : !!b.equipmentCode), "Thiếu mã phòng hoặc thiết bị")
  .refine((b) => {
    const s = toMinutes(b.startTime);
    const e = toMinutes(b.endTime);
    return s >= 7 * 60 && e <= 22 * 60 && e > s;
  }, "Khung giờ hợp lệ từ 07:00 đến 22:00");

export const RejectBookingBody = z.object({
  reason: z.string().trim().max(240).optional(),
});

export const ListBookingsQuery = z.object({
  date: DateStr.optional(),
  mine: z.enum(["0", "1"]).optional(),
});

const BookingId = z.string().regex(/^BK-\d{4,}$/, "Mã đặt phòng dạng BK-0001");

/** Các phòng/thiết bị mặc định hiển thị trên màn Đặt phòng */
const BOOKABLE_ROOM_CODES = ["P. Studio", "Phòng Lab", "P.205", "P.308", "P.302", "Hội trường P.101"] as const;
const SLOTS = ["08:00", "09:00", "10:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

/**
 * Sự kiện đặt phòng tới quản lý (role:MANAGER) và người đặt: `userId` được đưa vào `audienceIds`
 * để `audienceOf` (phát realtime) và `sync` (bù sự kiện lỡ) đều nhận ra người đặt.
 */
async function emit(tx: Tx, type: string, bookingId: string, payload: { userId: string } & Record<string, unknown>) {
  await tx.insert(outboxEvents).values({ type, aggregateId: bookingId, payload: { bookingId, ...payload, audienceIds: [payload.userId] } });
}

@Injectable()
export class BookingsService {
  constructor(@InjectDb() private readonly db: Db) {}

  async resources(date: string) {
    const [roomRows, eqRows, openInc, dayBookings] = await Promise.all([
      this.db.select().from(rooms).where(inArray(rooms.code, [...BOOKABLE_ROOM_CODES])).orderBy(asc(rooms.floor), asc(rooms.code)),
      this.db.select().from(equipment).where(eq(equipment.code, "TB-X1-3D02")),
      this.db
        .select({ id: incidents.id, roomCode: incidents.roomCode, equipmentCode: incidents.equipmentCode })
        .from(incidents)
        .where(inArray(incidents.status, OPEN_STATUSES)),
      this.db
        .select()
        .from(bookings)
        .where(and(eq(bookings.date, date), inArray(bookings.status, ["APPROVED", "PENDING"]))),
    ]);

    const roomLock = new Map<string, string>();
    const eqLock = new Map<string, string>();
    for (const inc of openInc) {
      if (!roomLock.has(inc.roomCode)) roomLock.set(inc.roomCode, inc.id);
      if (inc.equipmentCode && !eqLock.has(inc.equipmentCode)) eqLock.set(inc.equipmentCode, inc.id);
    }

    const items = [
      ...roomRows.map((r) => {
        const incId = roomLock.get(r.code);
        const taken = dayBookings
          .filter((b) => b.targetType === "ROOM" && b.roomCode === r.code && b.status === "APPROVED")
          .flatMap((b) => SLOTS.filter((s) => { const m = toMinutes(s); return m >= b.startMin && m < b.endMin; }));
        const kind = r.kind.includes("Studio") ? "Studio" : r.kind.includes("máy tính") ? "Phòng máy" : "Phòng học";
        const state = incId ? ("fix" as const) : taken.length >= SLOTS.length ? ("busy" as const) : ("free" as const);
        return {
          targetType: "ROOM" as const,
          code: r.code,
          name: r.code,
          kind,
          meta: `${r.capacity ?? 40} chỗ · Tầng ${r.floor}`,
          state,
          lockReason: incId ? `Đang khoá vì có sự cố #${incId}` : null,
          takenSlots: [...new Set(taken)],
        };
      }),
      ...eqRows.map((e) => {
        const incId = eqLock.get(e.code);
        const locked = e.status !== "OK" || !!incId;
        const taken = dayBookings
          .filter((b) => b.targetType === "EQUIPMENT" && b.equipmentCode === e.code && b.status === "APPROVED")
          .flatMap((b) => SLOTS.filter((s) => { const m = toMinutes(s); return m >= b.startMin && m < b.endMin; }));
        return {
          targetType: "EQUIPMENT" as const,
          code: e.code,
          name: e.name,
          kind: "Thiết bị" as const,
          meta: e.roomCode,
          state: locked ? ("fix" as const) : taken.length >= SLOTS.length ? ("busy" as const) : ("free" as const),
          lockReason: incId ? `Đang khoá vì có sự cố #${incId}` : e.status !== "OK" ? "Thiết bị đang bảo trì" : null,
          takenSlots: [...new Set(taken)],
        };
      }),
    ];
    return items;
  }

  async list(user: AuthUser, q: z.infer<typeof ListBookingsQuery>) {
    const conds = [];
    if (q.date) conds.push(eq(bookings.date, q.date));
    if (user.role !== "MANAGER" || q.mine === "1") conds.push(eq(bookings.requesterId, user.id));
    const rows = await this.db
      .select({
        id: bookings.id,
        targetType: bookings.targetType,
        roomCode: bookings.roomCode,
        equipmentCode: bookings.equipmentCode,
        equipmentName: equipment.name,
        requesterId: bookings.requesterId,
        requesterName: users.name,
        date: bookings.date,
        startMin: bookings.startMin,
        endMin: bookings.endMin,
        purpose: bookings.purpose,
        attendees: bookings.attendees,
        via: bookings.via,
        status: bookings.status,
        rejectReason: bookings.rejectReason,
        createdAt: bookings.createdAt,
      })
      .from(bookings)
      .innerJoin(users, eq(users.id, bookings.requesterId))
      .leftJoin(equipment, eq(equipment.code, bookings.equipmentCode))
      .where(conds.length ? and(...conds) : undefined)
      .orderBy(desc(bookings.createdAt), desc(bookings.id))
      .limit(100);

    return rows.map((r) => ({
      ...r,
      startTime: formatMin(r.startMin),
      endTime: formatMin(r.endMin),
      resourceLabel: r.targetType === "ROOM" ? (r.roomCode ?? "") : (r.equipmentName ?? r.equipmentCode ?? ""),
    }));
  }

  async create(user: AuthUser, key: string, body: z.infer<typeof CreateBookingBody>) {
    const startMin = toMinutes(body.startTime);
    const endMin = toMinutes(body.endTime);

    return this.db.transaction(async (tx) => {
      const [idem] = await tx.select().from(idempotencyKeys).where(eq(idempotencyKeys.key, key)).limit(1);
      if (idem) {
        if (idem.userId !== user.id || idem.scope !== "booking.create") {
          throw new ConflictException("Idempotency-Key đã dùng cho yêu cầu khác");
        }
        const [existing] = await tx.select().from(bookings).where(eq(bookings.id, idem.resourceId)).limit(1);
        if (!existing) throw new ConflictException("Idempotency-Key không khớp tài nguyên");
        return { booking: existing, duplicate: true };
      }

      if (body.targetType === "ROOM") {
        const [room] = await tx.select().from(rooms).where(eq(rooms.code, body.roomCode!)).for("update").limit(1);
        if (!room) throw new UnprocessableEntityException("Không tìm thấy phòng");
        const [openInc] = await tx
          .select({ id: incidents.id })
          .from(incidents)
          .where(and(eq(incidents.roomCode, room.code), inArray(incidents.status, OPEN_STATUSES)))
          .limit(1);
        if (openInc) throw new UnprocessableEntityException(`Phòng ${room.code} đang khoá do sự cố #${openInc.id}`);
      } else {
        const [eqRow] = await tx.select().from(equipment).where(eq(equipment.code, body.equipmentCode!)).for("update").limit(1);
        if (!eqRow) throw new UnprocessableEntityException("Không tìm thấy thiết bị");
        if (eqRow.status !== "OK") throw new UnprocessableEntityException(`Thiết bị ${eqRow.name} đang bảo trì hoặc hỏng`);
        const [openInc] = await tx
          .select({ id: incidents.id })
          .from(incidents)
          .where(and(eq(incidents.equipmentCode, eqRow.code), inArray(incidents.status, OPEN_STATUSES)))
          .limit(1);
        if (openInc) throw new UnprocessableEntityException(`Thiết bị đang khoá do sự cố #${openInc.id}`);
      }

      const targetCond =
        body.targetType === "ROOM"
          ? and(eq(bookings.targetType, "ROOM"), eq(bookings.roomCode, body.roomCode!))
          : and(eq(bookings.targetType, "EQUIPMENT"), eq(bookings.equipmentCode, body.equipmentCode!));

      const [overlap] = await tx
        .select({ id: bookings.id })
        .from(bookings)
        .where(
          and(
            targetCond,
            eq(bookings.date, body.date),
            eq(bookings.status, "APPROVED"),
            lt(bookings.startMin, endMin),
            gt(bookings.endMin, startMin),
          ),
        )
        .limit(1);

      if (overlap) throw new ConflictException("Khung giờ này đã có lịch được duyệt");

      const [{ seq }] = (await tx.execute(sql`SELECT nextval(pg_get_serial_sequence('bookings', 'seq'))::int AS seq`)).rows as { seq: number }[];
      const id = `BK-${String(seq).padStart(4, "0")}`;

      const [row] = await tx
        .insert(bookings)
        .values({
          id,
          seq,
          targetType: body.targetType,
          roomCode: body.targetType === "ROOM" ? body.roomCode! : null,
          equipmentCode: body.targetType === "EQUIPMENT" ? body.equipmentCode! : null,
          requesterId: user.id,
          date: body.date,
          startMin,
          endMin,
          purpose: body.purpose,
          attendees: body.attendees,
          via: body.via,
          status: "PENDING",
        })
        .returning();

      await tx.insert(idempotencyKeys).values({ key, userId: user.id, scope: "booking.create", resourceId: id });
      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "booking.create",
        objectType: "booking",
        objectId: id,
        diff: { target: body.roomCode ?? body.equipmentCode, date: body.date, time: `${body.startTime}-${body.endTime}` },
      });
      await emit(tx, "booking.created", id, { userId: user.id, status: "PENDING" });
      return { booking: row, duplicate: false };
    });
  }

  async approve(user: AuthUser, id: string) {
    return this.db.transaction(async (tx) => {
      const [row] = await tx.select().from(bookings).where(eq(bookings.id, id)).for("update").limit(1);
      if (!row) throw new NotFoundException("Không có yêu cầu đặt phòng này");
      if (row.status !== "PENDING") throw new ConflictException("Yêu cầu không ở trạng thái chờ duyệt");

      if (row.targetType === "ROOM" && row.roomCode) {
        await tx.select().from(rooms).where(eq(rooms.code, row.roomCode)).for("update").limit(1);
        const [openInc] = await tx
          .select({ id: incidents.id })
          .from(incidents)
          .where(and(eq(incidents.roomCode, row.roomCode), inArray(incidents.status, OPEN_STATUSES)))
          .limit(1);
        if (openInc) throw new UnprocessableEntityException(`Phòng ${row.roomCode} đang khoá do sự cố #${openInc.id}`);
      } else if (row.equipmentCode) {
        const [eqRow] = await tx.select().from(equipment).where(eq(equipment.code, row.equipmentCode)).for("update").limit(1);
        if (!eqRow || eqRow.status !== "OK") throw new UnprocessableEntityException("Thiết bị đang bảo trì hoặc hỏng");
      }

      const targetCond =
        row.targetType === "ROOM"
          ? and(eq(bookings.targetType, "ROOM"), eq(bookings.roomCode, row.roomCode!))
          : and(eq(bookings.targetType, "EQUIPMENT"), eq(bookings.equipmentCode, row.equipmentCode!));

      const [overlap] = await tx
        .select({ id: bookings.id })
        .from(bookings)
        .where(
          and(
            targetCond,
            ne(bookings.id, id),
            eq(bookings.date, row.date),
            eq(bookings.status, "APPROVED"),
            lt(bookings.startMin, row.endMin),
            gt(bookings.endMin, row.startMin),
          ),
        )
        .limit(1);

      if (overlap) throw new ConflictException(`Trùng lịch với yêu cầu đã duyệt ${overlap.id}`);

      const [updated] = await tx
        .update(bookings)
        .set({ status: "APPROVED", reviewedBy: user.id, updatedAt: new Date() })
        .where(eq(bookings.id, id))
        .returning();

      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "booking.approve",
        objectType: "booking",
        objectId: id,
        diff: { status: ["PENDING", "APPROVED"] },
      });
      await emit(tx, "booking.approved", id, { userId: row.requesterId, status: "APPROVED" });
      return updated;
    });
  }

  async reject(user: AuthUser, id: string, reason?: string) {
    return this.db.transaction(async (tx) => {
      const [row] = await tx.select().from(bookings).where(eq(bookings.id, id)).for("update").limit(1);
      if (!row) throw new NotFoundException("Không có yêu cầu đặt phòng này");
      if (row.status !== "PENDING") throw new ConflictException("Yêu cầu không ở trạng thái chờ duyệt");

      const [updated] = await tx
        .update(bookings)
        .set({ status: "REJECTED", reviewedBy: user.id, rejectReason: reason ?? null, updatedAt: new Date() })
        .where(eq(bookings.id, id))
        .returning();

      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "booking.reject",
        objectType: "booking",
        objectId: id,
        diff: { status: ["PENDING", "REJECTED"], reason: reason ?? null },
      });
      await emit(tx, "booking.rejected", id, { userId: row.requesterId, status: "REJECTED", reason: reason ?? null });
      return updated;
    });
  }

  async cancel(user: AuthUser, id: string) {
    return this.db.transaction(async (tx) => {
      const [row] = await tx.select().from(bookings).where(eq(bookings.id, id)).for("update").limit(1);
      if (!row) throw new NotFoundException("Không có yêu cầu đặt phòng này");
      if (row.requesterId !== user.id && user.role !== "MANAGER") throw new NotFoundException("Không có yêu cầu đặt phòng này");
      if (row.status !== "PENDING") throw new ConflictException("Chỉ huỷ được yêu cầu đang chờ duyệt");

      const [updated] = await tx
        .update(bookings)
        .set({ status: "CANCELLED", updatedAt: new Date() })
        .where(eq(bookings.id, id))
        .returning();

      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "booking.cancel",
        objectType: "booking",
        objectId: id,
        diff: { status: ["PENDING", "CANCELLED"] },
      });
      await emit(tx, "booking.cancelled", id, { userId: row.requesterId, status: "CANCELLED" });
      return updated;
    });
  }
}

@Controller("bookings")
export class BookingsController {
  constructor(private readonly svc: BookingsService) {}

  @Get("resources")
  resources(@Query("date", { schema: DateStr.optional() }) date?: string) {
    const d = date ?? new Date().toISOString().slice(0, 10);
    return this.svc.resources(d);
  }

  @Get()
  list(@CurrentUser() user: AuthUser, @Query({ schema: ListBookingsQuery }) q: z.infer<typeof ListBookingsQuery>) {
    return this.svc.list(user, q);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthUser,
    @Headers("idempotency-key") rawKey: string | undefined,
    @Body({ schema: CreateBookingBody }) body: z.infer<typeof CreateBookingBody>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const key = IdempotencyKey.safeParse(rawKey);
    if (!key.success) throw new BadRequestException(key.error.issues[0]?.message ?? "Thiếu header Idempotency-Key");
    const r = await this.svc.create(user, key.data, body);
    res.status(r.duplicate ? 200 : 201);
    return r;
  }

  @Roles("MANAGER")
  @Post(":id/approve")
  approve(@CurrentUser() user: AuthUser, @Param("id", { schema: BookingId }) id: string) {
    return this.svc.approve(user, id);
  }

  @Roles("MANAGER")
  @Post(":id/reject")
  reject(
    @CurrentUser() user: AuthUser,
    @Param("id", { schema: BookingId }) id: string,
    @Body({ schema: RejectBookingBody }) body: z.infer<typeof RejectBookingBody>,
  ) {
    return this.svc.reject(user, id, body.reason);
  }

  @Post(":id/cancel")
  cancel(@CurrentUser() user: AuthUser, @Param("id", { schema: BookingId }) id: string) {
    return this.svc.cancel(user, id);
  }
}

@Module({ controllers: [BookingsController], providers: [BookingsService], exports: [BookingsService] })
export class BookingsModule {}
