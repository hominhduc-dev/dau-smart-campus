/**
 * Xác thực email @dau.edu.vn bằng mã OTP 6 chữ số (FR-AUTH-08).
 * Lưu hash SHA-256 của mã trong Redis (có REDIS_URL) hoặc bộ nhớ (dev/test), hết hạn sau 5 phút,
 * giới hạn gửi lại 60 giây và tối đa 5 lần nhập sai.
 * Gửi mail qua Resend (RESEND_API_KEY) hoặc SMTP/Gmail App Password (SMTP_USER + SMTP_PASS);
 * môi trường dev không cấu hình mail sẽ ghi mã ra log máy chủ.
 */
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  type OnModuleDestroy,
  ServiceUnavailableException,
} from "@nestjs/common";
import { Redis } from "ioredis";
import nodemailer, { type Transporter } from "nodemailer";

export interface OtpMailPayload {
  to: string;
  code: string;
  ttlMin: number;
}
export type OtpMailSender = (payload: OtpMailPayload) => Promise<void>;

interface OtpRecord {
  hash: string;
  attempts: number;
  resendAt: number;
  expiresAt: number;
}

const envInt = (name: string, fallback: number) => {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? Math.floor(v) : fallback;
};

const hashOtp = (email: string, code: string) => createHash("sha256").update(`${email.toLowerCase()}:${code}`).digest("hex");

function safeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

@Injectable()
export class MailService {
  private readonly log = new Logger("Mail");
  private transporter?: Transporter;
  private customSender?: OtpMailSender;

  /** Dùng trong test để bắt mã OTP mà không gửi mạng ngoài */
  useSender(fn?: OtpMailSender) {
    this.customSender = fn;
  }

