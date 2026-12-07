/**
 * Giới hạn tần suất (NFR-11): đăng nhập và tạo sự cố.
 * Cửa sổ cố định: đếm trong `windowS` giây kể từ lần đếm đầu, vượt `max` → 429 kèm Retry-After.
 * Có REDIS_URL thì đếm trong Redis (đúng khi chạy nhiều tiến trình API), không có thì đếm trong bộ nhớ.
 * Đặt RATE_LIMIT=off để tắt khi chạy benchmark (RQ1/RQ2 gửi dồn từ một IP / một tài khoản).
 */
import {
  type CallHandler,
  type ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  type NestInterceptor,
  type OnModuleDestroy,
  SetMetadata,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request, Response } from "express";
import { Redis } from "ioredis";
import { type Observable, catchError, concatMap, from, map, throwError } from "rxjs";
import type { AuthUser } from "./auth.js";

export interface Counter {
  count: number;
  /** Mili giây còn lại của cửa sổ */
  ttlMs: number;
}

export interface RateStore {
  get(key: string): Promise<Counter>;
  incr(key: string, windowMs: number): Promise<Counter>;
  del(key: string): Promise<void>;
  close?(): Promise<void>;
}

/** Bộ đếm trong bộ nhớ – một tiến trình. `now` tiêm được để test. */
export class MemoryStore implements RateStore {
  private readonly m = new Map<string, { count: number; resetAt: number }>();
  constructor(private readonly now: () => number = Date.now) {}

  private live(key: string) {
    const e = this.m.get(key);
    if (e && e.resetAt <= this.now()) {
      this.m.delete(key);
      return undefined;
    }
    return e;
  }
  async get(key: string) {
    const e = this.live(key);
    return e ? { count: e.count, ttlMs: e.resetAt - this.now() } : { count: 0, ttlMs: 0 };
  }
  async incr(key: string, windowMs: number) {
    const e = this.live(key) ?? { count: 0, resetAt: this.now() + windowMs };
    e.count += 1;
    this.m.set(key, e);
    // Dọn khoá hết hạn để Map không phình mãi
    if (this.m.size > 10_000) for (const k of [...this.m.keys()]) this.live(k);
    return { count: e.count, ttlMs: e.resetAt - this.now() };
  }
  async del(key: string) {
    this.m.delete(key);
  }
}

class RedisStore implements RateStore {
  constructor(private readonly r: Redis) {}
  async get(key: string) {
    const [n, ttl] = await Promise.all([this.r.get(key), this.r.pttl(key)]);
    return { count: Number(n ?? 0), ttlMs: Math.max(0, ttl) };
  }
  async incr(key: string, windowMs: number) {
    const res = await this.r.multi().incr(key).pexpire(key, windowMs, "NX").pttl(key).exec();
    return { count: Number(res?.[0]?.[1] ?? 1), ttlMs: Math.max(0, Number(res?.[2]?.[1] ?? windowMs)) };
  }
  async del(key: string) {
    await this.r.del(key);
  }
  async close() {
    await this.r.quit().catch(() => {});
  }
}

export interface RatePolicy {
  name: string;
  /** Khoá đếm; trả null để bỏ qua (thiếu thông tin) */
  key: (req: Request, user?: AuthUser) => string | null;
  max: () => number;
  windowS: () => number;
  /**
   * all: mọi yêu cầu đều đếm (trước khi xử lý).
   * failure: chỉ đếm khi lỗi 4xx, thành công thì xoá bộ đếm (đăng nhập sai liên tiếp).
   * created: chỉ đếm khi tạo mới thật (bỏ qua gửi lại cùng Idempotency-Key).
   */
  count: "all" | "failure" | "created";
  message: (retryMin: number) => string;
}

const env = (name: string, fallback: number) => () => {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
};
const ipOf = (req: Request) => req.ip ?? req.socket.remoteAddress ?? "unknown";

