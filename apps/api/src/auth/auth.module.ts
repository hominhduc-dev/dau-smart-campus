import { Body, Controller, Get, HttpCode, Injectable, Module, Post, UnauthorizedException, UseInterceptors } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule, JwtService } from "@nestjs/jwt";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { type Db, InjectDb } from "../db/db.module.js";
import { users } from "../db/schema.js";
import { AuthGuard, type AuthUser, CurrentUser, type JwtClaims, Public } from "./auth.js";
import { RateLimit, RateLimitInterceptor } from "./rate-limit.js";

const LoginBody = z.object({
  email: z.email().max(120),
  password: z.string().min(1).max(200),
});

/** Hash giả để so sánh khi email không tồn tại – thời gian phản hồi như nhau */
const DUMMY_HASH = bcrypt.hashSync("khong-ton-tai", 10);

@Injectable()
export class AuthService {
  constructor(
    @InjectDb() private readonly db: Db,
    private readonly jwt: JwtService,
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
        secret: process.env.JWT_SECRET ?? "dev-secret-chi-dung-khi-phat-trien",
        signOptions: { expiresIn: (process.env.JWT_EXPIRES_IN ?? "8h") as `${number}h` },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, RateLimitInterceptor, { provide: APP_GUARD, useClass: AuthGuard }],
  exports: [RateLimitInterceptor],
})
export class AuthModule {}
