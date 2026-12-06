/**
 * Quản lý tài khoản (FR-AUTH-06): thêm tài khoản, khoá / mở khoá.
 * Ma trận quyền cố định theo vai trò (`@Roles` trong mã) – không sửa từ giao diện (D29).
 */
import { randomBytes } from "node:crypto";
import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import bcrypt from "bcryptjs";
import { and, eq, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import type { AuthUser } from "../auth/auth.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { auditLogs, categoryEnum, idempotencyKeys, incidents, outboxEvents, roleEnum, staff, users } from "../db/schema.js";

export const CreateUserBody = z
  .object({
    name: z.string().trim().min(2, "Họ tên cần ít nhất 2 ký tự").max(80),
    email: z.email("Email không hợp lệ").max(120).transform((e) => e.trim().toLowerCase()),
    role: z.enum(roleEnum.enumValues),
    unit: z.string().trim().min(2, "Đơn vị cần ít nhất 2 ký tự").max(80),
    /** Bắt buộc với KTV: chuyên môn chính và tầng thường trực – dùng cho điều phối */
    technician: z.object({ skill: z.enum(categoryEnum.enumValues), floor: z.number().int().min(1).max(8) }).optional(),
  })
  .refine((b) => b.role !== "TECHNICIAN" || b.technician, { message: "Kỹ thuật viên cần chuyên môn và tầng thường trực", path: ["technician"] });
export type CreateUser = z.infer<typeof CreateUserBody>;

export const UserIdParam = z.string().regex(/^[a-z0-9-]{2,40}$/, "Mã tài khoản không hợp lệ");
export const UpdateUserBody = z.object({ active: z.boolean() });

/** Mật khẩu tạm 12 ký tự, chỉ trả về một lần lúc tạo */
const tempPassword = () => randomBytes(9).toString("base64url");
const CLOSED: ("RESOLVED" | "AWAITING_CONFIRMATION")[] = ["RESOLVED", "AWAITING_CONFIRMATION"];

@Injectable()
export class UsersService {
  constructor(@InjectDb() private readonly db: Db) {}

  /**
   * POST /users – idempotent theo Idempotency-Key. Gửi lại cùng khoá → tài khoản đã tạo, `tempPassword: null`
   * (mật khẩu không lưu dạng rõ). Email đã có → 409 EMAIL_TAKEN.
   */
  async create(actor: AuthUser, key: string, body: CreateUser) {
    const password = tempPassword();
    const hash = await bcrypt.hash(password, 10);
    return this.db.transaction(async (tx) => {
      const id = `u-${randomBytes(4).toString("hex")}`;
      const claimed = await tx.insert(idempotencyKeys).values({ key, userId: actor.id, scope: "user.create", resourceId: id }).onConflictDoNothing().returning();
      if (claimed.length === 0) {
        const [prev] = await tx.select().from(idempotencyKeys).where(eq(idempotencyKeys.key, key)).limit(1);
        if (prev.userId !== actor.id || prev.scope !== "user.create") throw new ConflictException("Idempotency-Key đã được dùng cho một yêu cầu khác");
        const [u] = await this.publicUser(tx, prev.resourceId);
        return { user: u, tempPassword: null, duplicate: true };
      }
      const [taken] = await tx.select({ id: users.id }).from(users).where(eq(users.email, body.email)).limit(1);
      if (taken) throw new ConflictException({ statusCode: 409, code: "EMAIL_TAKEN", message: "Email đã có tài khoản" });

      // Hai yêu cầu song song cùng email: bản thứ hai vướng ràng buộc unique → vẫn trả 409 thay vì 500
      const inserted = await tx
        .insert(users)
        .values({ id, email: body.email, passwordHash: hash, name: body.name, role: body.role, unit: body.unit })
        .onConflictDoNothing({ target: users.email })
        .returning({ id: users.id });
      if (inserted.length === 0) throw new ConflictException({ statusCode: 409, code: "EMAIL_TAKEN", message: "Email đã có tài khoản" });
      if (body.role === "TECHNICIAN" && body.technician) {
        // KTV mới: chưa có lịch sử nên tốc độ mặc định 0,7; chưa vào ca cho tới khi tổ trưởng xếp
        await tx.insert(staff).values({ userId: id, team: body.unit, skills: { [body.technician.skill]: 1 }, floor: body.technician.floor, onShift: false });
      }
      const info = { name: body.name, email: body.email, role: body.role, unit: body.unit, ...(body.technician ? { technician: body.technician } : {}) };
      await tx.insert(outboxEvents).values({ type: "user.created", aggregateId: id, payload: { userId: id, ...info } });
      await tx.insert(auditLogs).values({ actorId: actor.id, actorLabel: actor.name, action: "user.create", objectType: "user", objectId: id, diff: info });
      const [u] = await this.publicUser(tx, id);
      return { user: u, tempPassword: password, duplicate: false };
    });
  }

  /**
   * PATCH /users/:id { active } – khoá / mở khoá. Có hiệu lực ngay (AuthGuard đọc trạng thái từ DB, socket bị ngắt).
   * Không tự khoá mình (409 SELF_LOCK). KTV còn việc đang mở → 409 OPEN_TASKS, phải phân công lại trước.
   */
  async setActive(actor: AuthUser, id: string, active: boolean) {
    return this.db.transaction(async (tx) => {
      const [cur] = await tx.select().from(users).where(eq(users.id, id)).for("update").limit(1);
      if (!cur) throw new NotFoundException("Không có tài khoản này");
      if (id === actor.id) throw new ConflictException({ statusCode: 409, code: "SELF_LOCK", message: "Không thể tự khoá tài khoản của mình" });
      if (cur.active !== active) {
        if (!active) {
          const [{ n }] = await tx
            .select({ n: sql<number>`count(*)::int` })
            .from(incidents)
            .where(and(eq(incidents.assigneeId, id), notInArray(incidents.status, CLOSED)));
          if (n > 0) throw new ConflictException({ statusCode: 409, code: "OPEN_TASKS", message: `Còn ${n} việc đang giao cho tài khoản này – phân công lại trước khi khoá` });
        }
        await tx.update(users).set({ active }).where(eq(users.id, id));
        await tx.insert(outboxEvents).values({ type: "user.updated", aggregateId: id, payload: { userId: id, active } });
        await tx.insert(auditLogs).values({
          actorId: actor.id,
          actorLabel: actor.name,
          action: active ? "user.unlock" : "user.lock",
          objectType: "user",
          objectId: id,
          diff: { active: [cur.active, active] },
        });
      }
      const [u] = await this.publicUser(tx, id);
      return u;
    });
  }

  private publicUser(tx: Pick<Db, "select">, id: string) {
    return tx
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
      .where(eq(users.id, id))
      .limit(1);
  }
}
