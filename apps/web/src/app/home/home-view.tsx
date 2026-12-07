"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CalendarDays, DoorOpen, FileText, ListChecks, Map as MapIcon, MessageCircle, QrCode, Search, Sparkles, TriangleAlert, X } from "lucide-react";
import { MobileShell, TabBar } from "@/components/mobile/shell";
import { IncidentCard } from "@/components/incident-card";
import { NotifyPrompt } from "@/components/notify-prompt";
import { apiMode } from "@/lib/api";
import { cn } from "@/lib/cn";
import { roomByCode, userById } from "@/lib/mock-data";
import { useApp } from "@/lib/store";

const NEUTRAL = "bg-[#f1f3f6] text-[#334155]";

/** Lưới 9 ô theo Main.dc.html (mobile) */
const TILES = [
  { href: "/attendance", label: "Điểm danh", Icon: ListChecks, cls: "bg-brand-soft text-brand" },
  { href: "/scan", label: "Báo sự cố", Icon: TriangleAlert, cls: "bg-accent-soft text-accent" },
  { href: "/events", label: "Sự kiện", Icon: CalendarDays, cls: "bg-violet-soft text-violet" },
  { href: "/booking", label: "Đặt phòng", Icon: DoorOpen, cls: "bg-[#e3f4ee] text-success" },
  { href: "/messages", label: "Chat", Icon: MessageCircle, cls: "bg-brand-soft text-brand" },
  { href: "/assistant", label: "Trợ lý AI", Icon: Sparkles, cls: "bg-ink text-white" },
  { href: "/lost-found", label: "Đồ thất lạc", Icon: Search, cls: NEUTRAL },
  { href: "/incidents", label: "Yêu cầu", Icon: FileText, cls: NEUTRAL },
  { href: "/map", label: "Bản đồ", Icon: MapIcon, cls: NEUTRAL },
];

/** "Truy cập nhanh" theo WebHome.dc.html (từ 1024 px) */
const WEB_TILES = [
  { href: "/scan", label: "Báo sự cố", Icon: TriangleAlert, cls: "bg-accent-soft text-accent" },
  { href: "/scan", label: "Quét QR", Icon: QrCode, cls: "bg-brand-soft text-brand" },
  { href: "/incidents", label: "Yêu cầu", Icon: FileText, cls: NEUTRAL },
  { href: "/messages", label: "Chat", Icon: MessageCircle, cls: "bg-brand-soft text-brand" },
  { href: "/attendance", label: "Điểm danh", Icon: ListChecks, cls: "bg-brand-soft text-brand" },
  { href: "/events", label: "Sự kiện", Icon: CalendarDays, cls: "bg-violet-soft text-violet" },
  { href: "/booking", label: "Đặt phòng", Icon: DoorOpen, cls: "bg-[#e3f4ee] text-success" },
  { href: "/assistant", label: "Trợ lý AI", Icon: Sparkles, cls: "bg-ink text-white" },
  { href: "/map", label: "Bản đồ", Icon: MapIcon, cls: NEUTRAL },
];

/** Tên gọi trong lời chào: "Nguyễn Minh Anh" → "Minh Anh" */
const callName = (full: string) => {
  const w = full.trim().split(/\s+/).filter(Boolean);
  return w.length >= 3 ? w.slice(-2).join(" ") : (w.at(-1) ?? "");
};