  async sendOtp(to: string, code: string, ttlMin: number): Promise<void> {
    if (this.customSender) {
      await this.customSender({ to, code, ttlMin });
      return;
    }

    const spaced = `${code.slice(0, 3)} ${code.slice(3)}`;
    const subject = `[DAU Smart Campus] Mã xác thực đăng ký: ${code}`;
    const text = [
      "Xin chào,",
      "",
      `Mã xác thực đăng ký tài khoản DAU Smart Campus của bạn là: ${spaced}`,
      `Mã có hiệu lực trong ${ttlMin} phút. Vui lòng không chia sẻ mã này cho người khác.`,
      "",
      "Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này.",
      "Trường Đại học Kiến trúc Đà Nẵng – DAU Smart Campus",
    ].join("\n");
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#0f172a">
        <h2 style="margin:0 0 12px;font-size:18px;color:#1d4ed8">DAU Smart Campus</h2>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6">
          Mã xác thực đăng ký tài khoản bằng Gmail trường của bạn là:
        </p>
        <div style="background:#f1f5f9;border-radius:10px;padding:16px;text-align:center;font-size:28px;font-weight:700;letter-spacing:6px;color:#0f172a">
          ${spaced}
        </div>
        <p style="margin:16px 0 0;font-size:13px;color:#475569;line-height:1.5">
          Mã có hiệu lực trong <strong>${ttlMin} phút</strong>. Không chia sẻ mã này cho bất kỳ ai.
        </p>
      </div>
    `.trim();

    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (resendKey) {
      const from = process.env.SMTP_FROM?.trim() || "DAU Smart Campus <onboarding@resend.dev>";
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [to], subject, text, html }),
      });
      if (!res.ok) {
        const err = await res.text().catch(() => "");
        this.log.error(`Gửi OTP qua Resend thất bại (${res.status}): ${err.slice(0, 200)}`);
        throw new ServiceUnavailableException("Không gửi được email xác thực. Vui lòng thử lại sau.");
      }
      return;
    }

    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    if (smtpUser && smtpPass) {
      if (!this.transporter) {
        const port = envInt("SMTP_PORT", 465);
        this.transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST?.trim() || "smtp.gmail.com",
          port,
          secure: port === 465,
          auth: { user: smtpUser, pass: smtpPass },
        });
      }
      const from = process.env.SMTP_FROM?.trim() || `DAU Smart Campus <${smtpUser}>`;
      try {
        await this.transporter.sendMail({ from, to, subject, text, html });
      } catch (e) {
        this.log.error(`Gửi OTP qua SMTP thất bại: ${String(e).slice(0, 200)}`);
        throw new ServiceUnavailableException("Không gửi được email xác thực. Vui lòng thử lại sau.");
      }
      return;
    }

    if (process.env.NODE_ENV === "production" && !process.env.VITEST) {
      throw new ServiceUnavailableException("Dịch vụ gửi email xác thực chưa được cấu hình trên máy chủ");
    }
    this.log.warn(`[DEV] Chưa cấu hình SMTP/Resend – OTP đăng ký cho ${to}: ${code} (hết hạn ${ttlMin} phút)`);
  }
}

@Injectable()
export class OtpService implements OnModuleDestroy {
  private readonly redis?: Redis;
  private readonly mem = new Map<string, OtpRecord>();

  constructor() {
    const url = process.env.REDIS_URL;
    if (url && !process.env.VITEST) {
      this.redis = new Redis(url, { maxRetriesPerRequest: 1, lazyConnect: false });
    }
  }

  async onModuleDestroy() {
    await this.redis?.quit().catch(() => {});
  }

  private key(email: string) {
    return `otp:reg:${email.toLowerCase()}`;
  }

  private async get(email: string): Promise<OtpRecord | null> {
    const k = this.key(email);
    if (this.redis) {
      const raw = await this.redis.get(k);
      if (!raw) return null;
      const rec = JSON.parse(raw) as OtpRecord;
      return rec.expiresAt > Date.now() ? rec : null;
    }
    const rec = this.mem.get(k);
    if (!rec) return null;
    if (rec.expiresAt <= Date.now()) {
      this.mem.delete(k);
      return null;
    }
    return rec;
  }

  private async set(email: string, rec: OtpRecord): Promise<void> {
    const k = this.key(email);
    const ttlMs = Math.max(1000, rec.expiresAt - Date.now());
    if (this.redis) {
      await this.redis.set(k, JSON.stringify(rec), "PX", ttlMs);
      return;
    }
    this.mem.set(k, rec);
    if (this.mem.size > 5000) {
      const now = Date.now();
      for (const [ek, ev] of this.mem) if (ev.expiresAt <= now) this.mem.delete(ek);
    }
  }

  async consume(email: string): Promise<void> {
    const k = this.key(email);
    if (this.redis) await this.redis.del(k);
    else this.mem.delete(k);
  }

  async issue(email: string): Promise<{ code: string; expiresIn: number; resendAfter: number }> {
    const ttlS = envInt("OTP_TTL_S", 300);
    const cooldownS = envInt("OTP_COOLDOWN_S", 60);
    const now = Date.now();
    const existing = await this.get(email);
    if (existing && existing.resendAt > now) {
      const retryAfter = Math.max(1, Math.ceil((existing.resendAt - now) / 1000));
      throw new HttpException(
        { statusCode: 429, code: "OTP_COOLDOWN", retryAfter, message: `Vui lòng chờ ${retryAfter} giây trước khi gửi lại mã` },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    await this.set(email, {
      hash: hashOtp(email, code),
      attempts: 0,
      resendAt: now + cooldownS * 1000,
      expiresAt: now + ttlS * 1000,
    });
    return { code, expiresIn: ttlS, resendAfter: cooldownS };
  }

  async verify(email: string, code: string): Promise<void> {
    const maxAttempts = envInt("OTP_MAX_ATTEMPTS", 5);
    const rec = await this.get(email);
    if (!rec) {
      throw new BadRequestException({
        statusCode: 400,
        code: "OTP_EXPIRED",
        message: "Mã xác thực đã hết hạn hoặc chưa được gửi. Vui lòng yêu cầu mã mới.",
      });
    }
    const expected = hashOtp(email, code);
    if (safeEqualHex(rec.hash, expected)) return;

    const attempts = rec.attempts + 1;
    if (attempts >= maxAttempts) {
      await this.consume(email);
      throw new BadRequestException({
        statusCode: 400,
        code: "OTP_LOCKED",
        message: "Nhập sai mã xác thực quá 5 lần. Vui lòng gửi lại mã mới.",
      });
    }
    await this.set(email, { ...rec, attempts });
    const left = maxAttempts - attempts;
    throw new BadRequestException({
      statusCode: 400,
      code: "OTP_INVALID",
      message: `Mã xác thực không đúng (còn ${left} lần thử)`,
    });
  }
}
