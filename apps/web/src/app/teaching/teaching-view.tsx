"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { BarChart3, CalendarPlus, ChevronRight, DoorOpen, Map as MapIcon, PackagePlus, QrCode, Sparkles } from "lucide-react";
import { MobileShell, PageHeader, TabBar } from "@/components/mobile/shell";
import { buttonVariants } from "@/components/ui/button";
import { Badge, Card, SectionTitle } from "@/components/ui/primitives";
import { apiMode, fetchActiveAttendanceSession, fetchEvents } from "@/lib/api";
import { cn } from "@/lib/cn";
import { LECTURER_SCHEDULE } from "@/lib/future-data";
import { useApp } from "@/lib/store";

const TOOLS = [
  { href: "/booking", label: "Đặt phòng học bù", sub: "Ưu tiên duyệt cho giảng viên", Icon: DoorOpen },
  { href: "/teaching/events/new", label: "Tạo sự kiện", sub: "Seminar cho lớp, khoa", Icon: CalendarPlus },
  { href: "/teaching/borrow", label: "Mượn thiết bị", sub: "Máy chiếu, loa, bảng vẽ", Icon: PackagePlus },
  { href: "/attendance/session", label: "Thống kê chuyên cần", sub: "Xuất danh sách theo lớp", Icon: BarChart3 },
  { href: "/map", label: "Bản đồ khuôn viên", sub: "Tìm phòng, lối đi", Icon: MapIcon },
] as const;

const PROMPTS = [
  "Phòng nào trống sáng thứ 4, sức chứa 50?",
  "Thiết bị P.204 có ổn cho buổi sáng thứ 3?",
  "Lớp 23KT2 có ai vắng quá 20%?",
];

