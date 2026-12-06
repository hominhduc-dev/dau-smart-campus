/**
 * Hàng đợi báo cáo ngoại tuyến lưu trong IndexedDB (sống qua lần tải lại trang, tắt trình duyệt).
 * Schema phải khớp với public/sw.js – Service Worker đọc cùng DB để gửi lại bằng Background Sync.
 */
import { openDB, type DBSchema } from "idb";
import { API_URL, apiMode, loadSession } from "./api";
import type { QueuedReport } from "./types";

export const DB_NAME = "dau-smart-campus";
export const SYNC_TAG = "report-queue";

/** Bản ghi trong hàng đợi: phần hiển thị + payload gửi lên server */
export interface QueueRecord extends QueuedReport {
  description?: string;
  equipmentCode?: string;
}

/** Cấu hình cho Service Worker: gửi lại lên API thật (kèm token) thay vì endpoint giả lập */
export interface SwConfig {
  apiUrl: string;
  token: string;
}

interface Schema extends DBSchema {
  queue: { key: string; value: QueueRecord };
  sent: { key: string; value: QueueRecord };
  meta: { key: string; value: SwConfig };
}

const db = () =>
  openDB<Schema>(DB_NAME, 2, {
    upgrade(d) {
      if (!d.objectStoreNames.contains("queue")) d.createObjectStore("queue", { keyPath: "idempotencyKey" });
      if (!d.objectStoreNames.contains("sent")) d.createObjectStore("sent", { keyPath: "idempotencyKey" });
      if (!d.objectStoreNames.contains("meta")) d.createObjectStore("meta");
    },
  });

const supported = () => typeof indexedDB !== "undefined";

export async function enqueue(r: QueueRecord) {
  if (!supported()) return;
  await (await db()).put("queue", r);
}

/** Lưu/xoá cấu hình gửi lại cho Service Worker khi đăng nhập/đăng xuất ở chế độ API */
export async function saveSwConfig(c: SwConfig | null) {
  if (!supported()) return;
  const d = await db();
  if (c) await d.put("meta", c, "config");
  else await d.delete("meta", "config");
}

export async function loadAll(): Promise<{ pending: QueueRecord[]; sent: QueueRecord[] }> {
  if (!supported()) return { pending: [], sent: [] };
  const d = await db();
  return { pending: await d.getAll("queue"), sent: await d.getAll("sent") };
}

export async function markSent(key: string, id: string) {
  if (!supported()) return;
  const d = await db();
  const tx = d.transaction(["queue", "sent"], "readwrite");
  const rec = await tx.objectStore("queue").get(key);
  if (rec) {
    await tx.objectStore("sent").put({ ...rec, sentAs: id });
    await tx.objectStore("queue").delete(key);
  }
  await tx.done;
}

/** Đánh dấu bản ghi bị server từ chối hẳn – giữ trong hàng đợi để người dùng xem lý do rồi tự xoá */
export async function markFailed(key: string, message: string) {
  if (!supported()) return;
  const d = await db();
  const rec = await d.get("queue", key);
  if (rec) await d.put("queue", { ...rec, failed: message });
}

/** Người dùng xoá một báo cáo không gửi được khỏi hàng đợi */
export async function discard(key: string) {
  if (!supported()) return;
  await (await db()).delete("queue", key);
}

/**
 * Chính sách mã lỗi (D33) – public/sw.js có bản sao, sửa thì sửa cả hai.
 * 4xx là lỗi vĩnh viễn, trừ 401 (phiên hết hạn, gửi lại sau khi đăng nhập), 408 và 429 (tạm thời).
 */
export const isPermanent = (status: number) => status >= 400 && status < 500 && status !== 401 && status !== 408 && status !== 429;

/** Server từ chối hẳn báo cáo – gửi lại cũng không khác, vòng gửi bỏ qua bản này và gửi tiếp */
export class QueueRejected extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "QueueRejected";
  }
}

/** Lấy thông báo lỗi từ body JSON của server ({ message: string | string[] }) */
async function errorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { message?: unknown };
    const m = body.message;
    if (typeof m === "string" && m) return m;
    if (Array.isArray(m) && m.length) return m.map(String).join("; ");
  } catch {
    // body không phải JSON
  }
  return `HTTP ${res.status}`;
}

export interface QueueFailure {
  idempotencyKey: string;
  message: string;
}

export interface SendResult {
  idempotencyKey: string;
  id: string;
  duplicate: boolean;
}

/**
 * POST /incidents với Idempotency-Key – API thật (chế độ API) hoặc /api/incidents (demo).
 * Ném `QueueRejected` khi server từ chối hẳn (bỏ qua, gửi bản sau);
 * ném `Error` khi mất mạng, 401, 408, 429, 5xx để vòng gửi dừng và thử lại sau.
 */
export async function postReport(r: QueueRecord): Promise<SendResult> {
  const token = apiMode ? loadSession()?.token : undefined;
  const res = await fetch(apiMode ? `${API_URL}/incidents` : "/api/incidents", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": r.idempotencyKey,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ title: r.title, description: r.description, roomCode: r.roomCode, equipmentCode: r.equipmentCode, photos: r.photos }),
  });
  if (!res.ok) {
    if (isPermanent(res.status)) throw new QueueRejected(res.status, await errorMessage(res));
    throw new Error(`HTTP ${res.status}`);
  }
  const data = (await res.json()) as { id: string; duplicate: boolean };
  return { idempotencyKey: r.idempotencyKey, id: data.id, duplicate: data.duplicate };
}

/** Nhờ Service Worker gửi lại khi có mạng (Chrome/Edge). Trình duyệt khác: client tự gửi khi có sự kiện online. */
export async function requestBackgroundSync() {
  try {
    const reg = await navigator.serviceWorker?.ready;
    const sync = (reg as ServiceWorkerRegistration & { sync?: { register: (tag: string) => Promise<void> } })?.sync;
    await sync?.register(SYNC_TAG);
  } catch {
    // Không hỗ trợ hoặc bị chặn – client sẽ tự gửi khi online
  }
}
