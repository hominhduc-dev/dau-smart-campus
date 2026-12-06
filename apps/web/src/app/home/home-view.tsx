"use client";

import Link from "next/link";
import { Bell, CalendarDays, DoorOpen, FileText, ListChecks, Map as MapIcon, MessageCircle, Search, Sparkles, TriangleAlert } from "lucide-react";
import { MobileShell, TabBar } from "@/components/mobile/shell";
import { IncidentCard } from "@/components/incident-card";
import { apiMode } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useApp } from "@/lib/store";

/** Lưới 9 ô theo Main.dc.html */
const TILES = [
  { href: "/attendance", label: "Điểm danh", Icon: ListChecks, cls: "bg-brand-soft text-brand" },
  { href: "/scan", label: "Báo sự cố", Icon: TriangleAlert, cls: "bg-accent-soft text-accent" },
  { href: "/events", label: "Sự kiện", Icon: CalendarDays, cls: "bg-violet-soft text-violet" },
  { href: "/booking", label: "Đặt phòng", Icon: DoorOpen, cls: "bg-[#e3f4ee] text-success" },
  { href: "/messages", label: "Chat", Icon: MessageCircle, cls: "bg-brand-soft text-brand" },
  { href: "/assistant", label: "Trợ lý AI", Icon: Sparkles, cls: "bg-ink text-white" },
  { href: "/lost-found", label: "Đồ thất lạc", Icon: Search, cls: "bg-[#f1f3f6] text-[#334155]" },
  { href: "/incidents", label: "Yêu cầu", Icon: FileText, cls: "bg-[#f1f3f6] text-[#334155]" },
  { href: "/map", label: "Bản đồ", Icon: MapIcon, cls: "bg-[#f1f3f6] text-[#334155]" },
];

export function HomeView() {
  const hasUnread = useApp((s) => s.notifications.some((n) => n.unread));
  const userId = useApp((s) => s.userId);
  const incidents = useApp((s) => s.incidents);
  const open = incidents.filter((i) => i.reporterId === userId && i.status !== "RESOLVED").slice(0, 3);
  const alerts = useApp((s) => s.alerts);
  // Chế độ API: thông báo khu vực/toàn trường mới nhất chưa xem (cảnh báo khẩn có màn riêng; "Đánh dấu đã đọc" ẩn banner); demo: tin mẫu theo thiết kế
  const live = alerts.find((a) => a.kind !== "EMERGENCY" && !a.resolvedAt && a.myAck === null);
  const notice = apiMode ? (live ? { title: live.title, body: live.body, href: live.incidentId ? `/incidents/${live.incidentId}` : "/notifications" } : null) : { title: "Tạm ngắt điện khối nhà số 1", body: "Tạm ngắt điện tầng 2–3, 13:00–15:00", href: "/notifications" };

  return (
    <MobileShell nav={<TabBar active="home" />} web={{ active: "home", title: "Chào buổi sáng!", sub: "Hôm nay bạn có 2 buổi học." }}>
      <div className="flex flex-col gap-4 px-5 pt-5 lg:gap-6 lg:px-0 lg:pt-0">
        <div className="flex items-center justify-between lg:hidden">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/dau-logo.png" alt="Logo Trường Đại học Kiến trúc Đà Nẵng" width={38} height={38} className="h-[38px] w-[38px] shrink-0 object-contain" />
            <div className="text-base font-bold leading-[1.15] tracking-[-0.01em]">
              DAU Smart Campus
              <div className="text-[11px] font-medium tracking-normal text-muted">ĐH Kiến trúc Đà Nẵng</div>
            </div>
          </div>
          <Link
            href="/notifications"
            aria-label="Thông báo"
            className="relative flex h-11 w-11 items-center justify-center rounded-control border border-line bg-white"
          >
            <Bell className="h-5 w-5" strokeWidth={1.8} aria-hidden />
            {hasUnread && <span className="absolute right-2.5 top-[9px] h-2 w-2 rounded-full border-2 border-white bg-accent" />}
          </Link>
        </div>

        <div className="lg:hidden">
          <h1 className="text-2xl font-bold tracking-[-0.02em]">Chào buổi sáng!</h1>
          <p className="mt-1 text-sm text-muted">Hôm nay bạn có 2 buổi học.</p>
        </div>

        {notice && (
          <Link href={notice.href} className="flex items-center gap-3 rounded-[14px] border border-[#f8d9a8] bg-warn-soft px-3.5 py-3">
            <TriangleAlert className="h-[22px] w-[22px] shrink-0 text-accent-ink" strokeWidth={1.8} aria-hidden />
            <div className="min-w-0 flex-1">
              <div className="text-[13.5px] font-semibold text-[#7c2d12]">{notice.title}</div>
              <div className="line-clamp-2 text-xs text-accent-ink">{notice.body}</div>
            </div>
          </Link>
        )}

        {/* Từ 1024 px: lối tắt bên trái, sự cố đang theo dõi + hoạt động sắp tới bên phải */}
        <div className="contents lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        <div className="grid grid-cols-3 gap-2.5 lg:gap-3">
          {TILES.map(({ href, label, Icon, cls }) => (
            <Link
              key={label}
              href={href}
              className="flex h-[84px] flex-col items-center lg:h-[104px] lg:hover:border-line-strong justify-center gap-2 rounded-card border border-line bg-white text-[12.5px] font-medium"
            >
              <span className={cn("flex h-10 w-10 items-center justify-center rounded-control", cls)}>
                <Icon className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden />
              </span>
              {label}
            </Link>
          ))}
        </div>

        <div className="contents lg:flex lg:flex-col lg:gap-6">
        <section className="hidden flex-col gap-2.5 lg:flex">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[15px] font-bold">Sự cố bạn đang theo dõi</h2>
            <Link href="/incidents" className="text-[12.5px] font-semibold text-brand">
              Xem tất cả
            </Link>
          </div>
          {open.length === 0 && (
            <p className="rounded-card border border-line bg-white p-4 text-[13.5px] text-muted">Chưa có sự cố nào đang mở. Quét QR tại phòng để báo khi có hỏng hóc.</p>
          )}
          {open.map((i) => (
            <IncidentCard key={i.id} incident={i} href={`/incidents/${i.id}`} />
          ))}
        </section>
        <section className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[15px] font-bold">Hoạt động sắp tới</h2>
            <Link href="/events" className="text-[12.5px] font-semibold text-brand">
              Xem tất cả
            </Link>
          </div>
          <Link href="/events/workshop-thiet-ke" className="flex items-center gap-3 rounded-card border border-line bg-white p-3">
            <div className="flex h-14 w-[52px] shrink-0 flex-col items-center justify-center rounded-control bg-brand-soft text-brand">
              <span className="text-[11px] font-semibold">TH 7</span>
              <span className="text-xl font-bold leading-[1.1]">05</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">Workshop thiết kế kiến trúc</div>
              <div className="mt-0.5 text-[12.5px] text-muted">14:00 · Phòng P.302 · 42/60 đã đăng ký</div>
            </div>
            <span className="shrink-0 rounded-full bg-[#e3f4ee] px-2 py-1 text-[11px] font-semibold text-success">Đã ĐK</span>
          </Link>
        </section>
        </div>
        </div>
      </div>
    </MobileShell>
  );
}
