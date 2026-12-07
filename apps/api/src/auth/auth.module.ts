import { randomBytes } from "node:crypto";
import { BadRequestException, Body, ConflictException, Controller, Get, Headers, HttpCode, Injectable, Module, Post, Res, UnauthorizedException, UseInterceptors } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule, JwtService } from "@nestjs/jwt";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import type { Response } from "express";
import { z } from "zod";
import { type Db, InjectDb } from "../db/db.module.js";
import { auditLogs, idempotencyKeys, outboxEvents, users } from "../db/schema.js";
import { IdempotencyKey } from "../incidents/incidents.schemas.js";
import { AuthGuard, type AuthUser, CurrentUser, type JwtClaims, Public } from "./auth.js";
import { MailService, OtpService } from "./otp.js";
import { RateLimit, RateLimitInterceptor } from "./rate-limit.js";

const DAU_GMAIL_RE = /^[a-z0-9._-]+_\d+@dau\.edu\.vn$/i;

const SchoolEmail = z
  .email("Email không hợp lệ")
  .max(120)
  .transform((e) => e.trim().toLowerCase())
  .refine((e) => DAU_GMAIL_RE.test(e), "Chỉ cho phép đăng ký bằng Gmail sinh viên theo định dạng ten_mssv@dau.edu.vn");

const LoginBody = z.object({
  email: z.email().max(120),
  password: z.string().min(1).max(200),
});

export const RegisterOtpBody = z.object({
  email: SchoolEmail,
});

export const RegisterBody = z.object({
  name: z.string().trim().min(2, "Họ tên cần ít nhất 2 ký tự").max(80),
  email: SchoolEmail,
  unit: z.string().trim().min(2, "Lớp / Khoa cần ít nhất 2 ký tự").max(80),
  password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(200),
  otp: z.string().regex(/^\d{6}$/, "Mã xác thực gồm đúng 6 chữ số"),
});
type RegisterInput = z.infer<typeof RegisterBody>;

/** Khoá mặc định chỉ dùng khi phát triển; giá trị mẫu trong .env.example cũng coi là chưa đặt */
const DEV_SECRET = "dev-secret-chi-dung-khi-phat-trien";
const WEAK_SECRETS = new Set([DEV_SECRET, "doi-khoa-nay-khi-trien-khai"]);

/**
 * Khoá ký JWT (NFR-10). NODE_ENV=production mà chưa đặt, còn giá trị mẫu hoặc ngắn hơn 32 ký tự → không khởi động,
 * vì ai biết khoá mặc định đều tự ký được token quản lý.
 */
export function jwtSecret(env: NodeJS.ProcessEnv = process.env): string {
  const secret = env.JWT_SECRET?.trim();
  if (env.NODE_ENV === "production" && (!secret || WEAK_SECRETS.has(secret) || secret.length < 32)) {
    throw new Error("JWT_SECRET chưa đặt hoặc quá yếu – đặt chuỗi ngẫu nhiên ≥ 32 ký tự trước khi chạy production (ví dụ: openssl rand -base64 48)");
  }
  return secret || DEV_SECRET;
}

/** Hash giả để so sánh khi email không tồn tại – thời gian phản hồi như nhau */
const DUMMY_HASH = bcrypt.hashSync("khong-ton-tai", 10);

@Injectable()
export class AuthService {
  constructor(
    @InjectDb() private readonly db: Db,
    private readonly jwt: JwtService,
    private readonly otp: OtpService,
    private readonly mail: MailService,
  ) {}

  async login(email: string, password: string) {
    const [u] = await this.db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
    // So sánh mật khẩu kể cả khi không có user để không lộ email nào tồn tại qua thời gian phản hồi
    const ok = await bcrypt.compare(password, u?.passwordHash ?? DUMMY_HASH);
    if (!u || !ok || !u.active) throw new UnauthorizedException("Email hoặc mật khẩu không đúng");
    const claims: JwtClaims = { sub: u.id, role: u.role, name: u.name };
    return {
      accessToken: await this.jwt.signAsync(claims),
      user: { id: u.id, name: u.name, email: u.email, role: u.role, unit: u.unit },
    };
  }

