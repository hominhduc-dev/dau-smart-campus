"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { apiMode } from "@/lib/api";
import { syncWebPush } from "@/lib/push";
import { useApp } from "@/lib/store";

/** Danh sách id cảnh báo khẩn đã tự mở trong phiên trình duyệt này */
const SHOWN_KEY = "dau-emergency-shown";
const EMERGENCY_PATH = "/emergency";

function readShown(): string[] {
  try {
    const raw = sessionStorage.getItem(SHOWN_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function markShown(id: string) {
  try {
    sessionStorage.setItem(SHOWN_KEY, JSON.stringify([...readShown(), id]));
  } catch {
    // Trình duyệt chặn sessionStorage (chế độ riêng tư): vẫn mở màn khẩn, chỉ mất khả năng nhớ
  }
}

/**
 * Cảnh báo khẩn chiếm màn hình (FR-ALERT): khi Phòng Quản trị phát cảnh báo EMERGENCY,
 * máy người dùng tự chuyển sang /emergency thay vì chỉ đổi cờ trong store.
 * - Chỉ chế độ API: chế độ giả lập khởi tạo emergencyActive = true để trình diễn, không được tự chuyển trang.
 * - Người phát (MANAGER) không bị chiếm màn.
 * - Mỗi id cảnh báo chỉ tự mở một lần trong phiên (sessionStorage): người dùng thu nhỏ về /notifications
 *   thì không bị kéo lại; cảnh báo mới (id khác) thì mở lại. Mở app khi đang có cảnh báo chưa phản hồi cũng tự mở.
 * - Không dùng usePathname (quy tắc repo): đọc window.location trong useEffect.
 */
export function EmergencyTakeover() {
  const router = useRouter();
  const session = useApp((s) => s.session);
  const role = useApp((s) => s.role);
  const emergencyActive = useApp((s) => s.emergencyActive);
  const emergencyAck = useApp((s) => s.emergencyAck);
  const emergencyId = useApp((s) => s.emergency.id);

  const signedIn = session !== null;
  const enabled = apiMode && signedIn && role !== "MANAGER";

  useEffect(() => {
    if (!enabled || !emergencyActive || emergencyAck !== "none") return;
    if (readShown().includes(emergencyId)) return;
    markShown(emergencyId);
    // Đã ở màn khẩn (ví dụ bấm thông báo đẩy): chỉ ghi nhớ, để thu nhỏ rồi tải lại không bị kéo về
    if (window.location.pathname !== EMERGENCY_PATH) router.push(EMERGENCY_PATH);
  }, [enabled, emergencyActive, emergencyAck, emergencyId, router]);

  // Đăng nhập xong (hoặc khôi phục phiên): đồng bộ đăng ký Web Push để cảnh báo tới được cả khi app đóng
  useEffect(() => {
    if (apiMode && signedIn) void syncWebPush();
  }, [signedIn]);

  return null;
}
