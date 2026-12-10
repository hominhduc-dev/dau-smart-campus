/**
 * Nhận diện thiết bị để gợi ý cách cài PWA và bật thông báo.
 * Chỉ gọi ở client (useSyncExternalStore với snapshot server = null), không gọi khi prerender.
 */
export type Platform = "ios" | "android" | "desktop";

/** Dùng cho useSyncExternalStore khi giá trị không đổi trong phiên (đọc lại mỗi lần render) */
export const subscribeNever = () => () => {};

const permListeners = new Set<() => void>();
export function subscribePerm(fn: () => void) {
  permListeners.add(fn);
  return () => {
    permListeners.delete(fn);
  };
}
export function emitPermChange() {
  permListeners.forEach((fn) => fn());
}

export function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  // iPadOS 13+ tự nhận là Mac: phân biệt bằng màn hình cảm ứng
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}
export const detectPlatformServer = (): Platform | null => null;

/** Đang chạy như ứng dụng đã cài (mở từ màn hình chính) */
export function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

/** Quyền thông báo của trình duyệt; "unsupported" khi không có Notification API (Safari iOS chưa cài lên màn hình chính) */
export type Perm = NotificationPermission | "unsupported";
export const readPerm = (): Perm => ("Notification" in window ? Notification.permission : "unsupported");
export const readPermServer = (): Perm => "default";
