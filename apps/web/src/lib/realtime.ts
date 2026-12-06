/**
 * Kết nối Socket.IO tới apps/api (chế độ API).
 * - Bắt tay bằng JWT (`auth: { token }`).
 * - Mỗi sự kiện có id tăng dần (id của outbox). Client lưu id cuối đã nhận;
 *   khi kết nối lại gửi `sync { afterId }` để lấy các sự kiện bị lỡ lúc mất mạng.
 */
import { io, type Socket } from "socket.io-client";
import { API_URL, type RealtimeEvent } from "./api";

export type RealtimeStatus = "connected" | "reconnecting" | "offline";

interface Handlers {
  /** silent = lần đồng bộ đầu tiên của thiết bị: chỉ ghi nhận mốc, không bật thông báo */
  onEvents: (events: RealtimeEvent[], silent: boolean) => void;
  onStatus: (s: RealtimeStatus) => void;
  onAuthError: () => void;
}

let socket: Socket | undefined;

const keyOf = (userId: string) => `dau.lastEventId.${userId}`;

function readLast(userId: string): number | null {
  try {
    const v = localStorage.getItem(keyOf(userId));
    return v === null ? null : Number(v);
  } catch {
    return null;
  }
}

function writeLast(userId: string, id: number) {
  try {
    if ((readLast(userId) ?? 0) < id) localStorage.setItem(keyOf(userId), String(id));
  } catch {
    // bỏ qua – lần sau đồng bộ lại từ mốc cũ, server và client đều idempotent
  }
}

export function connectRealtime(token: string, userId: string, h: Handlers) {
  disconnectRealtime();
  const s = io(API_URL, { auth: { token }, transports: ["websocket", "polling"] });
  socket = s;

  const accept = (events: RealtimeEvent[], silent: boolean) => {
    if (!events.length) return;
    writeLast(userId, Math.max(...events.map((e) => e.id)));
    h.onEvents(events, silent);
  };

  // Server phát "ready" sau khi xác thực xong – lúc này mới vào phòng user:/role:, đồng bộ bù
  s.on("ready", async () => {
    h.onStatus("connected");
    const last = readLast(userId);
    try {
      const missed = (await s.timeout(10_000).emitWithAck("sync", { afterId: last ?? 0 })) as RealtimeEvent[];
      accept(missed, last === null);
      if (last === null && !missed.length) writeLast(userId, 0);
    } catch {
      // Hết thời gian chờ – vẫn nhận sự kiện mới, lần kết nối sau sẽ bù tiếp
    }
  });
  s.on("event", (e: RealtimeEvent) => accept([e], false));
  s.on("auth_error", () => h.onAuthError());
  // Server chủ động ngắt (tài khoản bị khoá, FR-AUTH-06) → socket không tự nối lại, đăng xuất ngay
  s.on("disconnect", (reason) => (reason === "io server disconnect" ? h.onAuthError() : h.onStatus(navigator.onLine ? "reconnecting" : "offline")));
  s.on("connect_error", () => h.onStatus(navigator.onLine ? "reconnecting" : "offline"));
}

export function disconnectRealtime() {
  socket?.removeAllListeners();
  socket?.disconnect();
  socket = undefined;
}
