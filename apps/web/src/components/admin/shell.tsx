import Link from "next/link";
import { cn } from "@/lib/cn";
import { EnsureRole } from "@/components/ensure-role";
import { AdminNavLinks, AdminUser } from "./nav-links";
import { AdminDesktopHeader, AdminTopBar } from "./top-bar";

export type AdminSection =
  | "dashboard"
  | "operations"
  | "incidents"
  | "dispatch"
  | "facilities"
  | "alerts"
  | "sla"
  | "users"
  | "audit"
  | "maintenance"
  | "bookings"
  | "events"
  | "lostFound"
  | "attendanceStats";

/** Thứ tự và nhãn theo AdminNav.dc.html */
/** Số trên mục menu tính ở nav-links.tsx từ dữ liệu thật */
export const NAV: { key: AdminSection; label: string; href: string }[] = [
  { key: "dashboard", label: "Tổng quan vận hành", href: "/admin" },
  { key: "operations", label: "Hiệu quả vận hành", href: "/admin/operations" },
  { key: "incidents", label: "Quản lý sự cố", href: "/admin/incidents" },
  { key: "dispatch", label: "Điều phối nhân viên", href: "/admin/dispatch" },
  { key: "facilities", label: "Cơ sở vật chất & QR", href: "/admin/facilities" },
  { key: "maintenance", label: "Bảo trì định kỳ", href: "/admin/maintenance" },
  { key: "bookings", label: "Duyệt đặt phòng", href: "/admin/bookings" },
  { key: "events", label: "Sự kiện", href: "/admin/events" },
  { key: "lostFound", label: "Đồ thất lạc", href: "/admin/lost-found" },
  { key: "attendanceStats", label: "Thống kê điểm danh", href: "/admin/attendance" },
  { key: "alerts", label: "Thông báo & khẩn cấp", href: "/admin/alerts" },
  { key: "sla", label: "Hạn xử lý & danh mục", href: "/admin/sla" },
  { key: "users", label: "Tài khoản & phân quyền", href: "/admin/users" },
  { key: "audit", label: "Nhật ký hệ thống", href: "/admin/audit" },
];

export const NAV_GROUPS: { title: string; keys: AdminSection[] }[] = [
  { title: "Vận hành", keys: ["dashboard", "operations", "incidents", "dispatch", "alerts"] },
  { title: "Cơ sở vật chất", keys: ["facilities", "maintenance", "bookings"] },
  { title: "Hoạt động trường", keys: ["events", "lostFound", "attendanceStats"] },
  { title: "Hệ thống", keys: ["sla", "users", "audit"] },
];

/**
 * Khung Web Admin.
 * ≥ 1024 px: menu trái cố định, nội dung phải (đúng thiết kế desktop).
 * < 1024 px: thanh trên cùng + nút mở menu dạng ngăn kéo, nội dung chiếm toàn bộ chiều ngang.
 */
export function AdminShell({
  active,
  title,
  subtitle,
  actions,
  children,
}: {
  active: AdminSection;
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-canvas lg:flex">
      <EnsureRole role="MANAGER" />
      <AdminTopBar active={active} />
      <nav aria-label="Quản trị" className="sticky top-0 hidden h-dvh w-[260px] shrink-0 flex-col gap-1 overflow-y-auto bg-ink px-4 py-6 lg:flex">
        <Link href="/admin" className="flex items-center gap-2.5 px-2 pb-6">
          <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/dau-logo.png" alt="Logo Trường Đại học Kiến trúc Đà Nẵng" width={32} height={32} className="h-8 w-8 object-contain" />
          </span>
          <span className="text-[15px] font-bold leading-tight text-white">
            Smart Campus
            <span className="block text-[11.5px] font-normal text-[#9aa6b8]">Web Admin</span>
          </span>
        </Link>
        <AdminNavLinks active={active} />
        <div className="min-h-4 flex-1" />
        <AdminUser />
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminDesktopHeader active={active} />
        <main className="flex min-w-0 max-w-[1240px] flex-1 flex-col gap-4 px-4 pb-24 pt-5 sm:gap-[18px] sm:px-5 md:px-8 md:py-7 lg:pb-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-[22px] font-bold tracking-tight md:text-[26px]">{title}</h1>
              {subtitle && <p className="mt-1 text-[13px] text-muted">{subtitle}</p>}
            </div>
            {actions && <div className="flex w-full flex-wrap gap-2 sm:w-auto">{actions}</div>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}

export function Panel({ title, action, className, children }: { title?: string; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("min-w-0 rounded-card border border-line bg-white p-4 sm:p-5", className)}>
      {(title || action) && (
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-[15px] font-bold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Kpi({ label, value, hint, hintClass }: { label: string; value: string; hint?: string; hintClass?: string }) {
  return (
    <div className="rounded-card border border-line bg-white p-4 sm:p-5">
      <div className="text-[12.5px] text-muted sm:text-[13px]">{label}</div>
      <div className="mt-1.5 text-[26px] font-bold leading-none sm:text-[32px]">{value}</div>
      {hint && <div className={cn("mt-2 text-xs text-muted", hintClass)}>{hint}</div>}
    </div>
  );
}
