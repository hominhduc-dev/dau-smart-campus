import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { BadRequestException, Body, Controller, Get, Injectable, Module, NotFoundException, Param, Post, Res } from "@nestjs/common";
import type { Response } from "express";
import { z } from "zod";
import { Public } from "../auth/auth.js";

const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");
const MAX_BYTES = 5 * 1024 * 1024;
const FileName = z.string().regex(/^[a-f0-9-]+\.(png|jpg|webp)$/, "Tên tệp không hợp lệ");

export const UploadImageBody = z.object({
  dataUrl: z.string().min(20).max(8_000_000),
});

function detectImageType(buf: Buffer): { ext: "png" | "jpg" | "webp"; mime: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return { ext: "png", mime: "image/png" };
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return { ext: "webp", mime: "image/webp" };
  return null;
}

@Injectable()
export class UploadsService {
  async saveDataUrl(dataUrl: string) {
    const m = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!m) throw new BadRequestException("Định dạng ảnh không hợp lệ (chỉ nhận PNG, JPEG, WebP)");
    const buf = Buffer.from(m[2], "base64");
    if (buf.length === 0 || buf.length > MAX_BYTES) throw new BadRequestException("Ảnh phải nhỏ hơn 5 MB");
    const kind = detectImageType(buf);
    if (!kind) throw new BadRequestException("Nội dung tệp không phải ảnh hợp lệ");

    await mkdir(UPLOAD_DIR, { recursive: true });
    const name = `${randomUUID()}.${kind.ext}`;
    await writeFile(path.join(UPLOAD_DIR, name), buf);
    return { url: `/uploads/${name}`, size: buf.length, mime: kind.mime };
  }

  async read(name: string) {
    const safe = FileName.safeParse(name);
    if (!safe.success) throw new NotFoundException("Không tìm thấy ảnh");
    try {
      const buf = await readFile(path.join(UPLOAD_DIR, safe.data));
      const ext = safe.data.split(".").pop();
      const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
      return { buf, mime };
    } catch {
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
    const { buf, mime } = await this.svc.read(name);
    res.setHeader("Content-Type", mime);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.send(buf);
  }
}

@Module({ controllers: [UploadsController], providers: [UploadsService], exports: [UploadsService] })
export class UploadsModule {}
