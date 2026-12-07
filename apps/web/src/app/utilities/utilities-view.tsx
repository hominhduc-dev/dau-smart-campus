"use client";

import Link from "next/link";
import { CalendarDays, Check, ChevronRight, DoorOpen, Map as MapIcon, PackageSearch, QrCode, Sparkles } from "lucide-react";
import { MobileShell, PageHeader, TabBar } from "@/components/mobile/shell";
import { buttonVariants } from "@/components/ui/button";
import { Badge, Card, SectionTitle } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { UTILITIES_UPCOMING } from "@/lib/future-data";

const SERVICES = [
  { href: "/attendance", label: "Điểm danh", sub: "94% chuyên cần học kỳ này", Icon: Check, cls: "bg-brand-soft text-brand" },
  { href: "/events", label: "Sự kiện", sub: "3 sự kiện tuần này", Icon: CalendarDays, cls: "bg-violet-soft text-violet" },
  { href: "/booking", label: "Đặt phòng", sub: "Phòng tự học, CLB, thiết bị", Icon: DoorOpen, cls: "bg-brand-soft text-brand" },
  { href: "/lost-found", label: "Đồ thất lạc", sub: "2 món mới nhặt được", Icon: PackageSearch, cls: "bg-warn-soft text-accent-ink" },
  { href: "/map", label: "Bản đồ", sub: "Sơ đồ tầng, tìm phòng", Icon: MapIcon, cls: "bg-success-soft text-success" },
  { href: "/assistant", label: "Trợ lý AI", sub: "Hỏi đường, quy định, đặt phòng", Icon: Sparkles, cls: "bg-violet-soft text-violet" },
] as const;

export function UtilitiesView() {
  return (
    <MobileShell
      nav={<TabBar active="home" />}
      web={{ active: "utilities", title: "Tiện ích", sub: "Dịch vụ trong khuôn viên cho sinh viên" }}
    >
      <PageHeader
        title="Tiện ích"
        back="/home"
        right={<Badge tone="brand">Sinh viên</Badge>}
      />

      <div className="flex flex-col gap-4 p-4 lg:gap-6 lg:p-0">
        <Link
          href="/attendance"
          className="flex items-center gap-3.5 rounded-[18px] bg-ink p-4 text-white lg:px-5 lg:py-4"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-control bg-brand text-white">
            <QrCode className="h-6 w-6" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-[#b8c2d3]">Đang mở phiên điểm danh · đóng lúc 14:15</span>
            <span className="mt-0.5 block truncate text-[15px] font-bold lg:text-base">Workshop thiết kế kiến trúc · P.302</span>
            <span className="mt-0.5 block text-xs text-[#9aa6b8] lg:hidden">Chạm để quét mã</span>
          </span>
          <span className={cn(buttonVariants({ variant: "outline", size: "sm" }), "hidden border-white/20 bg-white text-ink hover:bg-canvas lg:inline-flex")}>
            Điểm danh ngay
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-[#9aa6b8] lg:hidden" aria-hidden />
        </Link>

        <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[1.15fr_1fr] lg:items-start lg:gap-6">
          <section>
            <SectionTitle>Dịch vụ trong khuôn viên</SectionTitle>
            <div className="grid grid-cols-2 gap-2.5 lg:gap-3">
              {SERVICES.map(({ href, label, sub, Icon, cls }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex flex-col gap-3 rounded-card border border-line bg-white p-3.5 hover:border-line-strong lg:p-4"
                >
                  <span className={cn("flex h-10 w-10 items-center justify-center rounded-control", cls)}>
                    <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden />
                  </span>
                  <span>
                    <span className="block text-[14px] font-semibold">{label}</span>
                    <span className="mt-0.5 block text-xs text-muted">{sub}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section>
            <SectionTitle>Sắp tới của bạn</SectionTitle>
            <Card className="divide-y divide-[#eef1f4] p-0">
              {UTILITIES_UPCOMING.map((u) => (
                <Link key={u.title} href={u.href} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas/60">
                  <span className="flex w-10 shrink-0 flex-col items-center rounded-control bg-canvas py-1.5 text-center">
                    <span className="text-[10.5px] font-semibold text-muted">{u.dow}</span>
                    <span className="text-base font-bold leading-tight tabular-nums">{u.day}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold">{u.title}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted">{u.meta}</span>
                  </span>
                  <Badge tone={u.tone} className="shrink-0">
                    {u.badge}
                  </Badge>
                </Link>
              ))}
            </Card>
          </section>
        </div>
      </div>
    </MobileShell>
  );
}
