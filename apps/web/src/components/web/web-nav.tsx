"use client";

import Link from "next/link";
import { Bell, ChevronLeft, FileText, Home, MessageCircle, QrCode, TriangleAlert, User, WifiOff } from "lucide-react";
import { cn } from "@/lib/cn";
import { userById } from "@/lib/mock-data";
import { useApp } from "@/lib/store";

/** Mục đang chọn của menu web – trùng prop `active` của WebSideNav.dc.html trên canvas */
export type WebNavKey = "home" | "scan" | "requests" | "chat" | "notif" | "offline" | "me";

const ROLE_LABEL = { STUDENT: "Sinh viên", LECTURER: "Giảng viên", TECHNICIAN: "Kỹ thuật viên", MANAGER: "Quản lý" } as const;

const NAV: { key: WebNavKey; href: string; label: string; Icon: typeof Home }[] = [
  { key: "home", href: "/home", label: "Trang chủ", Icon: Home },
  { key: "scan", href: "/scan", label: "Quét QR phòng", Icon: QrCode },
  { key: "requests", href: "/incidents", label: "Yêu cầu của tôi", Icon: FileText },
  { key: "chat", href: "/messages", label: "Tin nhắn", Icon: MessageCircle },
  { key: "notif", href: "/notifications", label: "Thông báo", Icon: Bell },
  { key: "offline", href: "/offline", label: "Hàng đợi offline", Icon: WifiOff },
  { key: "me", href: "/profile", label: "Cá nhân", Icon: User },
];

/** Menu bên của bản web sinh viên/giảng viên (WebSideNav.dc.html). Chỉ hiện từ 1024 px; nhỏ hơn dùng TabBar mobile. */
export function WebSideNav({ active }: { active?: WebNavKey }) {
  const unread = useApp((s) => s.notifications.filter((n) => n.unread).length);
  const queued = useApp((s) => s.queue.filter((q) => !q.sentAs).length);
  const session = useApp((s) => s.session);
  const role = useApp((s) => s.role);
  const userId = useApp((s) => s.userId);
  const mock = userById(userId);
  const name = session?.user.name ?? mock?.name ?? "";
  const unit = session?.user.unit ?? mock?.unit ?? "";
  const initials = mock?.initials ?? name.split(" ").slice(-2).map((w) => w[0]).join("").toUpperCase();
  const badge: Partial<Record<WebNavKey, number>> = { notif: unread, offline: queued };

  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col gap-1 overflow-y-auto border-r border-line bg-white px-4 py-5 lg:flex">
      <Link href="/home" className="mb-4 flex items-center gap-2.5 px-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/dau-logo.png" alt="Logo Trường Đại học Kiến trúc Đà Nẵng" width={38} height={38} className="h-[38px] w-[38px] shrink-0 object-contain" />
        <span className="text-[15px] font-bold leading-tight">
          DAU Smart Campus
          <span className="block text-[11px] font-medium text-muted">ĐH Kiến trúc Đà Nẵng</span>
        </span>
      </Link>

      <nav aria-label="Điều hướng chính" className="flex flex-col gap-1">
        {NAV.map(({ key, href, label, Icon }) => (
          <Link
            key={key}
            href={href}
            aria-current={active === key ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-control px-3 text-[14px]",
              active === key ? "bg-brand-soft font-semibold text-brand" : "text-[#334155] hover:bg-canvas",
            )}
          >
            <Icon className="h-5 w-5 shrink-0" strokeWidth={1.8} aria-hidden />
            <span className="flex-1">{label}</span>
            {!!badge[key] && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-white">{badge[key]}</span>
            )}
          </Link>
        ))}
      </nav>

      <Link
        href="/scan"
        className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-control bg-accent text-[14px] font-semibold text-white hover:bg-accent-ink"
      >
        <TriangleAlert className="h-5 w-5" strokeWidth={1.8} aria-hidden />
        Báo sự cố
      </Link>

      <Link href="/profile" className="mt-auto flex items-center gap-3 rounded-control border border-line p-2.5 hover:bg-canvas">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-brand text-[13px] font-bold text-white">{initials}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-semibold">{name}</span>
          <span className="block truncate text-[12px] text-muted">
            {ROLE_LABEL[role]}
            {unit && ` · ${unit}`}
          </span>
        </span>
      </Link>
    </aside>
  );
}

/** Thanh trên của bản web (WebTopBar.dc.html): tiêu đề trang, đường dẫn quay lại, chuông thông báo, nút báo sự cố */
export function WebTopBar({ title, sub, back, backLabel }: { title: React.ReactNode; sub?: React.ReactNode; back?: string; backLabel?: string }) {
  const hasUnread = useApp((s) => s.notifications.some((n) => n.unread));
  return (
    <header className="hidden items-center gap-4 py-6 lg:flex">
      <div className="min-w-0 flex-1">
        {back && (
          <Link href={back} className="mb-1 inline-flex items-center gap-1 text-[13px] font-medium text-muted hover:text-ink">
            <ChevronLeft className="h-4 w-4" aria-hidden />
            {backLabel ?? "Quay lại"}
          </Link>
        )}
        <h1 className="truncate text-[26px] font-bold tracking-[-0.02em]">{title}</h1>
        {sub && <p className="mt-0.5 text-[14px] text-muted">{sub}</p>}
      </div>
      <Link
        href="/notifications"
        aria-label="Thông báo"
        className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-line bg-white hover:bg-canvas"
      >
        <Bell className="h-5 w-5" strokeWidth={1.8} aria-hidden />
        {hasUnread && <span className="absolute right-2.5 top-[9px] h-2 w-2 rounded-full border-2 border-white bg-accent" />}
      </Link>
      <Link href="/scan" className="flex min-h-11 shrink-0 items-center gap-2 rounded-control bg-brand px-4 text-[14px] font-semibold text-white hover:bg-brand-ink">
        <QrCode className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
        Quét QR báo sự cố
      </Link>
    </header>
  );
}
