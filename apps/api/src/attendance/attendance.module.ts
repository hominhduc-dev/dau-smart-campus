import { createHmac, randomBytes } from "node:crypto";
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
} from "@nestjs/common";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { type AuthUser, CurrentUser, Roles } from "../auth/auth.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { attendanceRecords, attendanceSessions, auditLogs, outboxEvents, rooms, users } from "../db/schema.js";

const SessionId = z.string().regex(/^AS-\d{4,}$/, "Mã phiên dạng AS-0001");

export const CreateSessionBody = z.object({
  subject: z.string().trim().min(2).max(120),
  roomCode: z.string().trim().min(1).max(60),
  timeLabel: z.string().trim().min(2).max(40).default("14:00 – 16:30"),
  totalStudents: z.coerce.number().int().min(1).max(500).default(60),
  requireGps: z.boolean().default(true),
});

export const CheckInBody = z.object({
  token: z.string().trim().min(4).max(120).optional(),
  studentId: z.string().trim().min(1).max(40).optional(),
  status: z.enum(["PRESENT", "LATE", "EXCUSED"]).default("PRESENT"),
});

export function signWindow(secret: string, windowIdx: number): string {
  return createHmac("sha256", secret).update(String(windowIdx)).digest("hex").slice(0, 12);
}

@Injectable()
export class AttendanceService {
  constructor(@InjectDb() private readonly db: Db) {}

  async summary(user: AuthUser) {
    const [sessions, myRecords] = await Promise.all([
      this.db.select().from(attendanceSessions).orderBy(desc(attendanceSessions.createdAt)).limit(30),
      this.db.select().from(attendanceRecords).where(eq(attendanceRecords.studentId, user.id)),
    ]);

    const recMap = new Map(myRecords.map((r) => [r.sessionId, r]));
    const today = new Date().toISOString().slice(0, 10);
    const todaySessions = sessions
      .filter((s) => s.sessionDate === today || s.active)
      .map((s) => {
        const rec = recMap.get(s.id);
        return {
          id: s.id,
          subject: s.subject,
          time: s.timeLabel,
          room: s.roomCode,
          active: s.active,
          state: rec ? ("present" as const) : s.active ? ("open" as const) : ("closed" as const),
          at: rec ? new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Ho_Chi_Minh" }).format(rec.checkedInAt) : null,
        };
      });

    const subjectMap = new Map<string, { attended: number; total: number }>();
    for (const s of sessions) {
      const cur = subjectMap.get(s.subject) ?? { attended: 0, total: 0 };
      cur.total += 1;
      const rec = recMap.get(s.id);
      if (rec && (rec.status === "PRESENT" || rec.status === "LATE")) cur.attended += 1;
      subjectMap.set(s.subject, cur);
    }

    const total = sessions.length;
    const attended = myRecords.filter((r) => r.status === "PRESENT" || r.status === "LATE").length;
    const late = myRecords.filter((r) => r.status === "LATE").length;
    const excused = myRecords.filter((r) => r.status === "EXCUSED").length;
    const absent = Math.max(0, total - attended - excused);

    return {
      attended,
      total,
      pct: total ? Math.round((attended / total) * 100) : 100,
      late,
      absent,
      excused,
      today: todaySessions,
      subjects: [...subjectMap.entries()].map(([name, v]) => ({ name, attended: v.attended, total: v.total })),
    };
  }

  async activeSession() {
    const [session] = await this.db
      .select()
      .from(attendanceSessions)
      .orderBy(desc(attendanceSessions.active), desc(attendanceSessions.createdAt))
      .limit(1);
    if (!session) return null;

    const records = await this.db
      .select({
        studentId: attendanceRecords.studentId,
        name: users.name,
        unit: users.unit,
        status: attendanceRecords.status,
        via: attendanceRecords.via,
        checkedInAt: attendanceRecords.checkedInAt,
      })
      .from(attendanceRecords)
      .innerJoin(users, eq(users.id, attendanceRecords.studentId))
      .where(eq(attendanceRecords.sessionId, session.id))
      .orderBy(desc(attendanceRecords.checkedInAt));

    const win = Math.floor(Date.now() / 30_000);
    const qrToken = signWindow(session.secret, win);
    const present = records.filter((r) => r.status === "PRESENT").length;
    const late = records.filter((r) => r.status === "LATE").length;

    return {
      id: session.id,
      subject: session.subject,
      roomCode: session.roomCode,
      sessionDate: session.sessionDate,
      timeLabel: session.timeLabel,
      totalStudents: session.totalStudents,
      requireGps: session.requireGps,
      active: session.active,
      qrToken,
      ttlSeconds: 30 - (Math.floor(Date.now() / 1000) % 30),
      present,
      late,
      absent: Math.max(0, session.totalStudents - present - late),
      recent: records.slice(0, 10),
    };
  }

