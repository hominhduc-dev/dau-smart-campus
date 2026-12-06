import { Body, Controller, Get, Injectable, Module, NotFoundException, Param, Patch, Post } from "@nestjs/common";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { type AuthUser, CurrentUser, Roles } from "../auth/auth.js";
import { type Db, InjectDb } from "../db/db.module.js";
import {
  attendanceClassStats,
  attendanceRecords,
  campusEvents,
  deviceLoans,
  lostFoundItems,
  maintenancePlans,
  maintenanceTasks,
  roomBookings,
} from "../db/schema.js";

const CreateEventBody = z.object({
  title: z.string().min(3).max(160),
  dateLong: z.string().min(2).max(60),
  time: z.string().min(2).max(40),
  place: z.string().min(2).max(120),
  desc: z.string().max(1000).optional().default(""),
  scope: z.string().min(2).max(60).optional().default("Khoa Kiến trúc"),
  adminState: z.string().optional().default("Mở đăng ký"),
});

const CreateBookingBody = z.object({
  resourceName: z.string().min(2).max(100),
  resourceMeta: z.string().max(120).optional().default("Phòng học"),
  resourceKind: z.string().max(40).optional().default("Phòng học"),
  day: z.number().int().min(1).max(31),
  slot: z.string().min(2).max(20),
  timeRange: z.string().min(2).max(40),
  purpose: z.string().min(2).max(200),
  people: z.number().int().min(1).max(500).optional().default(1),
  via: z.string().max(30).optional().default("Web"),
});

const PatchBookingBody = z.object({
  status: z.enum(["pending", "approved", "rejected"]),
});

const CreateLostFoundBody = z.object({
  title: z.string().min(2).max(140),
  place: z.string().min(2).max(120),
  kind: z.enum(["found", "lost"]),
});

const PatchLostFoundBody = z.object({
  status: z.enum(["keep", "back", "lost"]),
});

const PatchMaintenanceBody = z.object({
  steps: z.array(z.object({ id: z.string(), label: z.string(), done: z.boolean() })).optional(),
  note: z.string().max(500).optional(),
  status: z.enum(["pending", "in_progress", "done"]).optional(),
});

const CreateLoanBody = z.object({
  room: z.string().min(2).max(120),
  receiveAt: z.string().min(2).max(60),
  returnAt: z.string().min(2).max(60),
  items: z.array(z.object({ name: z.string(), qty: z.number().int().min(1) })).min(1),
});

@Injectable()
export class CampusService {
  constructor(@InjectDb() private readonly db: Db) {}

  listEvents() {
    return this.db.select().from(campusEvents).orderBy(campusEvents.day);
  }

  async createEvent(body: z.infer<typeof CreateEventBody>, user: AuthUser) {
    const slug = `${body.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32)}-${Date.now().toString(36)}`;
    const [row] = await this.db
      .insert(campusEvents)
      .values({
        slug,
        type: "Hội thảo",
        org: user.name,
        day: "17",
        date: "17/12",
        dateLong: body.dateLong,
        time: body.time,
        title: body.title,
        place: body.place,
        registered: 1,
        capacity: 120,
        state: "open",
        adminState: body.adminState,
        desc: body.desc,
        scope: body.scope,
      })
      .returning();
    return row;
  }

  async toggleEvent(slug: string) {
    const [ev] = await this.db.select().from(campusEvents).where(eq(campusEvents.slug, slug)).limit(1);
    if (!ev) throw new NotFoundException("Không tìm thấy sự kiện");
    const nextReg = ev.state === "reg" ? "open" : "reg";
    const nextCount = Math.max(0, ev.registered + (nextReg === "reg" ? 1 : -1));
    const [updated] = await this.db
      .update(campusEvents)
      .set({ state: nextReg, registered: nextCount })
      .where(eq(campusEvents.slug, slug))
      .returning();
    return updated;
  }

  listBookings() {
    return this.db.select().from(roomBookings).orderBy(desc(roomBookings.createdAt));
  }

  async createBooking(body: z.infer<typeof CreateBookingBody>, user: AuthUser) {
    const id = `BK-2412-${String(Math.floor(100 + Math.random() * 899))}`;
    const [row] = await this.db
      .insert(roomBookings)
      .values({
        id,
        resourceName: body.resourceName,
        resourceMeta: body.resourceMeta,
        resourceKind: body.resourceKind,
        day: body.day,
        slot: body.slot,
        timeRange: body.timeRange,
        requesterName: user.name,
        purpose: body.purpose,
        people: body.people,
        via: body.via,
        status: "pending",
        checkNote: "Không trùng lịch · trong sức chứa",
        ok: true,
      })
      .returning();
    return row;
  }

  async patchBooking(id: string, status: "pending" | "approved" | "rejected") {
    const [updated] = await this.db.update(roomBookings).set({ status }).where(eq(roomBookings.id, id)).returning();
    if (!updated) throw new NotFoundException("Không tìm thấy yêu cầu đặt phòng");
    return updated;
  }

  listLostFound() {
    return this.db.select().from(lostFoundItems).orderBy(desc(lostFoundItems.createdAt));
  }

