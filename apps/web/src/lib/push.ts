import { api, apiMode } from "./api";
import { emitPermChange } from "./platform";

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

function hasPushSupport(): boolean {
  return typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
}

/**
 * So khoá máy chủ mà đăng ký hiện có đang gắn với khoá VAPID hiện tại của API (so từng byte).
 * `undefined` nghĩa là trình duyệt không cung cấp `options` – không kiểm tra được thì giữ đăng ký để tránh đăng ký lại mỗi lần mở app.
 */
function sameServerKey(current: ArrayBuffer | null | undefined, expected: Uint8Array): boolean {
  if (current === undefined) return true;
  if (!current) return false;
  const got = new Uint8Array(current);
  if (got.length !== expected.length) return false;
  for (let i = 0; i < got.length; i += 1) {
    if (got[i] !== expected[i]) return false;
  }
  return true;
}

/**
 * Đăng ký Web Push với khoá VAPID hiện tại của API rồi gửi đăng ký lên máy chủ.
 * Đăng ký cũ gắn với khoá khác (API đổi khoá) được huỷ và tạo lại, nếu không dịch vụ push sẽ từ chối mọi thông báo.
 * Gọi khi đã có quyền thông báo và đang ở chế độ API thật. Ném lỗi nếu thất bại.
 */
async function registerPushSubscription(): Promise<{ ok: boolean; reason?: string }> {
  const { publicKey } = await api<{ publicKey: string | null }>("/push/vapid-public-key");
  if (!publicKey) return { ok: false, reason: "Máy chủ chưa cấu hình VAPID key." };
  const serverKey = urlBase64ToUint8Array(publicKey);

  // Bản dev đăng ký `/sw.js?dev=1` để SW không cache-first mã của `next dev` (D45); bản build cùng URL với pwa.tsx
  const swUrl = process.env.NODE_ENV === "production" ? "/sw.js" : "/sw.js?dev=1";
  const reg = await navigator.serviceWorker.register(swUrl, { scope: "/", updateViaCache: "none" });
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (sub && !sameServerKey(sub.options?.applicationServerKey, serverKey)) {
    const staleEndpoint = sub.endpoint;
    await sub.unsubscribe();
    if (staleEndpoint) {
      await api("/push/unsubscribe", { method: "POST", body: { endpoint: staleEndpoint } }).catch(() => {});
    }
    sub = null;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: serverKey });

  const json = sub.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    return { ok: false, reason: "Không lấy được khoá đăng ký Push từ trình duyệt." };
  }
  await api("/push/subscribe", {
    method: "POST",
    body: { endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } },
  });
  return { ok: true };
}

export async function subscribeWebPush(): Promise<{ ok: boolean; reason?: string }> {
  if (!hasPushSupport()) {
    return { ok: false, reason: "Trình duyệt không hỗ trợ Web Push." };
  }
  const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  emitPermChange();
  if (perm !== "granted") {
    return { ok: false, reason: "Bạn chưa cấp quyền thông báo cho trình duyệt." };
  }
  if (!apiMode) return { ok: true };

  try {
    return await registerPushSubscription();
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error && err.message ? err.message : "Không đăng ký được thông báo đẩy trên trình duyệt này.",
    };
  }
}

/**
 * Đồng bộ đăng ký Web Push khi mở app (đã đăng nhập): làm mới đăng ký nếu khoá VAPID của máy chủ đã đổi
 * và gửi lại đăng ký lên API. Chỉ chạy khi người dùng đã cấp quyền – không bao giờ hỏi quyền. Không ném lỗi.
 */
export async function syncWebPush(): Promise<void> {
  if (!apiMode || !hasPushSupport() || Notification.permission !== "granted") return;
  try {
    await registerPushSubscription();
  } catch {
    // Bỏ qua: lần mở app sau hoặc khi người dùng bật lại thông báo sẽ thử lại.
  }
}

export async function unsubscribeWebPush(): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  const endpoint = sub.endpoint;
  await sub.unsubscribe();
  if (apiMode && endpoint) {
    await api("/push/unsubscribe", { method: "POST", body: { endpoint } }).catch(() => {});
  }
}

/** POST /push/test → gửi thông báo thử tới mọi thiết bị của chính mình; trả số đã gửi và số đăng ký hỏng đã xoá */
export function sendTestPush() {
  return api<{ sent: number; removed: number }>("/push/test", { method: "POST" });
}
