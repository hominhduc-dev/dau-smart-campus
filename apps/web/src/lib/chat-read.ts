/**
 * Đã đọc / chưa đọc của luồng trao đổi theo sự cố (FR-CHAT-04).
 * Lưu trên máy theo tài khoản: số tin của sự cố lúc mở luồng lần cuối. Chưa đọc = tin người khác gửi sau mốc đó.
 * Không cần server: đây là trạng thái của từng thiết bị.
 */
import type { Incident } from "./types";

const EVENT = "dau:chat-read";
const keyOf = (userId: string) => `dau.chatRead.${userId}`;

export function subscribeChatRead(f: () => void) {
  window.addEventListener("storage", f);
  window.addEventListener(EVENT, f);
  return () => {
    window.removeEventListener("storage", f);
    window.removeEventListener(EVENT, f);
  };
}

/** Snapshot dạng chuỗi (ổn định giữa các lần gọi) cho useSyncExternalStore */
export const chatReadSnapshot = (userId: string) => () => localStorage.getItem(keyOf(userId)) ?? "{}";
export const chatReadServer = () => "{}";

export function parseChatRead(raw: string): Record<string, number> {
  try {
    return JSON.parse(raw) as Record<string, number>;
  } catch {
    return {};
  }
}

export function markChatRead(userId: string, incidentId: string, count: number) {
  const map = parseChatRead(localStorage.getItem(keyOf(userId)) ?? "{}");
  if (map[incidentId] === count) return;
  localStorage.setItem(keyOf(userId), JSON.stringify({ ...map, [incidentId]: count }));
  window.dispatchEvent(new Event(EVENT));
}

/** Số tin người khác gửi (không tính tin hệ thống) sau lần mở cuối */
export function unreadOf(i: Incident, me: string, read: Record<string, number>) {
  return i.messages.slice(read[i.id] ?? 0).filter((m) => m.kind === "user" && m.authorId !== me).length;
}
