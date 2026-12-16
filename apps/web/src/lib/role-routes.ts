import type { Role } from "./types";

/** Trang PWA dùng chung mà Quản lý được phép xem (xem trước màn khẩn, sơ đồ, cài app, cá nhân, quét QR phòng/thiết bị & tạo báo cáo) */
const MANAGER_SHARED = ["/emergency", "/map", "/install", "/offline", "/profile", "/scan", "/rooms", "/report", "/r", "/e"];

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

/**
 * Đường dẫn tương ứng trong khu Quản trị cho một đường dẫn của PWA SV/GV/KTV.
 * Thông báo, cảnh báo khẩn → /admin/alerts; sự cố → /admin/incidents; đường dẫn /admin giữ nguyên.
 */
export function adminPathFor(path: string): string {
  if (under(path, "/admin")) return path;
  if (under(path, "/notifications") || under(path, "/emergency")) return "/admin/alerts";
  if (under(path, "/incidents") || under(path, "/tech")) return "/admin/incidents";
  if (under(path, "/booking")) return "/admin/bookings";
  if (under(path, "/events")) return "/admin/events";
  if (under(path, "/lost-found")) return "/admin/lost-found";
  if (under(path, "/attendance")) return "/admin/attendance";
  return "/admin";
}

/**
 * Trang hiện tại có thuộc vai trò này không; trả đường dẫn cần chuyển tới, hoặc null nếu được ở lại.
 * - Quản lý: trang PWA (trừ MANAGER_SHARED) → trang Quản trị tương ứng.
 * - Kỹ thuật viên: Trang chủ SV/GV → /tech.
 */
export function roleRedirect(role: Role, path: string): string | null {
  if (role === "MANAGER") {
    if (under(path, "/admin") || MANAGER_SHARED.some((p) => under(path, p))) return null;
    return adminPathFor(path);
  }
  if (role === "TECHNICIAN" && under(path, "/home")) return "/tech";
  return null;
}
