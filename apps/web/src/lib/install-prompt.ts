/**
 * Cài PWA lên màn hình chính: giữ sự kiện `beforeinstallprompt` để nút "Cài ứng dụng" gọi lại sau.
 * Sự kiện thường đến ngay khi tải trang, trước khi màn Hồ sơ mở, nên `Pwa` bắt nó từ đầu.
 * Safari iOS không có sự kiện này → giao diện hướng dẫn dùng "Thêm vào MH chính" của trình duyệt.
 */
import { isStandalone } from "./platform";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

export type InstallState = "installed" | "ready" | "manual";

let deferred: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

/** Gọi một lần trong `Pwa`; trả hàm gỡ */
export function captureInstallPrompt() {
  installed = isStandalone();
  const onPrompt = (e: Event) => {
    e.preventDefault(); // tự hiện qua nút trong Hồ sơ thay cho thanh gợi ý mặc định
    deferred = e as InstallEvent;
    notify();
  };
  const onInstalled = () => {
    deferred = null;
    installed = true;
    notify();
  };
  window.addEventListener("beforeinstallprompt", onPrompt);
  window.addEventListener("appinstalled", onInstalled);
  notify();
  return () => {
    window.removeEventListener("beforeinstallprompt", onPrompt);
    window.removeEventListener("appinstalled", onInstalled);
  };
}

export function subscribeInstall(f: () => void) {
  listeners.add(f);
  return () => listeners.delete(f);
}

export const installState = (): InstallState => (installed ? "installed" : deferred ? "ready" : "manual");
/** Server render: chưa biết → coi như hướng dẫn thủ công */
export const installStateServer = (): InstallState => "manual";

/** Mở hộp thoại cài của trình duyệt; true nếu người dùng đồng ý */
export async function promptInstall() {
  const e = deferred;
  if (!e) return false;
  deferred = null;
  await e.prompt();
  const { outcome } = await e.userChoice;
  notify();
  return outcome === "accepted";
}
