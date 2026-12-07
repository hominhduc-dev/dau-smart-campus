/**
 * Unit test cho UploadsService & UploadsController (không cần PostgreSQL, không gọi mạng thật).
 * - Chế độ Supabase Storage (mock globalThis.fetch): upload, xử lý lỗi 500 / lỗi mạng, fallback redirect.
 * - Chế độ fallback ổ đĩa cục bộ: ghi & đọc lại buffer, dọn file tạm.
 * - Validation: định dạng dataUrl & magic bytes ảnh.
 */
import { rm } from "node:fs/promises";
import path from "node:path";
import { BadRequestException, NotFoundException, ServiceUnavailableException } from "@nestjs/common";
import type { Response as ExpressResponse } from "express";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UploadsController, UploadsService } from "../src/uploads/uploads.module.js";

const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");
const ENV_KEYS = ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_STORAGE_BUCKET"] as const;

const VALID_PNG_BUF = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);
const VALID_PNG_DATA_URL = `data:image/png;base64,${VALID_PNG_BUF.toString("base64")}`;

const savedEnv: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>> = {};
const createdLocalFiles: string[] = [];

function clearSupabaseEnv() {
  for (const key of ENV_KEYS) {
    delete process.env[key];
  }
}

function setSupabaseEnv() {
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SECRET_KEY = "sb_secret_test";
  process.env.SUPABASE_STORAGE_BUCKET = "incident-photos";
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
}