  /** POST /auth/register/otp – gửi mã OTP 6 chữ số tới Gmail trường @dau.edu.vn */
  async sendRegisterOtp(email: string) {
    const [taken] = await this.db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (taken) throw new ConflictException({ statusCode: 409, code: "EMAIL_TAKEN", message: "Email này đã được đăng ký tài khoản" });
    const { code, expiresIn, resendAfter } = await this.otp.issue(email);
    try {
      await this.mail.sendOtp(email, code, Math.max(1, Math.ceil(expiresIn / 60)));
    } catch (err) {
      await this.otp.consume(email);
      throw err;
    }
    return { sent: true, expiresIn, resendAfter };
  }

  /**
   * POST /auth/register – tự đăng ký tài khoản Sinh viên bằng email @dau.edu.vn kèm OTP (FR-AUTH-08).
   * Idempotent theo Idempotency-Key; ghi users + outbox_events + audit_logs trong cùng transaction.
   */
  async register(key: string, body: RegisterInput) {
    // Kiểm tra idempotency trước khi kiểm OTP: nếu mạng rớt sau khi commit và đã xoá OTP, gửi lại cùng khoá vẫn nhận kết quả cũ
    const [prevEarly] = await this.db.select().from(idempotencyKeys).where(eq(idempotencyKeys.key, key)).limit(1);
    if (prevEarly) {
      if (prevEarly.scope !== "auth.register" || prevEarly.userId !== body.email) {
        throw new ConflictException({ statusCode: 409, code: "IDEMPOTENCY_CONFLICT", message: "Idempotency-Key đã được dùng cho một yêu cầu khác" });
      }
      const [existing] = await this.db.select().from(users).where(eq(users.id, prevEarly.resourceId)).limit(1);
      if (!existing || !(await bcrypt.compare(body.password, existing.passwordHash))) {
        throw new ConflictException({ statusCode: 409, code: "IDEMPOTENCY_CONFLICT", message: "Idempotency-Key không khớp thông tin đăng ký" });
      }
      const claims: JwtClaims = { sub: existing.id, role: existing.role, name: existing.name };
      return {
        accessToken: await this.jwt.signAsync(claims),
        user: { id: existing.id, name: existing.name, email: existing.email, role: existing.role, unit: existing.unit },
        duplicate: true,
      };
    }

    await this.otp.verify(body.email, body.otp);

    const hash = await bcrypt.hash(body.password, 10);
    const { user: u, duplicate } = await this.db.transaction(async (tx) => {
      const id = `u-${randomBytes(4).toString("hex")}`;
      const claimed = await tx
        .insert(idempotencyKeys)
        .values({ key, userId: body.email, scope: "auth.register", resourceId: id })
        .onConflictDoNothing()
        .returning();
      if (claimed.length === 0) {
        const [prev] = await tx.select().from(idempotencyKeys).where(eq(idempotencyKeys.key, key)).limit(1);
        if (!prev || prev.scope !== "auth.register" || prev.userId !== body.email) {
          throw new ConflictException({ statusCode: 409, code: "IDEMPOTENCY_CONFLICT", message: "Idempotency-Key đã được dùng cho một yêu cầu khác" });
        }
        const [existing] = await tx.select().from(users).where(eq(users.id, prev.resourceId)).limit(1);
        if (!existing || !(await bcrypt.compare(body.password, existing.passwordHash))) {
          throw new ConflictException({ statusCode: 409, code: "IDEMPOTENCY_CONFLICT", message: "Idempotency-Key không khớp thông tin đăng ký" });
        }
        return { user: existing, duplicate: true };
      }
      const [taken] = await tx.select({ id: users.id }).from(users).where(eq(users.email, body.email)).limit(1);
      if (taken) throw new ConflictException({ statusCode: 409, code: "EMAIL_TAKEN", message: "Email này đã được đăng ký tài khoản" });

      const [inserted] = await tx
        .insert(users)
        .values({ id, email: body.email, passwordHash: hash, name: body.name, role: "STUDENT", unit: body.unit, active: true })
        .onConflictDoNothing({ target: users.email })
        .returning();
      if (!inserted) throw new ConflictException({ statusCode: 409, code: "EMAIL_TAKEN", message: "Email này đã được đăng ký tài khoản" });

      const info = { name: body.name, email: body.email, role: "STUDENT" as const, unit: body.unit, selfRegistered: true };
      await tx.insert(outboxEvents).values({ type: "user.created", aggregateId: id, payload: { userId: id, ...info } });
      await tx.insert(auditLogs).values({ actorId: id, actorLabel: body.name, action: "user.register", objectType: "user", objectId: id, diff: info });
      return { user: inserted, duplicate: false };
    });
    if (!duplicate) await this.otp.consume(body.email);
    const claims: JwtClaims = { sub: u.id, role: u.role, name: u.name };
    return {
      accessToken: await this.jwt.signAsync(claims),
      user: { id: u.id, name: u.name, email: u.email, role: u.role, unit: u.unit },
      duplicate,
    };
  }

