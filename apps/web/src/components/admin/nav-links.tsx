"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CalendarCheck,
  CalendarDays,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Megaphone,
  PackageSearch,
  ScrollText,
  SlidersHorizontal,
  UserCog,
  Users,
  Wrench,
} from "lucide-react";
import { apiMode, fetchBookings } from "@/lib/api";
import { PushToggleButton } from "@/components/push-toggle";
import { cn } from "@/lib/cn";
import { useApp } from "@/lib/store";
import { NAV, NAV_GROUPS, type AdminSection } from "./shell";

const NAV_ICON: Record<AdminSection, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  operations: BarChart3,
  incidents: AlertTriangle,
  dispatch: Users,
  alerts: Megaphone,
  facilities: Building2,
  maintenance: Wrench,
  bookings: CalendarCheck,
  events: CalendarDays,
  lostFound: PackageSearch,
  attendanceStats: ClipboardCheck,
  sla: SlidersHorizontal,
  users: UserCog,
  audit: ScrollText,
};

/** Số trên menu: sự cố đang mở, sự cố chờ phân công, đặt phòng chờ duyệt – đếm từ dữ liệu thật */
export function useAdminBadges(): Partial<Record<AdminSection, number>> {
  const incidents = useApp((s) => s.incidents);
  const hasSession = useApp((s) => !!s.session);
  const bookingsQuery = useQuery({
    queryKey: ["admin-bookings", "all"],
    queryFn: () => fetchBookings(),
    enabled: apiMode && hasSession,
    staleTime: 30_000,
  });
  const open = incidents.filter((i) => i.status !== "RESOLVED").length;
  const waiting = incidents.filter((i) => i.status === "NEW" || (i.status === "OVERDUE" && !i.assigneeId)).length;
  const pendingBookings = apiMode ? (bookingsQuery.data ?? []).filter((b) => b.status === "PENDING").length : 4;
  // Đồ thất lạc chỉ có số mẫu ở chế độ demo (D07)
  return { incidents: open, dispatch: waiting, bookings: pendingBookings, lostFound: apiMode ? 0 : 2 };
}

/** Các mục menu Web Admin (menu trái ≥ 1024 px và ngăn kéo < 1024 px), phân nhóm rõ ràng */
export function AdminNavLinks({ active, onNavigate }: { active: AdminSection; onNavigate?: () => void }) {
  const badges = useAdminBadges();
  const byKey = new Map(NAV.map((item) => [item.key, item]));

  return (
    <div className="flex flex-col gap-0.5">
      {NAV_GROUPS.map((group) => (
        <div key={group.title} className="mt-3 flex flex-col gap-0.5 first:mt-0">
          <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#9aa6b8]">{group.title}</div>
          {group.keys.map((key) => {
            const n = byKey.get(key);
            if (!n) return null;
            const Icon = NAV_ICON[n.key];
            return (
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
                <Icon className="h-4 w-4 shrink-0 opacity-85" aria-hidden />
                <span className="truncate">{n.label}</span>
                {!!badges[n.key] && (
                  <span className="ml-auto rounded-full bg-accent px-[7px] py-px text-[11px] font-semibold tabular-nums text-white">{badges[n.key]}</span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </div>
  );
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