export const RATE_POLICIES = {
  /** Đăng nhập sai liên tiếp theo (IP, email): mặc định 5 lần / 15 phút; đăng nhập đúng thì xoá */
  loginFailure: {
    name: "login",
    key: (req) => {
      const email = (req.body as { email?: unknown } | undefined)?.email;
      return typeof email === "string" ? `rl:login:${ipOf(req)}:${email.trim().toLowerCase()}` : null;
    },
    max: env("RATE_LOGIN_MAX", 5),
    windowS: env("RATE_LOGIN_WINDOW_S", 15 * 60),
    count: "failure",
    message: (m) => `Đăng nhập sai quá nhiều lần – thử lại sau ${m} phút`,
  },
  /** Gửi mã OTP đăng ký theo IP: mặc định 5 lần / 15 phút */
  registerOtp: {
    name: "registerOtp",
    key: (req) => `rl:reg-otp:${ipOf(req)}`,
    max: env("RATE_REGISTER_OTP_MAX", 5),
    windowS: env("RATE_REGISTER_OTP_WINDOW_S", 15 * 60),
    count: "all",
    message: (m) => `Yêu cầu gửi mã quá nhiều lần – thử lại sau ${m} phút`,
  },
  /** Tự đăng ký tài khoản theo IP: mặc định 5 tài khoản / 15 phút (bỏ qua gửi lại cùng Idempotency-Key) */
  register: {
    name: "register",
    key: (req) => `rl:register:${ipOf(req)}`,
    max: env("RATE_REGISTER_MAX", 5),
    windowS: env("RATE_REGISTER_WINDOW_S", 15 * 60),
    count: "created",
    message: (m) => `Đăng ký quá nhiều lần liên tiếp – thử lại sau ${m} phút`,
  },
  /** Tạo sự cố mới theo tài khoản: mặc định 10 sự cố / 10 phút */
  incidentCreate: {
    name: "incident",
    key: (_req, user) => (user ? `rl:incident:${user.id}` : null),
    max: env("RATE_INCIDENT_MAX", 10),
    windowS: env("RATE_INCIDENT_WINDOW_S", 10 * 60),
    count: "created",
    message: (m) => `Bạn đã gửi nhiều báo cáo liên tiếp – thử lại sau ${m} phút`,
  },
} satisfies Record<string, RatePolicy>;

export const RATE_LIMIT = "rateLimit";
/** Gắn chính sách giới hạn cho một route; dùng cùng `@UseInterceptors(RateLimitInterceptor)` */
export const RateLimit = (p: keyof typeof RATE_POLICIES) => SetMetadata(RATE_LIMIT, p);

/**
 * Interceptor (chạy sau AuthGuard nên đã có user). Kiểm tra trước khi xử lý; đếm theo `policy.count`.
 * Lỗi kho đếm (Redis chết) không chặn người dùng – ưu tiên báo được sự cố.
 */
@Injectable()
export class RateLimitInterceptor implements NestInterceptor, OnModuleDestroy {
  private readonly store: RateStore;

  constructor(private readonly reflector: Reflector) {
    const url = process.env.REDIS_URL;
    this.store = url && !process.env.VITEST ? new RedisStore(new Redis(url, { maxRetriesPerRequest: 1, lazyConnect: false })) : new MemoryStore();
  }

  async onModuleDestroy() {
    await this.store.close?.();
  }

  async intercept(ctx: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const name = this.reflector.get<keyof typeof RATE_POLICIES | undefined>(RATE_LIMIT, ctx.getHandler());
    if (!name || process.env.RATE_LIMIT === "off") return next.handle();
    const policy: RatePolicy = RATE_POLICIES[name];
    const http = ctx.switchToHttp();
    const req = http.getRequest<Request & { user?: AuthUser }>();
    const res = http.getResponse<Response>();
    const key = policy.key(req, req.user);
    if (!key) return next.handle();
    const max = policy.max();
    const windowMs = policy.windowS() * 1000;

    const safe = async <T>(f: () => Promise<T>) => {
      try {
        return await f();
      } catch {
        return null;
      }
    };
    const reject = (ttlMs: number) => {
      const retryS = Math.max(1, Math.ceil(ttlMs / 1000));
      res.setHeader("Retry-After", String(retryS));
      return new HttpException({ statusCode: 429, code: "RATE_LIMITED", retryAfter: retryS, message: policy.message(Math.ceil(retryS / 60)) }, HttpStatus.TOO_MANY_REQUESTS);
    };

    const cur = policy.count === "all" ? await safe(() => this.store.incr(key, windowMs)) : await safe(() => this.store.get(key));
    if (cur && (policy.count === "all" ? cur.count > max : cur.count >= max)) throw reject(cur.ttlMs);

    // Cập nhật bộ đếm xong mới trả phản hồi – yêu cầu kế tiếp luôn thấy số đúng
    return next.handle().pipe(
      concatMap((body) => {
        const created = !(body as { duplicate?: boolean } | undefined)?.duplicate;
        const after =
          policy.count === "failure" ? safe(() => this.store.del(key)) : policy.count === "created" && created ? safe(() => this.store.incr(key, windowMs)) : Promise.resolve(null);
        return from(after).pipe(map(() => body));
      }),
      catchError((err: unknown) => {
        const status = err instanceof HttpException ? err.getStatus() : 500;
        const counts = policy.count === "failure" && status >= 400 && status < 500 && status !== 429;
        return from(counts ? safe(() => this.store.incr(key, windowMs)) : Promise.resolve(null)).pipe(concatMap(() => throwError(() => err)));
      }),
    );
  }
}
