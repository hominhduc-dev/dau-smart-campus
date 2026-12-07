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

/* ---------- Ẩn/xoá cuộc trò chuyện khỏi danh sách trên thiết bị ---------- */
const HIDDEN_EVENT = "dau:chat-hidden";
const hiddenKeyOf = (userId: string) => `dau.chatHidden.${userId}`;

export function subscribeChatHidden(f: () => void) {
  window.addEventListener("storage", f);
  window.addEventListener(HIDDEN_EVENT, f);
  return () => {
    window.removeEventListener("storage", f);
    window.removeEventListener(HIDDEN_EVENT, f);
  };
}

export const chatHiddenSnapshot = (userId: string) => () => localStorage.getItem(hiddenKeyOf(userId)) ?? "[]";
export const chatHiddenServer = () => "[]";

export function parseChatHidden(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function hideChat(userId: string, chatKey: string) {
  const cur = parseChatHidden(localStorage.getItem(hiddenKeyOf(userId)) ?? "[]");
  if (cur.includes(chatKey)) return;
  localStorage.setItem(hiddenKeyOf(userId), JSON.stringify([...cur, chatKey]));
  window.dispatchEvent(new Event(HIDDEN_EVENT));
}

export function unhideChat(userId: string, chatKey: string) {
  const cur = parseChatHidden(localStorage.getItem(hiddenKeyOf(userId)) ?? "[]");
  if (!cur.includes(chatKey)) return;
  localStorage.setItem(
    hiddenKeyOf(userId),
    JSON.stringify(cur.filter((k) => k !== chatKey)),
  );
  window.dispatchEvent(new Event(HIDDEN_EVENT));
}