  async createLostFound(body: z.infer<typeof CreateLostFoundBody>, user: AuthUser) {
    const id = `TL-${String(Math.floor(420 + Math.random() * 500))}`;
    const [row] = await this.db
      .insert(lostFoundItems)
      .values({
        id,
        title: body.title,
        place: body.place,
        dateLabel: "Hôm nay",
        poster: user.name,
        kind: body.kind,
        status: body.kind === "found" ? "keep" : "lost",
      })
      .returning();
    return row;
  }

  async patchLostFound(id: string, status: "keep" | "back" | "lost") {
    const [updated] = await this.db.update(lostFoundItems).set({ status }).where(eq(lostFoundItems.id, id)).returning();
    if (!updated) throw new NotFoundException("Không tìm thấy tin đồ thất lạc");
    return updated;
  }

  async listMaintenance() {
    const [plans, tasks] = await Promise.all([
      this.db.select().from(maintenancePlans).orderBy(maintenancePlans.id),
      this.db.select().from(maintenanceTasks).orderBy(maintenanceTasks.id),
    ]);
    return { plans, tasks };
  }

  async patchMaintenanceTask(id: string, body: z.infer<typeof PatchMaintenanceBody>) {
    const [updated] = await this.db
      .update(maintenanceTasks)
      .set({
        ...(body.steps !== undefined ? { steps: body.steps } : {}),
        ...(body.note !== undefined ? { note: body.note } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
      })
      .where(eq(maintenanceTasks.id, id))
      .returning();
    if (!updated) throw new NotFoundException("Không tìm thấy công việc bảo trì");
    return updated;
  }

  async listAttendance() {
    const [records, classStats] = await Promise.all([
      this.db.select().from(attendanceRecords).orderBy(attendanceRecords.id),
      this.db.select().from(attendanceClassStats).orderBy(attendanceClassStats.id),
    ]);
    return { records, classStats };
  }

  listLoans() {
    return this.db.select().from(deviceLoans).orderBy(desc(deviceLoans.createdAt));
  }

  async createLoan(body: z.infer<typeof CreateLoanBody>, user: AuthUser) {
    const [row] = await this.db
      .insert(deviceLoans)
      .values({
        room: body.room,
        receiveAt: body.receiveAt,
        returnAt: body.returnAt,
        items: body.items,
        requesterName: user.name,
        status: "pending",
      })
      .returning();
    return row;
  }
}

@Controller("campus")
export class CampusController {
  constructor(private readonly campus: CampusService) {}

  @Get("events")
  events() {
    return this.campus.listEvents();
  }

  @Post("events")
  @Roles("LECTURER", "MANAGER")
  createEvent(@Body({ schema: CreateEventBody }) body: z.infer<typeof CreateEventBody>, @CurrentUser() user: AuthUser) {
    return this.campus.createEvent(body, user);
  }

  @Post("events/:slug/toggle")
  toggleEvent(@Param("slug") slug: string) {
    return this.campus.toggleEvent(slug);
  }

  @Get("bookings")
  bookings() {
    return this.campus.listBookings();
  }

  @Post("bookings")
  createBooking(@Body({ schema: CreateBookingBody }) body: z.infer<typeof CreateBookingBody>, @CurrentUser() user: AuthUser) {
    return this.campus.createBooking(body, user);
  }

  @Patch("bookings/:id")
  @Roles("MANAGER")
  patchBooking(@Param("id") id: string, @Body({ schema: PatchBookingBody }) body: z.infer<typeof PatchBookingBody>) {
    return this.campus.patchBooking(id, body.status);
  }

  @Get("lost-found")
  lostFound() {
    return this.campus.listLostFound();
  }

  @Post("lost-found")
  createLostFound(@Body({ schema: CreateLostFoundBody }) body: z.infer<typeof CreateLostFoundBody>, @CurrentUser() user: AuthUser) {
    return this.campus.createLostFound(body, user);
  }

  @Patch("lost-found/:id")
  patchLostFound(@Param("id") id: string, @Body({ schema: PatchLostFoundBody }) body: z.infer<typeof PatchLostFoundBody>) {
    return this.campus.patchLostFound(id, body.status);
  }

  @Get("maintenance")
  maintenance() {
    return this.campus.listMaintenance();
  }

  @Patch("maintenance/:id")
  @Roles("TECHNICIAN", "MANAGER")
  patchMaintenance(@Param("id") id: string, @Body({ schema: PatchMaintenanceBody }) body: z.infer<typeof PatchMaintenanceBody>) {
    return this.campus.patchMaintenanceTask(id, body);
  }

  @Get("attendance")
  attendance() {
    return this.campus.listAttendance();
  }

  @Get("loans")
  loans() {
    return this.campus.listLoans();
  }

  @Post("loans")
  @Roles("LECTURER", "MANAGER")
  createLoan(@Body({ schema: CreateLoanBody }) body: z.infer<typeof CreateLoanBody>, @CurrentUser() user: AuthUser) {
    return this.campus.createLoan(body, user);
  }
}

@Module({
  controllers: [CampusController],
  providers: [CampusService],
})
export class CampusModule {}
