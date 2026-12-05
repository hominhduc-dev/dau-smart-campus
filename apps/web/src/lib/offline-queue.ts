/**
 * Hàng đợi báo cáo ngoại tuyến lưu trong IndexedDB (sống qua lần tải lại trang, tắt trình duyệt).
 * Schema phải khớp với public/sw.js – Service Worker đọc cùng DB để gửi lại bằng Background Sync.
 */
import { openDB, type DBSchema } from "idb";
import type { QueuedReport } from "./types";

export const DB_NAME = "dau-smart-campus";
export const SYNC_TAG = "report-queue";

/** Bản ghi trong hàng đợi: phần hiển thị + payload gửi lên server */
export interface QueueRecord extends QueuedReport {
  description?: string;
  equipmentCode?: string;
}

interface Schema extends DBSchema {
  queue: { key: string; value: QueueRecord };
  sent: { key: string; value: QueueRecord };
}

const db = () =>
  openDB<Schema>(DB_NAME, 1, {
    upgrade(d) {
      if (!d.objectStoreNames.contains("queue")) d.createObjectStore("queue", { keyPath: "idempotencyKey" });
      if (!d.objectStoreNames.contains("sent")) d.createObjectStore("sent", { keyPath: "idempotencyKey" });
    },
  });

const supported = () => typeof indexedDB !== "undefined";

export async function enqueue(r: QueueRecord) {
  if (!supported()) return;
  await (await db()).put("queue", r);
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

/** POST /api/incidents với Idempotency-Key. Ném lỗi khi mất mạng để vòng gửi dừng lại. */
export async function postReport(r: QueueRecord): Promise<SendResult> {
  const res = await fetch("/api/incidents", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": r.idempotencyKey },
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
