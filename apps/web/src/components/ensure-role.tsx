"use client";

import { useEffect } from "react";
import { apiMode } from "@/lib/api";
import { useApp } from "@/lib/store";
import type { Role } from "@/lib/types";

/**
 * Demo: mở thẳng URL của KTV/Admin → tự chuyển vai trò tương ứng.
 * Chế độ API: là guard theo JWT – chưa đăng nhập hoặc sai vai trò thì về màn đăng nhập.
 */
export function EnsureRole({ role }: { role: Role }) {
  const current = useApp((s) => s.role);
  const session = useApp((s) => s.session);
  const setRole = useApp((s) => s.setRole);
  useEffect(() => {
    if (apiMode) {
      // Pwa khôi phục phiên trong effect của chính nó; chờ một nhịp rồi mới kiểm tra
      const t = setTimeout(() => {
        const s = useApp.getState().session;
        if (!s || s.user.role !== role) window.location.replace("/");
      }, 300);
      return () => clearTimeout(t);
    }
    if (current !== role) setRole(role);
  }, [current, role, setRole, session]);
  return null;
}
