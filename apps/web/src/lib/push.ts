import { api, apiMode } from "./api";
import { emitPermChange } from "./platform";

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

export async function subscribeWebPush(): Promise<{ ok: boolean; reason?: string }> {
  if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return { ok: false, reason: "Trình duyệt không hỗ trợ Web Push." };
  }
  const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  emitPermChange();
  if (perm !== "granted") {
    return { ok: false, reason: "Bạn chưa cấp quyền thông báo cho trình duyệt." };
  }
  if (!apiMode) return { ok: true };

  try {
    const { publicKey } = await api<{ publicKey: string | null }>("/push/vapid-public-key");
    if (!publicKey) return { ok: false, reason: "Máy chủ chưa cấu hình VAPID key." };

    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    const existing = await reg.pushManager.getSubscription();
    const sub =
      existing ??
      (await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      }));

    const json = sub.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      return { ok: false, reason: "Không lấy được khoá đăng ký Push từ trình duyệt." };
    }
    await api("/push/subscribe", {
      method: "POST",
      body: { endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } },
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error && err.message ? err.message : "Không đăng ký được thông báo đẩy trên trình duyệt này.",
    };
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

export function sendTestPush() {
  return api<{ sent: number; removed: number }>("/push/test", { method: "POST" });
}
