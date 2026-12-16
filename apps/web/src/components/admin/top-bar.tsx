"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, Bell, CalendarCheck, ChevronRight, Clock, LayoutDashboard, Megaphone, Menu, QrCode, Trash2, Users, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { adminPathFor } from "@/lib/role-routes";
import { useApp } from "@/lib/store";
import { AdminNavLinks, AdminUser, useAdminBadges } from "./nav-links";
import { NAV, type AdminSection } from "./shell";

const QUICK_TABS: { key: AdminSection; label: string; href: string; Icon: typeof LayoutDashboard }[] = [
  { key: "dashboard", label: "Tổng quan", href: "/admin", Icon: LayoutDashboard },
  { key: "incidents", label: "Sự cố", href: "/admin/incidents", Icon: AlertTriangle },
  { key: "dispatch", label: "Điều phối", href: "/admin/dispatch", Icon: Users },
  { key: "bookings", label: "Đặt phòng", href: "/admin/bookings", Icon: CalendarCheck },
];

/** Nút chuông thông báo & yêu cầu kèm bảng danh sách đầy đủ cho thanh header Admin */
function AdminBell({ variant = "dark" }: { variant?: "dark" | "light" }) {
  const [bellOpen, setBellOpen] = useState(false);
  const [notifTab, setNotifTab] = useState<"unread" | "all">("unread");
  const incidents = useApp((s) => s.incidents);
  const notifications = useApp((s) => s.notifications);
  const emergencyActive = useApp((s) => s.emergencyActive);
  const emergency = useApp((s) => s.emergency);
  const markAllRead = useApp((s) => s.markAllRead);
  const markNotificationRead = useApp((s) => s.markNotificationRead);
  const deleteNotification = useApp((s) => s.deleteNotification);
  const clearNotifications = useApp((s) => s.clearNotifications);

  const pendingDispatch = incidents.filter((i) => i.status === "NEW" || (i.status === "OVERDUE" && !i.assigneeId));
  const overdueAssigned = incidents.filter((i) => i.status === "OVERDUE" && !!i.assigneeId);
  const unreadNotifs = notifications.filter((n) => n.unread);
  const shownNotifs = notifTab === "unread" ? unreadNotifs : notifications;
  const totalAlerts = pendingDispatch.length + overdueAssigned.length + unreadNotifs.length + (emergencyActive ? 1 : 0);

  useEffect(() => {
    if (!bellOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setBellOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [bellOpen]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setBellOpen((v) => !v)}
        aria-label={totalAlerts > 0 ? `Thông báo và yêu cầu (${totalAlerts})` : "Thông báo và yêu cầu"}
        aria-expanded={bellOpen}
        aria-controls="admin-bell-popover"
        className={cn(
          "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px]",
          variant === "dark"
            ? "text-white hover:bg-white/10"
            : "border border-line bg-white text-ink hover:bg-canvas",
        )}
      >
        <Bell className="h-5 w-5" strokeWidth={1.8} aria-hidden />
        {totalAlerts > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10.5px] font-bold leading-none text-white tabular-nums">
            {totalAlerts > 99 ? "99+" : totalAlerts}
          </span>
        )}
      </button>

      {bellOpen && (
        <>
          <button
            type="button"
            aria-label="Đóng thông báo"
            onClick={() => setBellOpen(false)}
            className="fixed inset-0 z-40 bg-black/25"
          />
          <section
            id="admin-bell-popover"
            aria-label="Yêu cầu và thông báo cần xử lý"
            className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-card border border-line bg-white text-ink shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-[52px] sm:w-[360px]"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <div>
                <h2 className="text-[14px] font-bold">Yêu cầu & thông báo</h2>
                <p className="text-[11.5px] text-muted">
                  {totalAlerts > 0 ? `${totalAlerts} mục cần chú ý` : "Hiện không có yêu cầu mới"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBellOpen(false)}
                aria-label="Đóng bảng thông báo"
                className="-mr-1.5 flex h-11 w-11 items-center justify-center rounded-[10px] text-muted hover:bg-canvas hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>

            <div className="max-h-[70dvh] divide-y divide-line overflow-y-auto sm:max-h-[60dvh]">
              {emergencyActive && (
                <Link
                  href="/admin/alerts"
                  onClick={() => setBellOpen(false)}
                  className="flex items-start gap-3 bg-danger-soft/60 px-4 py-3 hover:bg-danger-soft"
                >
                  <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-semibold text-danger">Cảnh báo khẩn đang bật</div>
                    <div className="truncate text-[12px] text-ink">{emergency.title}</div>
                  </div>
                  <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                </Link>
              )}

              {pendingDispatch.length > 0 && (
                <div className="bg-canvas px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Chờ điều phối ({pendingDispatch.length})
                </div>
              )}
              {pendingDispatch.map((inc) => (
                <Link
                  key={inc.id}
                  href="/admin/dispatch"
                  onClick={() => setBellOpen(false)}
                  className="flex items-start gap-3 px-4 py-3 hover:bg-canvas"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[12.5px] font-semibold">
                      <span className="tabular-nums text-brand">#{inc.id}</span>
                      <span className="truncate">{inc.title}</span>
                    </div>
                    <div className="text-[11.5px] text-muted">
                      Chờ điều phối · {inc.roomCode}
                    </div>
                  </div>
                  <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                </Link>
              ))}

              {overdueAssigned.length > 0 && (
                <div className="bg-canvas px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Quá hạn SLA ({overdueAssigned.length})
                </div>
              )}
              {overdueAssigned.map((inc) => (
                <Link
                  key={inc.id}
                  href="/admin/incidents"
                  onClick={() => setBellOpen(false)}
                  className="flex items-start gap-3 px-4 py-3 hover:bg-canvas"
                >
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[12.5px] font-semibold">
                      <span className="tabular-nums text-danger">#{inc.id}</span>
                      <span className="truncate">{inc.title}</span>
                    </div>
                    <div className="text-[11.5px] text-muted">
                      Quá hạn SLA · {inc.roomCode}
                    </div>
                  </div>
                  <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                </Link>
              ))}

              {notifications.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-canvas px-4 py-1 text-[11px] font-semibold text-muted">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setNotifTab("unread")}
                      className={cn(
                        "hit-44 relative min-h-9 rounded-md px-2.5 py-1",
                        notifTab === "unread" ? "bg-white text-ink shadow-xs" : "text-muted hover:text-ink",
                      )}
                    >
                      Chưa đọc ({unreadNotifs.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotifTab("all")}
                      className={cn(
                        "hit-44 relative min-h-9 rounded-md px-2.5 py-1",
                        notifTab === "all" ? "bg-white text-ink shadow-xs" : "text-muted hover:text-ink",
                      )}
                    >
                      Tất cả ({notifications.length})
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    {unreadNotifs.length > 0 && (
                      <button type="button" onClick={markAllRead} className="hit-44 relative min-h-9 px-1 text-brand hover:underline">
                        Đọc tất cả
                      </button>
                    )}
                    <button type="button" onClick={clearNotifications} className="hit-44 relative min-h-9 px-1 text-danger hover:underline">
                      Xoá tất cả
                    </button>
                  </div>
                </div>
              )}
              {shownNotifs.map((n) => (
                <div key={n.id} className="flex items-center gap-1 pr-2 hover:bg-canvas">
                  <Link
                    // Đường dẫn thông báo trỏ vào PWA SV (/notifications, /incidents/...) → mở trang Quản trị tương ứng
                    href={adminPathFor(n.href)}
                    onClick={() => {
                      markNotificationRead(n.id);
                      setBellOpen(false);
                    }}
                    className="flex min-w-0 flex-1 items-start gap-3 py-3 pl-4 pr-1"
                  >
                    <Bell className={cn("mt-0.5 h-4 w-4 shrink-0", n.unread ? "text-brand" : "text-muted")} aria-hidden />
                    <div className="min-w-0 flex-1">
                      <div className={cn("line-clamp-2 text-[12.5px]", n.unread ? "font-semibold text-ink" : "font-medium text-muted")}>{n.title}</div>
                      <div className="text-[11.5px] text-muted">{n.scope} · {n.day} {n.time}</div>
                    </div>
                    {n.unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" aria-label="Chưa đọc" />}
                  </Link>
                  <button
                    type="button"
                    aria-label={`Xoá thông báo: ${n.title}`}
                    onClick={() => deleteNotification(n.id)}
                    className="hit-44 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              ))}
              {notifTab === "unread" && unreadNotifs.length === 0 && notifications.length > 0 && (
                <div className="px-4 py-3 text-center text-[12px] text-muted">
                  Không còn thông báo chưa đọc ·{" "}
                  <button type="button" onClick={() => setNotifTab("all")} className="font-semibold text-brand hover:underline">
                    Xem {notifications.length} thông báo cũ
                  </button>
                </div>
              )}

              {totalAlerts === 0 && notifications.length === 0 && (
                <div className="px-4 py-8 text-center text-[13px] text-muted">
                  Không có yêu cầu hoặc thông báo mới cần xử lý.
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-line bg-canvas/70 px-4 py-2.5 text-[12px] font-semibold">
              <Link href="/admin/dispatch" onClick={() => setBellOpen(false)} className="text-brand hover:underline">
                Đi tới điều phối
              </Link>
              <Link href="/admin/incidents" onClick={() => setBellOpen(false)} className="text-muted hover:text-ink hover:underline">
                Xem tất cả sự cố
              </Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

/** Thanh header cố định phía trên cho Web Admin khi màn hình ≥ 1024 px */
export function AdminDesktopHeader({ active }: { active: AdminSection }) {
  const current = NAV.find((n) => n.key === active);
  const emergencyActive = useApp((s) => s.emergencyActive);
  return (
    <header className="sticky top-0 z-30 hidden h-16 items-center justify-between gap-4 border-b border-line bg-white/95 px-8 backdrop-blur lg:flex">
      <span className="truncate text-[13.5px] font-semibold text-muted">{current?.label}</span>
      <div className="flex items-center gap-2.5">
        <Link
          href="/admin/alerts"
          className={cn(
            "flex h-11 items-center gap-2 rounded-[10px] px-4 text-[13px] font-semibold text-white",
            emergencyActive ? "bg-danger hover:bg-danger-strong" : "bg-accent hover:bg-accent-ink",
            active === "alerts" && "ring-2 ring-accent/35",
          )}
        >
          {emergencyActive && <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-white" aria-hidden />}
          <Megaphone className="h-4 w-4 shrink-0" aria-hidden />
          {emergencyActive ? "Cảnh báo khẩn đang bật" : "Phát thông báo khẩn"}
        </Link>
        <AdminBell variant="light" />
      </div>
    </header>
  );
}

/** Thanh trên cùng + thanh điều hướng nhanh phía dưới của Web Admin khi màn hình < 1024 px */
export function AdminTopBar({ active }: { active: AdminSection }) {
  const [open, setOpen] = useState(false);
  const current = NAV.find((n) => n.key === active);
  const emergencyActive = useApp((s) => s.emergencyActive);
  const badges = useAdminBadges();
  const inQuickTabs = QUICK_TABS.some((t) => t.key === active);

  // Esc đóng menu; khoá cuộn trang phía sau khi menu mở
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <div className="sticky top-0 z-40 lg:hidden">
        <header className="relative flex h-14 items-center gap-2 bg-ink pl-3 pr-2 text-white">
          <Link href="/admin" className="flex min-w-0 flex-1 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/dau-logo.png" alt="Logo Trường Đại học Kiến trúc Đà Nẵng" width={24} height={24} className="h-6 w-6 object-contain" />
            </span>
            <span className="truncate text-[14px] font-bold">{current?.label ?? "Smart Campus"}</span>
          </Link>
          <div className="flex shrink-0 items-center gap-1">
            <Link
              href="/scan"
              aria-label="Quét mã QR"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-white hover:bg-white/10"
            >
              <QrCode className="h-5 w-5" strokeWidth={1.8} aria-hidden />
            </Link>
            <Link
              href="/admin/alerts"
              aria-label={emergencyActive ? "Cảnh báo khẩn đang bật" : "Phát thông báo khẩn"}
              className={cn(
                "hit-44 relative flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] px-3 text-[12.5px] font-semibold text-white",
                emergencyActive ? "bg-danger hover:bg-danger-strong" : "bg-accent hover:bg-accent-ink",
                active === "alerts" && "ring-2 ring-white/40",
              )}
            >
              {emergencyActive && <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-white" aria-hidden />}
              <Megaphone className="h-4 w-4 shrink-0" aria-hidden />
              <span className="hidden sm:inline">{emergencyActive ? "Đang báo khẩn" : "Phát thông báo khẩn"}</span>
              <span className="sm:hidden">{emergencyActive ? "Đang bật" : "Khẩn cấp"}</span>
            </Link>
            <AdminBell variant="dark" />
          </div>
        </header>

        {open && (
          <div className="fixed inset-0 z-50 flex">
            <nav
              id="admin-drawer"
              aria-label="Quản trị"
              className="flex h-dvh w-[280px] max-w-[85vw] flex-col gap-1 overflow-y-auto bg-ink px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4"
            >
              <div className="flex items-center justify-between px-1 pb-4">
                <span className="text-[15px] font-bold text-white">
                  Smart Campus
                  <span className="block text-[11.5px] font-normal text-[#9aa6b8]">Web Admin</span>
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Đóng menu"
                  className="flex h-11 w-11 items-center justify-center rounded-[10px] text-white hover:bg-white/10"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>
              <AdminNavLinks active={active} onNavigate={() => setOpen(false)} />
              <div className="min-h-4 flex-1" />
              <AdminUser />
            </nav>
            <button type="button" aria-label="Đóng menu" onClick={() => setOpen(false)} className="flex-1 bg-black/45" />
          </div>
        )}
      </div>

      <nav
        aria-label="Điều hướng nhanh quản trị"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white/95 pb-[max(0.25rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden"
      >
        {QUICK_TABS.map(({ key, label, href, Icon }) => {
          const on = key === active;
          const badge = badges[key] ?? 0;
          return (
            <Link
              key={key}
              href={href}
              aria-current={on ? "page" : undefined}
              className={cn(
                "relative flex min-h-[54px] flex-1 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium",
                on ? "font-semibold text-brand" : "text-muted",
              )}
            >
              <span className="relative inline-flex">
                <Icon className="h-[19px] w-[19px]" strokeWidth={on ? 2.2 : 1.8} aria-hidden />
                {badge > 0 && (
                  <span className="absolute -right-2.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9.5px] font-bold leading-none text-white tabular-nums">
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </span>
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="admin-drawer"
          className={cn(
            "flex min-h-[54px] flex-1 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium",
            !inQuickTabs ? "font-semibold text-brand" : "text-muted",
          )}
        >
          <Menu className="h-[19px] w-[19px]" strokeWidth={!inQuickTabs ? 2.2 : 1.8} aria-hidden />
          <span>Tất cả</span>
        </button>
      </nav>
    </>
  );
}
