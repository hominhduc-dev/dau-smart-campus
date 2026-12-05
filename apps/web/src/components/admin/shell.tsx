import Link from "next/link";
import { cn } from "@/lib/cn";
import { EnsureRole } from "@/components/ensure-role";
import { AdminTopBar } from "./top-bar";

export type AdminSection =
  | "dashboard"
  | "incidents"
  | "dispatch"
  | "facilities"
  | "alerts"
  | "sla"
  | "users"
  | "audit"
  | "maintenance"
  | "bookings"
  | "events";

/** Thứ tự và nhãn theo AdminNav.dc.html */
export const NAV: { key: AdminSection; label: string; href: string; badge?: string }[] = [
  { key: "dashboard", label: "Tổng quan vận hành", href: "/admin" },
  { key: "incidents", label: "Quản lý sự cố", href: "/admin/incidents", badge: "7" },
  { key: "dispatch", label: "Điều phối nhân viên", href: "/admin/dispatch", badge: "3" },
  { key: "facilities", label: "Cơ sở vật chất & QR", href: "/admin/facilities" },
  { key: "maintenance", label: "Bảo trì định kỳ", href: "/admin/maintenance" },
  { key: "bookings", label: "Duyệt đặt phòng", href: "/admin/bookings", badge: "4" },
  { key: "events", label: "Sự kiện", href: "/admin/events" },
  { key: "alerts", label: "Thông báo & khẩn cấp", href: "/admin/alerts" },
  { key: "sla", label: "Cấu hình SLA & danh mục", href: "/admin/sla" },
  { key: "users", label: "Tài khoản & phân quyền", href: "/admin/users" },
  { key: "audit", label: "Nhật ký hệ thống", href: "/admin/audit" },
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
        {NAV.map((n) => navLink(n, active))}
        <div className="min-h-4 flex-1" />
        <div className="flex items-center gap-2.5 border-t border-white/10 px-2 pt-4">
          <span className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#334155] text-xs font-semibold text-white">QL</span>
          <span className="text-[13px] text-white">
            Phòng Quản trị
            <span className="block text-[11.5px] text-[#9aa6b8]">Quản lý</span>
          </span>
        </div>
      </nav>
      <main className="flex min-w-0 max-w-[1240px] flex-1 flex-col gap-[18px] px-4 py-5 sm:px-5 md:px-8 md:py-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[22px] font-bold tracking-tight md:text-[26px]">{title}</h1>
            {subtitle && <p className="mt-1 text-[13px] text-muted">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
        {children}
      </main>
    </div>
  );
}

export function Panel({ title, action, className, children }: { title?: string; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("min-w-0 rounded-card border border-line bg-white p-5", className)}>
      {(title || action) && (
        <div className="mb-3.5 flex items-center justify-between gap-2">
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
    <div className="rounded-card border border-line bg-white p-5">
      <div className="text-[13px] text-muted">{label}</div>
      <div className="mt-1.5 text-[32px] font-bold leading-none">{value}</div>
      {hint && <div className={cn("mt-2 text-xs text-muted", hintClass)}>{hint}</div>}
    </div>
  );
}

export function navLink(n: (typeof NAV)[number], active: AdminSection, onClick?: () => void) {
  return (
          <Link
            key={n.key}
            href={n.href}
            aria-current={n.key === active ? "page" : undefined}
            onClick={onClick}
            className={cn(
              "flex min-h-[42px] shrink-0 items-center gap-2.5 rounded-[10px] px-3 text-sm",
              n.key === active ? "bg-white/[.12] font-semibold text-white" : "text-[#c9d1de] hover:bg-white/[.06]",
            )}
          >
            {n.label}
            {n.badge && <span className="ml-auto rounded-full bg-accent px-[7px] py-px text-[11px] text-white">{n.badge}</span>}
          </Link>
  );
}