export function HomeView() {
  const hasUnread = useApp((s) => s.notifications.some((n) => n.unread));
  const userId = useApp((s) => s.userId);
  const session = useApp((s) => s.session);
  const incidents = useApp((s) => s.incidents);
  const mine = incidents.filter((i) => i.reporterId === userId);
  const open = mine.filter((i) => i.status !== "RESOLVED").slice(0, 3);
  // Phòng gần đây: các phòng người dùng đã báo sự cố, mới nhất trước
  const recentRooms = [...new Set(mine.map((i) => i.roomCode))]
    .map((code) => roomByCode(code))
    .filter((r) => r !== undefined)
    .slice(0, 3);
  const name = callName(session?.user.name ?? userById(userId)?.name ?? "");
  const greeting = name ? `Chào buổi sáng, ${name}!` : "Chào buổi sáng!";
  const alerts = useApp((s) => s.alerts);
  const dismissAlert = useApp((s) => s.dismissAlert);
  const [demoDismissed, setDemoDismissed] = useState(false);
  // Chế độ API: thông báo khu vực/toàn trường mới nhất chưa xem (cảnh báo khẩn có màn riêng; bấm X hoặc xem chi tiết sẽ gửi SEEN để ẩn banner); demo: tin mẫu theo thiết kế
  const live = alerts.find((a) => a.kind !== "EMERGENCY" && !a.resolvedAt && a.myAck === null);
  const notice = apiMode
    ? live
      ? { id: live.id, title: live.title, body: live.body, href: live.incidentId ? `/incidents/${live.incidentId}` : "/notifications" }
      : null
    : demoDismissed
      ? null
      : { id: null as string | null, title: "Tạm ngắt điện khối nhà số 1", body: "Tạm ngắt điện tầng 2–3, 13:00–15:00", href: "/notifications" };

  return (
    <MobileShell nav={<TabBar active="home" />} web={{ active: "home", title: greeting, sub: "Hôm nay bạn có 2 buổi học." }}>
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
          <div className="flex items-center gap-1.5 rounded-[14px] border border-[#f8d9a8] bg-warn-soft py-2.5 pl-3.5 pr-1.5 lg:py-3 lg:pl-4 lg:pr-2.5">
            <Link
              href={notice.href}
              onClick={() => (notice.id ? dismissAlert(notice.id) : setDemoDismissed(true))}
              className="flex min-w-0 flex-1 items-center gap-3"
            >
              <TriangleAlert className="h-[22px] w-[22px] shrink-0 text-accent-ink" strokeWidth={1.8} aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-semibold text-[#7c2d12] lg:text-sm">{notice.title}</div>
                <div className="line-clamp-2 text-xs text-accent-ink lg:text-[13px]">{notice.body}</div>
              </div>
              <span className="hidden shrink-0 text-[13px] font-semibold text-accent-ink lg:inline">Xem chi tiết</span>
            </Link>
            <button
              type="button"
              aria-label="Đóng thông báo"
              onClick={() => (notice.id ? dismissAlert(notice.id) : setDemoDismissed(true))}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-accent-ink hover:bg-[#f8d9a8]/60"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        )}

        <NotifyPrompt />

        {/* Từ 1024 px (WebHome): trái = Truy cập nhanh + Hoạt động sắp tới; phải = sự cố đang theo dõi + phòng gần đây */}
        <div className="contents lg:grid lg:grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] lg:items-start lg:gap-6">
          <section aria-label="Truy cập nhanh" className="contents lg:flex lg:flex-col lg:gap-3">
            <h2 className="hidden text-base font-bold lg:block">Truy cập nhanh</h2>
            <div className="grid grid-cols-3 gap-2.5 lg:hidden">
              {TILES.map(({ href, label, Icon, cls }) => (
                <Link
                  key={label}
                  href={href}
                  className="flex h-[84px] flex-col items-center justify-center gap-2 rounded-card border border-line bg-white text-[12.5px] font-medium"
                >
                  <span className={cn("flex h-10 w-10 items-center justify-center rounded-control", cls)}>
                    <Icon className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden />
                  </span>
                  {label}
                </Link>
              ))}
            </div>
            <div className="hidden grid-cols-3 gap-3 lg:grid">
              {WEB_TILES.map(({ href, label, Icon, cls }) => (
                <Link
                  key={label}
                  href={href}
                  className="flex min-h-[104px] flex-col items-center justify-center gap-2.5 rounded-card border border-line bg-white p-3 text-center text-[13.5px] font-medium hover:border-line-strong"
                >
                  <span className={cn("flex h-11 w-11 items-center justify-center rounded-control", cls)}>
                    <Icon className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden />
                  </span>
                  {label}
                </Link>
              ))}
            </div>

            <div className="flex flex-col gap-2.5 lg:mt-3 lg:gap-3">
              <div className="flex items-baseline justify-between">
                <h2 className="text-[15px] font-bold lg:text-base">Hoạt động sắp tới</h2>
                <Link href="/events" className="text-[12.5px] font-semibold text-brand lg:text-[13px]">
                  Xem tất cả
                </Link>
              </div>
              <Link href="/events/workshop-thiet-ke" className="flex items-center gap-3 rounded-card border border-line bg-white p-3 lg:gap-3.5 lg:p-3.5">
                <div className="flex h-14 w-[52px] shrink-0 flex-col items-center justify-center rounded-control bg-brand-soft text-brand lg:h-[60px] lg:w-14">
                  <span className="text-[11px] font-semibold lg:text-[11.5px]">TH 7</span>
                  <span className="text-xl font-bold leading-[1.1] lg:text-[21px]">05</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold lg:text-[15px]">Workshop thiết kế kiến trúc</div>
                  <div className="mt-0.5 text-[12.5px] text-muted lg:text-[13px]">14:00 · Phòng P.302 · 42/60 đã đăng ký</div>
                </div>
                <span className="shrink-0 rounded-full bg-[#e3f4ee] px-2 py-1 text-[11px] font-semibold text-success lg:px-2.5 lg:text-xs">Đã ĐK</span>
              </Link>
            </div>
          </section>

          <section aria-label="Sự cố tôi đang theo dõi" className="hidden flex-col gap-3 lg:flex">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-bold">Sự cố tôi đang theo dõi</h2>
              <Link href="/incidents" className="text-[13px] font-semibold text-brand">
                Tất cả yêu cầu
              </Link>
            </div>
            {open.length === 0 && (
              <p className="rounded-card border border-line bg-white p-4 text-[13.5px] text-muted">Chưa có sự cố nào đang mở. Quét QR tại phòng để báo khi có hỏng hóc.</p>
            )}
            {open.map((i) => (
              <IncidentCard key={i.id} incident={i} href={`/incidents/${i.id}`} />
            ))}
            {recentRooms.length > 0 && (
              <div className="flex flex-col gap-2.5 rounded-card border border-line bg-white p-4">
                <div className="text-sm font-semibold">Phòng gần đây</div>
                <div className="flex flex-wrap gap-2">
                  {recentRooms.map((r) => (
                    <Link
                      key={r.slug}
                      href={`/rooms/${r.slug}`}
                      className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-3.5 text-[13.5px] font-medium hover:bg-canvas"
                    >
                      {r.code}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </MobileShell>
  );
}
