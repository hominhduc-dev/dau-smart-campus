import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Injectable,
  Logger,
  Module,
  NotFoundException,
  type OnModuleInit,
  Param,
  Post,
  Res,
  ServiceUnavailableException,
} from "@nestjs/common";
import type { Response } from "express";
import { z } from "zod";
import { Public } from "../auth/auth.js";

const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");
const MAX_BYTES = 5 * 1024 * 1024;
const SUPABASE_TIMEOUT_MS = 15_000;
const FileName = z.string().regex(/^[a-f0-9-]+\.(png|jpg|webp)$/, "Tên tệp không hợp lệ");

export const UploadImageBody = z.object({
  dataUrl: z.string().min(20).max(8_000_000),
});

interface SupabaseStorageConfig {
  url: string;
  key: string;
  bucket: string;
}

function readSupabaseEnv() {
  const url = (process.env.SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
  const key = process.env.SUPABASE_SECRET_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  const bucket = process.env.SUPABASE_STORAGE_BUCKET?.trim() || "incident-photos";
  return { url, key, bucket };
}

function getSupabaseStorageConfig(): SupabaseStorageConfig | null {
  const { url, key, bucket } = readSupabaseEnv();
  if (!url || !key || !/^https?:\/\//i.test(url)) return null;
  return { url, key, bucket };
}

function publicObjectUrl(cfg: SupabaseStorageConfig, name: string): string {
  return `${cfg.url}/storage/v1/object/public/${encodeURIComponent(cfg.bucket)}/${name}`;
}

function detectImageType(buf: Buffer): { ext: "png" | "jpg" | "webp"; mime: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return { ext: "png", mime: "image/png" };
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return { ext: "webp", mime: "image/webp" };
  return null;
}

@Injectable()
export class UploadsService implements OnModuleInit {
  private readonly logger = new Logger(UploadsService.name);

  onModuleInit() {
    const { url, key, bucket } = readSupabaseEnv();
    if (url && !/^https?:\/\//i.test(url)) {
      this.logger.warn("Cấu hình SUPABASE_URL không hợp lệ (phải bắt đầu bằng http:// hoặc https://) — dùng ổ đĩa cục bộ (uploads/)");
      return;
    }
    if ((url && !key) || (!url && key)) {
      this.logger.warn(
        "Thiếu một trong hai biến SUPABASE_URL / SUPABASE_SECRET_KEY (hoặc SUPABASE_SERVICE_ROLE_KEY) — dùng ổ đĩa cục bộ (uploads/)",
      );
      return;
    }
    if (url && key) {
      this.logger.log(`Lưu trữ ảnh: Supabase Storage (bucket: ${bucket})`);
    } else {
      this.logger.log("Lưu trữ ảnh: ổ đĩa cục bộ (uploads/)");
    }
  }

  async saveDataUrl(dataUrl: string) {
    const m = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!m) throw new BadRequestException("Định dạng ảnh không hợp lệ (chỉ nhận PNG, JPEG, WebP)");
    const buf = Buffer.from(m[2], "base64");
    if (buf.length === 0 || buf.length > MAX_BYTES) throw new BadRequestException("Ảnh phải nhỏ hơn 5 MB");
    const kind = detectImageType(buf);
    if (!kind) throw new BadRequestException("Nội dung tệp không phải ảnh hợp lệ");

    const name = `${randomUUID()}.${kind.ext}`;
    const cfg = getSupabaseStorageConfig();
    if (cfg) {
      let res: globalThis.Response;
      try {
        res = await fetch(`${cfg.url}/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${name}`, {
          method: "POST",
          headers: {
            apikey: cfg.key,
            ...(cfg.key.startsWith("sb_secret_") ? {} : { Authorization: `Bearer ${cfg.key}` }),
            "Content-Type": kind.mime,
            "x-upsert": "false",
            "cache-control": "max-age=31536000",
          },
          body: new Uint8Array(buf),
          signal: AbortSignal.timeout(SUPABASE_TIMEOUT_MS),
        });
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        this.logger.error(`Supabase Storage upload lỗi kết nối (bucket "${cfg.bucket}"): ${reason}`);
        throw new ServiceUnavailableException("Không tải được ảnh lên bộ lưu trữ. Vui lòng thử lại.");
      }
      if (!res.ok) {
        const detail = (await res.text().catch(() => "")).slice(0, 200);
        this.logger.error(`Supabase Storage upload thất bại (HTTP ${res.status}, bucket "${cfg.bucket}")${detail ? `: ${detail}` : ""}`);
        throw new ServiceUnavailableException("Không tải được ảnh lên bộ lưu trữ. Vui lòng thử lại.");
      }
      return { url: publicObjectUrl(cfg, name), size: buf.length, mime: kind.mime };
    }

    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(path.join(UPLOAD_DIR, name), buf);
    return { url: `/uploads/${name}`, size: buf.length, mime: kind.mime };
  }

  async read(name: string): Promise<{ buf: Buffer; mime: string } | { redirectUrl: string }> {
    const safe = FileName.safeParse(name);
    if (!safe.success) throw new NotFoundException("Không tìm thấy ảnh");
    try {
      const buf = await readFile(path.join(UPLOAD_DIR, safe.data));
      const ext = safe.data.split(".").pop();
      const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
      return { buf, mime };
    } catch {
      const cfg = getSupabaseStorageConfig();
      if (cfg) {
        return { redirectUrl: publicObjectUrl(cfg, safe.data) };
      }
      throw new NotFoundException("Không tìm thấy ảnh");
    }
  }
}

@Controller("uploads")
export class UploadsController {
  constructor(private readonly svc: UploadsService) {}

  @Post()
  upload(@Body({ schema: UploadImageBody }) body: z.infer<typeof UploadImageBody>) {
    return this.svc.saveDataUrl(body.dataUrl);
  }

  @Public()
  @Get(":name")
  async serve(@Param("name") name: string, @Res() res: Response) {
    const result = await this.svc.read(name);
    if ("redirectUrl" in result) {
      res.redirect(302, result.redirectUrl);
      return;
    }
    res.setHeader("Content-Type", result.mime);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.send(result.buf);
  }
}

@Module({ controllers: [UploadsController], providers: [UploadsService], exports: [UploadsService] })
export class UploadsModule {}