export function TeachingView() {
  const incidents = useApp((s) => s.incidents);
  const { data: session } = useQuery({
    queryKey: ["active-attendance"],
    queryFn: () => fetchActiveAttendanceSession(),
    enabled: apiMode,
  });
  const { data: events = [] } = useQuery({
    queryKey: ["events"],
    queryFn: () => fetchEvents(),
    enabled: apiMode,
  });

  const heroTitle = apiMode ? (session?.subject ?? events[0]?.title ?? "Quản lý lớp học & điểm danh") : "Workshop thiết kế kiến trúc";
  const heroSub = apiMode
    ? session
      ? `${session.roomCode} · ${session.totalStudents} sinh viên`
      : "Chưa có phiên điểm danh đang mở"
    : "P.302 · lớp 23KT2 · 48 sinh viên";
  const heroRoom = apiMode ? session?.roomCode : "P.302";
  const roomIncident = heroRoom ? incidents.find((i) => i.roomCode === heroRoom && i.status !== "RESOLVED") : undefined;
  const scheduleRows = apiMode
    ? events.slice(0, 4).map((e) => ({
        day: e.eventDate.slice(5),
        title: e.title,
        meta: `${e.timeLabel} · ${e.place}`,
        badge: e.type,
        tone: "violet" as const,
        href: `/events/${e.slug}`,
      }))
    : LECTURER_SCHEDULE;

  return (
    <MobileShell
      nav={<TabBar active="home" />}
      web={{ active: "utilities", title: "Tiện ích giảng dạy", sub: "Chào thầy, hôm nay có 2 buổi dạy" }}
    >
      <PageHeader
        title="Tiện ích giảng dạy"
        back="/home"
        right={<Badge tone="violet">Giảng viên</Badge>}
      />

      <div className="flex flex-col gap-4 p-4 lg:gap-6 lg:p-0">
        <div className="rounded-[18px] bg-violet p-4 text-white lg:flex lg:items-center lg:justify-between lg:gap-6 lg:p-5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#ddd6fe]">
                {apiMode ? (session ? `Đang mở · ${session.timeLabel}` : "Phiên điểm danh giảng viên") : "Buổi dạy tiếp theo · 14:00"}
              </span>
              {(roomIncident || !apiMode) && (
                <Badge tone="warn" className="lg:hidden">
                  {roomIncident ? `Có sự cố #${roomIncident.id}` : "Máy chiếu đang sửa"}
                </Badge>
              )}
            </div>
            <h2 className="mt-1 text-lg font-bold leading-snug lg:text-xl">{heroTitle}</h2>
            <p className="mt-0.5 text-[13px] text-[#ede9fe]">{heroSub}</p>
            {(roomIncident || !apiMode) && (
              <div className="mt-2.5 rounded-control bg-white/10 px-3 py-2 text-xs text-[#f5f3ff]">
                {roomIncident
                  ? `Phòng ${roomIncident.roomCode} đang có sự cố #${roomIncident.id} (${roomIncident.title}). Có thể mượn thiết bị dự phòng nếu cần.`
                  : "Máy chiếu P.302 đang sửa (#SC-0128), dự kiến xong 13:40. Có thể mượn máy chiếu di động nếu cần."}
              </div>
            )}
          </div>
          <div className="mt-3.5 flex gap-2.5 lg:mt-0 lg:shrink-0">
            <Link
              href="/attendance/session"
              className={cn(buttonVariants({ variant: "outline" }), "flex-1 border-0 bg-white text-ink hover:bg-canvas lg:flex-none")}
            >
              <QrCode className="h-4 w-4 lg:hidden" aria-hidden />
              Mở phiên điểm danh
            </Link>
            <Link
              href="/teaching/borrow"
              className={cn(buttonVariants({ variant: "outline" }), "flex-1 border-white/25 bg-white/15 text-white hover:bg-white/25 lg:flex-none")}
            >
              Mượn máy chiếu di động
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[1.15fr_1fr] lg:items-start lg:gap-6">
          <section className="order-2 lg:order-1">
            <SectionTitle>Lịch dạy tuần này</SectionTitle>
            <Card className="divide-y divide-[#eef1f4] p-0">
              {scheduleRows.length === 0 && <p className="px-4 py-4 text-xs text-muted">Chưa có lịch sự kiện / buổi dạy sắp tới.</p>}
              {scheduleRows.map((item) => {
                const row = (
                  <div className="flex items-center gap-3 px-4 py-3">
                    <span className="w-[74px] shrink-0 text-xs font-semibold text-muted">{item.day}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13.5px] font-semibold">{item.title}</div>
                      <div className="mt-0.5 truncate text-xs text-muted">{item.meta}</div>
                    </div>
                    <Badge tone={item.tone} className="shrink-0">
                      {item.badge}
                    </Badge>
                  </div>
                );
                return item.href ? (
                  <Link key={item.title} href={item.href} className="block hover:bg-canvas/60">
                    {row}
                  </Link>
                ) : (
                  <div key={item.title}>{row}</div>
                );
              })}
            </Card>
          </section>

          <div className="order-1 flex flex-col gap-4 lg:order-2">
            <section>
              <SectionTitle>Công cụ</SectionTitle>
              <div className="grid grid-cols-2 gap-2.5">
                {TOOLS.map(({ href, label, sub }) => (
                  <Link
                    key={label}
                    href={href}
                    className="rounded-card border border-line bg-white p-3.5 hover:border-line-strong"
                  >
                    <div className="text-[13.5px] font-semibold">{label}</div>
                    <div className="mt-0.5 text-xs text-muted">{sub}</div>
                  </Link>
                ))}
              </div>
            </section>

            <section>
              <SectionTitle>Hỏi trợ lý</SectionTitle>
              <Card className="flex flex-col gap-2 p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-violet">
                  <Sparkles className="h-4 w-4" aria-hidden />
                  Gợi ý nhanh cho giảng viên
                </div>
                {PROMPTS.map((q) => (
                  <Link
                    key={q}
                    href="/assistant"
                    className="flex min-h-11 items-center justify-between gap-2 rounded-control border border-line bg-canvas/50 px-3 py-2 text-[13px] hover:bg-canvas"
                  >
                    <span>{q}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-subtle" aria-hidden />
                  </Link>
                ))}
              </Card>
            </section>
          </div>
        </div>
      </div>
    </MobileShell>
  );
}