  async me(id: string) {
    const [u] = await this.db
      .select({ id: users.id, name: users.name, email: users.email, role: users.role, unit: users.unit })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    if (!u) throw new UnauthorizedException();
    return u;
  }
}

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** POST /auth/login → { accessToken, user } · sai liên tiếp quá giới hạn → 429 RATE_LIMITED (NFR-11) */
  @Public()
  @Post("login")
  @HttpCode(200)
  @RateLimit("loginFailure")
  @UseInterceptors(RateLimitInterceptor)
  login(@Body({ schema: LoginBody }) body: z.infer<typeof LoginBody>) {
    return this.auth.login(body.email, body.password);
  }

  /** POST /auth/register/otp → { sent, expiresIn, resendAfter } · gửi mã OTP 6 chữ số tới @dau.edu.vn */
  @Public()
  @Post("register/otp")
  @HttpCode(200)
  @RateLimit("registerOtp")
  @UseInterceptors(RateLimitInterceptor)
  sendRegisterOtp(@Body({ schema: RegisterOtpBody }) body: z.infer<typeof RegisterOtpBody>) {
    return this.auth.sendRegisterOtp(body.email);
  }

  /** POST /auth/register → { accessToken, user, duplicate } · chỉ nhận email @dau.edu.vn kèm OTP, vai trò STUDENT */
  @Public()
  @Post("register")
  @RateLimit("register")
  @UseInterceptors(RateLimitInterceptor)
  async register(
    @Headers("idempotency-key") rawKey: string | undefined,
    @Body({ schema: RegisterBody }) body: RegisterInput,
    @Res({ passthrough: true }) res: Response,
  ) {
    const key = IdempotencyKey.safeParse(rawKey);
    if (!key.success) throw new BadRequestException(key.error.issues[0]?.message ?? "Thiếu header Idempotency-Key");
    const r = await this.auth.register(key.data, body);
    res.status(r.duplicate ? 200 : 201);
    return r;
  }

  @Get("me")
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }
}

@Module({
  imports: [
    JwtModule.registerAsync({
      global: true,
      useFactory: () => ({
        secret: jwtSecret(),
        signOptions: { expiresIn: (process.env.JWT_EXPIRES_IN ?? "8h") as `${number}h` },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, OtpService, MailService, RateLimitInterceptor, { provide: APP_GUARD, useClass: AuthGuard }],
  exports: [RateLimitInterceptor, MailService, OtpService],
})
export class AuthModule {}
