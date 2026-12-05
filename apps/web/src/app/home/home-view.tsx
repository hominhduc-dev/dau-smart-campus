"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  ChevronRight,
  DoorOpen,
  ListChecks,
  Map as MapIcon,
  MessageCircle,
  PackageSearch,
  QrCode,
  ScanLine,
  Siren,
  Sparkles,
  WifiOff,
} from "lucide-react";
import { MobileShell, TabBar } from "@/components/mobile/shell";
import { ProgressBar, StatusBadge } from "@/components/incident-bits";
import { SectionTitle } from "@/components/ui/primitives";
import { roomByCode } from "@/lib/mock-data";
import { useApp } from "@/lib/store";

const ACTIONS = [
  { href: "/scan", label: "Quét QR báo sự cố", Icon: QrCode, cls: "bg-accent-soft text-accent" },
  { href: "/incidents", label: "Sự cố của tôi", Icon: ListChecks, cls: "bg-brand-soft text-brand" },
  { href: "/map", label: "Sơ đồ toà nhà", Icon: MapIcon, cls: "bg-[#e3f4ee] text-success" },
  { href: "/offline", label: "Hàng đợi offline", Icon: WifiOff, cls: "bg-[#f1f3f6] text-[#334155]" },
];

/** Lối vào Tin nhắn và các màn "Hướng phát triển" (D01) */
const MORE = [
  { href: "/messages", label: "Tin nhắn", Icon: MessageCircle },
  { href: "/attendance", label: "Điểm danh", Icon: ScanLine },
  { href: "/events", label: "Sự kiện", Icon: CalendarDays },
  { href: "/booking", label: "Đặt phòng", Icon: DoorOpen },
  { href: "/assistant", label: "Trợ lý AI", Icon: Sparkles },
  { href: "/lost-found", label: "Đồ thất lạc", Icon: PackageSearch },
];

export function HomeView() {
  const userId = useApp((s) => s.userId);
  const incidents = useApp((s) => s.incidents);
  const unread = useApp((s) => s.notifications.filter((n) => n.unread).length);
  const emergency = useApp((s) => s.emergencyActive && s.emergencyAck === "none");
  const mine = incidents.filter((i) => i.reporterId === userId && i.status !== "RESOLVED").slice(0, 3);

  return (
    <MobileShell nav={<TabBar active="home" />}>
      <div className="flex flex-col gap-4 px-5 pt-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/dau-logo.png" alt="Logo DAU" width={38} height={38} className="h-[38px] w-[38px] object-contain" />
            <div className="leading-tight">
              <div className="text-base font-bold">DAU Smart Campus</div>
              <div className="text-[11px] font-medium text-muted">ĐH Kiến trúc Đà Nẵng</div>
            </div>
          </div>
          <Link href="/notifications" aria-label={`Thông báo, ${unread} chưa đọc`} className="relative flex h-11 w-11 items-center justify-center rounded-control border border-line bg-white">
            <Bell className="h-5 w-5" strokeWidth={1.8} />
            {unread > 0 && <span className="absolute right-2.5 top-2 h-2 w-2 rounded-full border-2 border-white bg-accent" />}
          </Link>
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight">Chào buổi chiều!</h1>
          <p className="mt-1 text-sm text-muted">Thấy hư hỏng ở đâu, quét mã QR dán tại phòng hoặc thiết bị để báo ngay.</p>
        </div>

        {emergency && (
          <Link href="/emergency" className="flex items-center gap-3 rounded-[14px] bg-danger px-3.5 py-3 text-white">
            <Siren className="h-6 w-6 shrink-0" />
            <span className="flex-1">
              <span className="block text-[11px] font-bold tracking-wide">CẢNH BÁO KHẨN · KHU XƯỞNG</span>
              <span className="block text-[13.5px] font-semibold">Phát hiện khói – bấm để xem hướng dẫn</span>
            </span>
          </Link>
        )}

        <Link href="/notifications" className="flex items-center gap-3 rounded-[14px] border border-[#f8d9a8] bg-warn-soft px-3.5 py-3">
          <AlertTriangle className="h-[22px] w-[22px] shrink-0 text-accent-ink" strokeWidth={1.8} />
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-semibold text-[#7c2d12]">Tạm ngắt điện khối nhà số 1</span>
            <span className="block text-xs text-accent-ink">Tầng 2–3, 13:00–15:00</span>
          </span>
        </Link>

        <div className="grid grid-cols-2 gap-2.5">
          {ACTIONS.map(({ href, label, Icon, cls }) => (
            <Link key={href} href={href} className="flex h-[88px] flex-col justify-between rounded-card border border-line bg-white p-3">
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${cls}`}>
                <Icon className="h-[22px] w-[22px]" strokeWidth={1.8} />
              </span>
              <span className="text-[13px] font-semibold">{label}</span>
            </Link>
          ))}
        </div>

        <nav aria-label="Tiện ích khác">
          <SectionTitle action={<span className="text-[11.5px] text-muted">Tin nhắn · hướng phát triển</span>}>Tiện ích khác</SectionTitle>
          <div className="grid grid-cols-3 gap-2">
            {MORE.map(({ href, label, Icon }) => (
              <Link key={href} href={href} className="flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-card border border-line bg-white text-xs font-medium">
                <Icon className="h-[22px] w-[22px] text-brand" strokeWidth={1.8} aria-hidden />
                {label}
              </Link>
            ))}
          </div>
        </nav>

        <div>
          <SectionTitle
            action={
              <Link href="/incidents" className="text-[12.5px] font-semibold text-brand">
                Xem tất cả
              </Link>
            }
          >
            Sự cố bạn đang theo dõi
          </SectionTitle>
          <div className="flex flex-col gap-2.5">
            {mine.map((i) => {
              const room = roomByCode(i.roomCode);
              return (
                <Link key={i.id} href={`/incidents/${i.id}`} className="rounded-card border border-line bg-white p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted">
                      #{i.id} · {i.roomCode}
                      {room ? ` · Tầng ${room.floor}` : ""}
                    </span>
                    <StatusBadge s={i.status} />
                  </div>
                  <div className="mt-1 text-[14.5px] font-semibold">{i.title}</div>
                  <div className="mt-2.5">
                    <ProgressBar s={i.status} />
                  </div>
                  <div className="mt-2 flex items-center justify-end text-xs font-semibold text-brand">
                    Mở trao đổi <ChevronRight className="h-3.5 w-3.5" />
                  </div>
                </Link>
              );
            })}
            {mine.length === 0 && <p className="rounded-card border border-dashed border-line-strong p-4 text-center text-[13px] text-muted">Bạn chưa có sự cố nào đang xử lý.</p>}
          </div>
        </div>
      </div>
    </MobileShell>
  );
}
