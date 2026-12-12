"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { apiMode } from "@/lib/api";
import { syncWebPush } from "@/lib/push";
import { useApp } from "@/lib/store";

const EMERGENCY_PATH = "/emergency";
/** Trang vẫn mở được khi đang bị khoá: màn khẩn, sơ đồ lối thoát, trang mất mạng */
const ALLOWED_WHILE_LOCKED = [EMERGENCY_PATH, "/map", "/offline"];
/** Chu kỳ kiểm tra đường dẫn khi đang khoá (chỉ chạy trong lúc có cảnh báo chưa báo an toàn) */
const WATCH_MS = 300;

const allowed = (path: string) => ALLOWED_WHILE_LOCKED.some((p) => path === p || path.startsWith(`${p}/`));

/**
 * Khoá ứng dụng ở màn cảnh báo khẩn (D44): có cảnh báo khẩn đang hiệu lực mà người nhận chưa bấm
 * "Tôi đã an toàn" thì chỉ được ở /emergency (và xem sơ đồ lối thoát /map). "Tôi cần hỗ trợ" chưa mở khoá.
 * - Chỉ chế độ API: chế độ giả lập khởi tạo emergencyActive = true để trình diễn, không được khoá.
 * - Người phát (MANAGER) không bị khoá.
 * - Cảnh báo kết thúc (resolve) → emergencyActive = false → mở khoá.
 */
export function useEmergencyLock(): boolean {
  const signedIn = useApp((s) => s.session !== null);
  const role = useApp((s) => s.role);
  const emergencyActive = useApp((s) => s.emergencyActive);
  const emergencyAck = useApp((s) => s.emergencyAck);
  return apiMode && signedIn && role !== "MANAGER" && emergencyActive && emergencyAck !== "safe";
}

/**
 * Cảnh báo khẩn chiếm màn hình (FR-ALERT-08): khi đang khoá, mọi đường đi sang trang khác (bấm link,
 * nút quay lại của trình duyệt, gõ địa chỉ) đều bị đưa về /emergency.
 * Không dùng usePathname (quy tắc repo – component gắn ở providers): đọc window.location định kỳ trong lúc khoá
 * và khi có popstate.
 */
export function EmergencyTakeover() {
  const router = useRouter();
  const locked = useEmergencyLock();
  const signedIn = useApp((s) => s.session !== null);

  useEffect(() => {
    if (!locked) return;
    const check = () => {
      if (!allowed(window.location.pathname)) router.replace(EMERGENCY_PATH);
    };
    check();
    const timer = setInterval(check, WATCH_MS);
    window.addEventListener("popstate", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("popstate", check);
    };
  }, [locked, router]);

  // Đăng nhập xong (hoặc khôi phục phiên): đồng bộ đăng ký Web Push để cảnh báo tới được cả khi app đóng
  useEffect(() => {
    if (apiMode && signedIn) void syncWebPush();
  }, [signedIn]);

  return null;
}
