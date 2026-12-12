"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { apiMode, homeOf } from "@/lib/api";
import { useApp } from "@/lib/store";

/**
 * Trang đăng nhập / đăng ký: đã có phiên thì không hiện form, chuyển về trang của vai trò (FR-AUTH-04).
 * Bắt cả hai trường hợp: mở lại `/` khi đã đăng nhập (phiên khôi phục từ localStorage ở `Pwa` sau khi trang gắn)
 * và quay về `/` bằng link trong app. Đăng nhập xong `signIn` cũng trả về `homeOf(role)` nên không xung đột.
 * Chế độ giả lập không có phiên – form luôn hiện để chọn vai trò trình diễn.
 */
export function useSignedInRedirect(): boolean {
  const router = useRouter();
  const signedIn = useApp((s) => s.session !== null);
  const role = useApp((s) => s.role);
  const redirect = apiMode && signedIn;
  useEffect(() => {
    if (redirect) router.replace(homeOf(role));
  }, [redirect, role, router]);
  return redirect;
}
