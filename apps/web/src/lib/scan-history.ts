/**
 * Lịch sử quét QR / gõ mã trên thiết bị này (localStorage) – mục "Quét gần đây" ở màn Quét QR.
 * Chỉ lưu đường dẫn đích (phòng hoặc thiết bị), không lưu dữ liệu cá nhân; tối đa 5 mục, mới nhất trước.
 */
import { roomBySlug } from "./mock-data";

export interface ScanEntry {
  href: string;
  kind: "room" | "equipment";
  title: string;
}

const KEY = "dau.scan-history.v1";
const MAX = 5;
const listeners = new Set<() => void>();

function describe(href: string): ScanEntry | null {
  const room = /^\/rooms\/([^/]+)$/.exec(href);
  if (room) {
    const r = roomBySlug(room[1]);
    return r ? { href, kind: "room", title: /^P\.\d/.test(r.code) ? `Phòng ${r.code}` : r.code } : null;
  }
  const eq = /^\/report\/(TB-[A-Z0-9-]+)$/.exec(href);
  return eq ? { href, kind: "equipment", title: `Thiết bị ${eq[1]}` } : null;
}

/** Ghi lại một lần mở phòng/thiết bị từ màn Quét QR */
export function recordScan(href: string) {
  const entry = describe(href);
  if (!entry || typeof window === "undefined") return;
  try {
    const next = [entry, ...readScans().filter((e) => e.href !== href)].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
    listeners.forEach((l) => l());
  } catch {
    // localStorage bị chặn (chế độ riêng tư): bỏ qua, không ảnh hưởng việc mở trang
  }
}

/** Đọc lại từ chuỗi lưu trữ; mục hỏng hoặc không còn hợp lệ bị bỏ qua */
export function parseScans(raw: string): ScanEntry[] {
  try {
    const list = JSON.parse(raw) as unknown;
    return Array.isArray(list) ? list.flatMap((e: { href?: unknown }) => (typeof e?.href === "string" ? (describe(e.href) ?? []) : [])) : [];
  } catch {
    return [];
  }
}

const readScans = () => parseScans(scanSnapshot());

/** Snapshot dạng chuỗi (ổn định giữa các lần gọi) cho useSyncExternalStore */
export const scanSnapshot = () => {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
};
export const scanSnapshotServer = () => "[]";
export function subscribeScans(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
