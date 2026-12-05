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

export interface SendResult {
  idempotencyKey: string;
  id: string;
  duplicate: boolean;
}

/**
 * POST /incidents với Idempotency-Key – API thật (chế độ API) hoặc /api/incidents (demo).
 * Ném lỗi khi mất mạng để vòng gửi dừng lại.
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
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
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