  async createSession(user: AuthUser, body: z.infer<typeof CreateSessionBody>) {
    const [room] = await this.db.select().from(rooms).where(eq(rooms.code, body.roomCode)).limit(1);
    if (!room) throw new BadRequestException("Phòng không tồn tại");

    return this.db.transaction(async (tx) => {
      const [{ seq }] = (await tx.execute(sql`SELECT nextval(pg_get_serial_sequence('attendance_sessions', 'seq'))::int AS seq`)).rows as { seq: number }[];
      const id = `AS-${String(seq).padStart(4, "0")}`;
      const [session] = await tx
        .insert(attendanceSessions)
        .values({
          id,
          seq,
          subject: body.subject,
          roomCode: body.roomCode,
          lecturerId: user.id,
          sessionDate: new Date().toISOString().slice(0, 10),
          timeLabel: body.timeLabel,
          totalStudents: body.totalStudents,
          requireGps: body.requireGps,
          secret: randomBytes(16).toString("hex"),
          active: true,
        })
        .returning();

      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "attendance.session_create",
        objectType: "attendance_session",
        objectId: id,
        diff: { subject: body.subject, roomCode: body.roomCode },
      });
      return session;
    });
  }

  async toggleGps(id: string, requireGps: boolean) {
    const [updated] = await this.db
      .update(attendanceSessions)
      .set({ requireGps })
      .where(eq(attendanceSessions.id, id))
      .returning();
    if (!updated) throw new NotFoundException("Không có phiên điểm danh này");
    return updated;
  }

  async endSession(user: AuthUser, id: string) {
    return this.db.transaction(async (tx) => {
      const [updated] = await tx
        .update(attendanceSessions)
        .set({ active: false, endedAt: new Date() })
        .where(eq(attendanceSessions.id, id))
        .returning();
      if (!updated) throw new NotFoundException("Không có phiên điểm danh này");

      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "attendance.session_end",
        objectType: "attendance_session",
        objectId: id,
      });
      return updated;
    });
  }

  async checkIn(user: AuthUser, id: string, body: z.infer<typeof CheckInBody>) {
    return this.db.transaction(async (tx) => {
      const [session] = await tx.select().from(attendanceSessions).where(eq(attendanceSessions.id, id)).for("update").limit(1);
      if (!session) throw new NotFoundException("Không có phiên điểm danh này");
      if (!session.active) throw new ConflictException("Phiên điểm danh đã kết thúc");

      const isManual = !!body.studentId && (user.role === "LECTURER" || user.role === "MANAGER");
      const targetStudentId = isManual ? body.studentId! : user.id;

      if (!isManual) {
        if (!body.token) throw new BadRequestException("Thiếu mã QR điểm danh");
        const win = Math.floor(Date.now() / 30_000);
        const valid = body.token === signWindow(session.secret, win) || body.token === signWindow(session.secret, win - 1);
        if (!valid) throw new BadRequestException("Mã QR đã hết hạn (quá 30 giây), vui lòng quét mã mới");
      }

      const [existing] = await tx
        .select()
        .from(attendanceRecords)
        .where(and(eq(attendanceRecords.sessionId, id), eq(attendanceRecords.studentId, targetStudentId)))
        .limit(1);
      if (existing) return { record: existing, duplicate: true };

      const [record] = await tx
        .insert(attendanceRecords)
        .values({
          sessionId: id,
          studentId: targetStudentId,
          status: isManual ? body.status : "PRESENT",
          via: isManual ? "MANUAL" : "QR",
        })
        .returning();

      await tx.insert(outboxEvents).values({
        type: "attendance.checked_in",
        aggregateId: id,
        payload: { sessionId: id, studentId: targetStudentId },
      });
      return { record, duplicate: false };
    });
  }
}

@Controller("attendance")
export class AttendanceController {
  constructor(private readonly svc: AttendanceService) {}

  @Get("summary")
  summary(@CurrentUser() user: AuthUser) {
    return this.svc.summary(user);
  }

  @Get("sessions/active")
  activeSession() {
    return this.svc.activeSession();
  }

  @Roles("LECTURER", "MANAGER")
  @Post("sessions")
  createSession(@CurrentUser() user: AuthUser, @Body({ schema: CreateSessionBody }) body: z.infer<typeof CreateSessionBody>) {
    return this.svc.createSession(user, body);
  }

  @Roles("LECTURER", "MANAGER")
  @Patch("sessions/:id/gps")
  toggleGps(@Param("id", { schema: SessionId }) id: string, @Body({ schema: z.object({ requireGps: z.boolean() }) }) body: { requireGps: boolean }) {
    return this.svc.toggleGps(id, body.requireGps);
  }

  @Roles("LECTURER", "MANAGER")
  @Post("sessions/:id/end")
  endSession(@CurrentUser() user: AuthUser, @Param("id", { schema: SessionId }) id: string) {
    return this.svc.endSession(user, id);
  }

  @Post("sessions/:id/check-in")
  checkIn(@CurrentUser() user: AuthUser, @Param("id", { schema: SessionId }) id: string, @Body({ schema: CheckInBody }) body: z.infer<typeof CheckInBody>) {
    return this.svc.checkIn(user, id, body);
  }
}

@Module({ controllers: [AttendanceController], providers: [AttendanceService], exports: [AttendanceService] })
export class AttendanceModule {}
