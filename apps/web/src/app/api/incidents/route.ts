import { z } from "zod";

/**
 * Endpoint giả lập POST /incidents của NestJS – chỉ để chứng minh luồng offline (RQ1):
 * cùng một Idempotency-Key gửi nhiều lần chỉ tạo đúng một sự cố.
 * Lưu trong bộ nhớ tiến trình; khởi động lại server là mất (đủ cho demo).
 */
const Body = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  roomCode: z.string().min(1).max(60),
  equipmentCode: z.string().max(40).optional(),
  photos: z.number().int().min(0).max(10),
});

type Store = { seq: number; byKey: Map<string, { id: string; createdAt: string }> };
const g = globalThis as typeof globalThis & { __dauIncidents?: Store };
// Mã bắt đầu từ SC-0500 để không trùng mã client tự sinh trong bản demo
const store: Store = (g.__dauIncidents ??= { seq: 500, byKey: new Map() });

export async function POST(req: Request) {
  const key = req.headers.get("idempotency-key");
  if (!key || key.length < 8 || key.length > 64) {
    return Response.json({ error: "Thiếu hoặc sai header Idempotency-Key" }, { status: 400 });
  }

  const hit = store.byKey.get(key);
  if (hit) {
    // Bản gửi lại: trả kết quả cũ, không tạo thêm
    return Response.json({ ...hit, duplicate: true }, { status: 200 });
  }

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Dữ liệu báo cáo không hợp lệ" }, { status: 422 });
  }

  const created = { id: `SC-0${store.seq++}`, createdAt: new Date().toISOString() };
  store.byKey.set(key, created);
  return Response.json({ ...created, duplicate: false }, { status: 201 });
}
