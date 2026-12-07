"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { apiMode } from "@/lib/api";
import { PushToggleButton } from "@/components/push-toggle";
import { cn } from "@/lib/cn";
import { useApp } from "@/lib/store";
import { NAV, type AdminSection } from "./shell";

/** Số trên menu: sự cố đang mở, sự cố chờ phân công (mới hoặc quá hạn chưa có người nhận) – đếm từ dữ liệu đang tải */
function useBadges(): Partial<Record<AdminSection, number>> {
  const incidents = useApp((s) => s.incidents);
  const open = incidents.filter((i) => i.status !== "RESOLVED").length;
  const waiting = incidents.filter((i) => i.status === "NEW" || (i.status === "OVERDUE" && !i.assigneeId)).length;
  // Duyệt đặt phòng & đồ thất lạc là màn trình diễn (D07): chỉ có số mẫu ở chế độ demo
  return { incidents: open, dispatch: waiting, bookings: apiMode ? 0 : 4, lostFound: apiMode ? 0 : 2 };
}

/** Các mục menu Web Admin (menu trái ≥ 1024 px và ngăn kéo < 1024 px) */
export function AdminNavLinks({ active, onNavigate }: { active: AdminSection; onNavigate?: () => void }) {
  const badges = useBadges();
  return NAV.map((n) => (
    <Link
      key={n.key}
      href={n.href}
      aria-current={n.key === active ? "page" : undefined}
      onClick={onNavigate}
      className={cn(
        "flex min-h-11 shrink-0 items-center gap-2.5 rounded-[10px] px-3 text-sm",
        n.key === active ? "bg-white/[.12] font-semibold text-white" : "text-[#c9d1de] hover:bg-white/[.06]",
      )}
    >
      {n.label}
      {!!badges[n.key] && <span className="ml-auto rounded-full bg-accent px-[7px] py-px text-[11px] text-white">{badges[n.key]}</span>}
    </Link>
  ));
}

/** Tài khoản đang đăng nhập ở chân menu (chế độ API lấy từ phiên) */
export function AdminUser() {
  const router = useRouter();
  const name = useApp((s) => s.session?.user.name) ?? "Phòng Quản trị";
  const signOut = useApp((s) => s.signOut);
  const initials = name === "Phòng Quản trị" ? "QL" : name.split(" ").slice(-2).map((w) => w[0]).join("").toUpperCase();
  return (
    <div className="flex items-center gap-2.5 border-t border-white/10 px-2 pt-4">
      <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[#334155] text-xs font-semibold text-white">{initials}</span>
      <span className="min-w-0 flex-1 truncate text-[13px] text-white">
        {name}
        <span className="block text-[11.5px] text-[#9aa6b8]">Quản lý</span>
      </span>
      <PushToggleButton className="text-[#c9d1de] hover:bg-white/[.1] hover:text-white" />
      <button
        type="button"
        aria-label="Đăng xuất"
        onClick={() => {
          signOut();
          router.push("/");
        }}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-[#c9d1de] hover:bg-white/[.1] hover:text-white"
      >
        <LogOut className="h-[18px] w-[18px]" aria-hidden />
      </button>
    </div>
  );
}