describe("UploadsService & UploadsController", () => {
  beforeEach(() => {
    for (const key of ENV_KEYS) {
      savedEnv[key] = process.env[key];
    }
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    for (const key of ENV_KEYS) {
      if (savedEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = savedEnv[key];
      }
    }
    while (createdLocalFiles.length > 0) {
      const name = createdLocalFiles.pop();
      if (name) {
        await rm(path.join(UPLOAD_DIR, name), { force: true });
      }
    }
  });

  describe("Chế độ Supabase Storage", () => {
    beforeEach(() => {
      setSupabaseEnv();
    });

    it("upload PNG hợp lệ với SUPABASE_SECRET_KEY (sb_secret_*) → chỉ gửi apikey (không Authorization), cache-control đúng chuẩn và trả public URL", async () => {
      const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValue(new Response(JSON.stringify({ Key: "incident-photos/test.png" }), { status: 200 }));

      const svc = new UploadsService();
      const result = await svc.saveDataUrl(VALID_PNG_DATA_URL);

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const [calledUrl, init] = fetchSpy.mock.calls[0];
      const urlStr = String(calledUrl);
      const match = urlStr.match(
        /^https:\/\/example\.supabase\.co\/storage\/v1\/object\/incident-photos\/([a-f0-9-]+\.png)$/,
      );
      expect(match).not.toBeNull();
      const fileName = match![1];

      expect(init?.method).toBe("POST");
      const headers = new Headers(init?.headers);
      expect(headers.get("apikey")).toBe("sb_secret_test");
      expect(headers.has("authorization")).toBe(false);
      expect(headers.get("content-type")).toBe("image/png");
      expect(headers.get("x-upsert")).toBe("false");
      expect(headers.get("cache-control")).toBe("max-age=31536000");
      expect(init?.body).toBeInstanceOf(Uint8Array);
      expect(Buffer.from(init?.body as Uint8Array).equals(VALID_PNG_BUF)).toBe(true);

      expect(result).toEqual({
        url: `https://example.supabase.co/storage/v1/object/public/incident-photos/${fileName}`,
        size: VALID_PNG_BUF.length,
        mime: "image/png",
      });
    });

    it("upload PNG hợp lệ với legacy JWT key (SUPABASE_SERVICE_ROLE_KEY) → gửi cả apikey lẫn Authorization Bearer", async () => {
      const legacyJwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.sig";
      delete process.env.SUPABASE_SECRET_KEY;
      process.env.SUPABASE_SERVICE_ROLE_KEY = legacyJwt;

      const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValue(new Response(JSON.stringify({ Key: "incident-photos/legacy.png" }), { status: 200 }));

      const svc = new UploadsService();
      const result = await svc.saveDataUrl(VALID_PNG_DATA_URL);

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const [calledUrl, init] = fetchSpy.mock.calls[0];
      const match = String(calledUrl).match(
        /^https:\/\/example\.supabase\.co\/storage\/v1\/object\/incident-photos\/([a-f0-9-]+\.png)$/,
      );
      expect(match).not.toBeNull();
      const fileName = match![1];

      expect(init?.method).toBe("POST");
      const headers = new Headers(init?.headers);
      expect(headers.get("apikey")).toBe(legacyJwt);
      expect(headers.get("authorization")).toBe(`Bearer ${legacyJwt}`);
      expect(headers.get("content-type")).toBe("image/png");
      expect(headers.get("x-upsert")).toBe("false");
      expect(headers.get("cache-control")).toBe("max-age=31536000");

      expect(result).toEqual({
        url: `https://example.supabase.co/storage/v1/object/public/incident-photos/${fileName}`,
        size: VALID_PNG_BUF.length,
        mime: "image/png",
      });
    });

    it("Supabase trả HTTP 500 → ném ServiceUnavailableException và không lộ secret key", async () => {
      vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response("Internal error with sb_secret_test", { status: 500 }),
      );

      const svc = new UploadsService();
      let caught: unknown;
      try {
        await svc.saveDataUrl(VALID_PNG_DATA_URL);
      } catch (err) {
        caught = err;
      }

      expect(caught).toBeInstanceOf(ServiceUnavailableException);
      expect((caught as Error).message).not.toContain("sb_secret_test");
    });

    it("fetch ném lỗi mạng → ném ServiceUnavailableException và không lộ secret key", async () => {
      vi.spyOn(globalThis, "fetch").mockRejectedValue(
        new Error("connect ECONNREFUSED sb_secret_test"),
      );

      const svc = new UploadsService();
      let caught: unknown;
      try {
        await svc.saveDataUrl(VALID_PNG_DATA_URL);
      } catch (err) {
        caught = err;
      }

      expect(caught).toBeInstanceOf(ServiceUnavailableException);
      expect((caught as Error).message).not.toContain("sb_secret_test");
    });

    it("GET /uploads/:name khi không có file cục bộ → fallback redirect 302 tới public URL Supabase", async () => {
      const missingName = "11111111-2222-4333-8444-555555555555.png";
      const expectedUrl = `https://example.supabase.co/storage/v1/object/public/incident-photos/${missingName}`;

      const svc = new UploadsService();
      const readResult = await svc.read(missingName);
      expect(readResult).toEqual({ redirectUrl: expectedUrl });

      const controller = new UploadsController(svc);
      const redirect = vi.fn();
      const setHeader = vi.fn();
      const send = vi.fn();
      const mockRes = { redirect, setHeader, send } as unknown as ExpressResponse;

      await controller.serve(missingName, mockRes);

      expect(redirect).toHaveBeenCalledWith(302, expectedUrl);
      expect(send).not.toHaveBeenCalled();
    });
  });

  describe("Chế độ fallback ổ đĩa cục bộ", () => {
    beforeEach(() => {
      clearSupabaseEnv();
    });

    it("upload PNG hợp lệ → lưu ổ đĩa, trả /uploads/<uuid>.png và read() đọc lại đúng buffer", async () => {
      const fetchSpy = vi.spyOn(globalThis, "fetch");

      const svc = new UploadsService();
      const saved = await svc.saveDataUrl(VALID_PNG_DATA_URL);

      expect(fetchSpy).not.toHaveBeenCalled();
      expect(saved.url).toMatch(/^\/uploads\/[a-f0-9-]+\.png$/);
      expect(saved.size).toBe(VALID_PNG_BUF.length);
      expect(saved.mime).toBe("image/png");

      const fileName = saved.url.replace(/^\/uploads\//, "");
      createdLocalFiles.push(fileName);

      const loaded = await svc.read(fileName);
      expect("buf" in loaded).toBe(true);
      if ("buf" in loaded) {
        expect(loaded.mime).toBe("image/png");
        expect(loaded.buf.equals(VALID_PNG_BUF)).toBe(true);
      }
    });

    it("read() file không tồn tại khi không cấu hình Supabase → ném NotFoundException", async () => {
      const svc = new UploadsService();
      await expect(svc.read("aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee.png")).rejects.toThrow(NotFoundException);
    });
  });

  describe("Validation", () => {
    beforeEach(() => {
      clearSupabaseEnv();
    });

    it("dataUrl sai định dạng → ném BadRequestException", async () => {
      const svc = new UploadsService();
      for (const invalid of [
        "not-a-data-url",
        "data:text/plain;base64,aGVsbG8gd29ybGQ=",
        "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
        "data:image/png;base64,!!!khong-phai-base64!!!",
      ]) {
        await expect(svc.saveDataUrl(invalid)).rejects.toThrow(BadRequestException);
      }
    });

    it("nội dung giả mạo magic bytes (khai báo image/png nhưng dữ liệu văn bản) → ném BadRequestException", async () => {
      const svc = new UploadsService();
      const fakePayload = Buffer.from("fake-png-content-not-real-magic-bytes").toString("base64");
      await expect(svc.saveDataUrl(`data:image/png;base64,${fakePayload}`)).rejects.toThrow(BadRequestException);
    });

    it("buffer quá ngắn (< 12 byte) → ném BadRequestException", async () => {
      const svc = new UploadsService();
      const shortBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]).toString("base64");
      await expect(svc.saveDataUrl(`data:image/png;base64,${shortBuf}`)).rejects.toThrow(BadRequestException);
    });

    it("read() với tên tệp không hợp lệ (path traversal) → ném NotFoundException", async () => {
      const svc = new UploadsService();
      await expect(svc.read("../package.json")).rejects.toThrow(NotFoundException);
    });
  });
});
