"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bell, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, MessageSquare, Monitor, QrCode, TriangleAlert } from "lucide-react";
import { IncidentCard } from "@/components/incident-card";
import { MobileShell } from "@/components/mobile/shell";
import { cn } from "@/lib/cn";
import { type ApiRoomDetail, api, apiMode } from "@/lib/api";
import { EQUIPMENT } from "@/lib/mock-data";
import { useApp } from "@/lib/store";
import type { Room } from "@/lib/types";

const TTL = 30;
const rowCls = "flex min-h-14 w-full items-center gap-3 border-b border-[#eef1f4] bg-white px-3.5 text-left text-sm font-medium";
const ic = (cls: string) => cn("flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px]", cls);

/** Phòng sau khi quét QR (Room.dc.html) */
export function RoomView({ room }: { room: Room }) {
  const all = useApp((s) => s.incidents);
  const unread = useApp((s) => s.notifications.filter((n) => n.unread).length);
  const [checkedIn, setCheckedIn] = useState(false);
  const [showEq, setShowEq] = useState(false);
  const [left, setLeft] = useState(24);
  // Lớp đang học và điểm danh thuộc mảng ngoài phạm vi (D07): chỉ trình diễn ở chế độ giả lập, chế độ API không hiện lớp giả
  const inClass = apiMode ? undefined : room.inClass;

  // Mã điểm danh động: đếm ngược và làm mới mỗi 30 giây (đồng hồ chỉ chạy sau khi mount)
  useEffect(() => {
    if (!inClass) return;
    const t = setInterval(() => setLeft((s) => (s <= 1 ? TTL : s - 1)), 1000);
    return () => clearInterval(t);
  }, [inClass]);

  // Chế độ API: thiết bị, loại phòng, sức chứa lấy từ GET /rooms/:slug (công khai) – quản lý thêm/sửa ở màn Cơ sở vật chất
  const live = useQuery({ queryKey: ["room", room.slug], queryFn: () => api<ApiRoomDetail>(`/rooms/${room.slug}`, { token: null }), enabled: apiMode });
  const equipment = apiMode ? (live.data?.equipment ?? []) : EQUIPMENT.filter((e) => e.roomCode === room.code);
  const capacity = apiMode ? live.data?.capacity : room.capacity;
  const kind = live.data?.kind ?? room.kind;
  const fixing = all.filter((i) => i.roomCode === room.code && i.equipmentCode && i.status !== "RESOLVED").length;
  const openHere = all.filter((i) => i.roomCode === room.code && i.status !== "RESOLVED");

  return (
    <MobileShell web={{ active: "scan", title: "Thông tin phòng", sub: apiMode ? "Báo sự cố và xem thiết bị của phòng vừa quét." : "Điểm danh, báo sự cố và xem thiết bị của phòng vừa quét.", back: "/scan", backLabel: "Quét QR phòng" }}>
      <div className="relative bg-ink px-5 pb-[72px] pt-4 text-white lg:rounded-[20px] lg:px-8 lg:pb-7 lg:pt-6">
        <div className="flex items-center justify-between lg:hidden">
          <Link href="/scan" aria-label="Quay lại" className="flex h-11 w-11 items-center justify-center rounded-control bg-white/10">
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </Link>
          <span className="flex items-center gap-2 text-[13px] font-semibold">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/dau-logo.png" alt="" width={22} height={22} className="h-[22px] w-[22px] object-contain" />
            </span>
            <span className="opacity-90">DAU Smart Campus</span>
          </span>
          <span className="w-11" />
        </div>
        <div className="mt-5 text-[13px] text-[#b8c2d3] lg:mt-0">Cơ sở chính · Tầng {room.floor}</div>
        <h1 className="mt-1 text-[34px] font-bold tracking-[-0.02em]">{/^P\.\d/.test(room.code) ? `Phòng ${room.code}` : room.code}</h1>
        <div className="mt-3 flex flex-wrap gap-2">
          {apiMode && kind ? <span className="rounded-full bg-white/[.12] px-2.5 py-[5px] text-xs">{kind}</span> : null}
          {capacity ? <span className="rounded-full bg-white/[.12] px-2.5 py-[5px] text-xs">Sức chứa: {capacity} sinh viên</span> : null}
          {inClass ? (
            <span className="rounded-full bg-success-soft px-2.5 py-[5px] text-xs font-semibold text-success-ink">● Đang có lớp học</span>
          ) : apiMode ? null : (
            <span className="rounded-full bg-white/[.12] px-2.5 py-[5px] text-xs">Phòng trống</span>
          )}
        </div>
      </div>

      {/* Từ 1024 px: thẻ lớp học và danh sách tác vụ thành hai cột */}
      <div className="contents lg:mt-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
      <div className="relative mx-4 -mt-[52px] rounded-[18px] lg:mx-0 lg:mt-0 lg:shadow-none border border-line bg-white p-4 shadow-[0_10px_24px_rgba(14,23,38,.08)]">
        {inClass ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-muted">Lớp đang diễn ra</div>
                <div className="mt-0.5 text-[15px] font-semibold">{inClass.title}</div>
                <div className="mt-0.5 text-[12.5px] text-muted">{inClass.time} · GV phụ trách</div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-xs text-muted">Mã hết hạn</div>
                <div className="text-lg font-bold tabular-nums text-brand" aria-live="off">
                  00:{String(left).padStart(2, "0")}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCheckedIn(true)}
              className={cn(
                "mt-3.5 flex h-[50px] w-full items-center justify-center gap-2 rounded-[14px] text-[15px] font-semibold text-white",
                checkedIn ? "bg-success" : "bg-brand",
              )}
            >
              <QrCode className="h-5 w-5" strokeWidth={1.8} aria-hidden />
              {checkedIn ? "Đã điểm danh lúc 14:03" : "Điểm danh buổi học"}
            </button>
            <p className="mt-2.5 text-[11.5px] leading-[1.45] text-muted">
              QR điểm danh động, làm mới mỗi 30 giây và gắn với tài khoản của bạn — ảnh chụp mã sẽ không dùng được.
            </p>
          </>
        ) : (
          <>
            <div className="text-xs text-muted">{apiMode ? "Thấy hư hỏng trong phòng? Vị trí được điền sẵn từ mã QR." : "Không có lớp học lúc này"}</div>
            <Link
              href={`/report/${room.slug}`}
              className="mt-3.5 flex h-[50px] w-full items-center justify-center gap-2 rounded-[14px] bg-accent text-[15px] font-semibold text-white"
            >
              <TriangleAlert className="h-5 w-5" strokeWidth={1.8} aria-hidden />
              Báo sự cố tại phòng này
            </Link>
          </>
        )}
      </div>

      <div className="mx-4 mb-6 mt-4 overflow-hidden rounded-[18px] border border-line lg:mx-0 lg:my-0">
        <Link href={`/report/${room.slug}`} className={rowCls}>
          <span className={ic("bg-accent-soft text-accent")}>
            <TriangleAlert className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
          </span>
          <span className="flex-1">Báo cáo sự cố</span>
          <ChevronRight className="h-4 w-4 text-subtle" aria-hidden />
        </Link>
        <Link href="/booking" className={rowCls}>
          <span className={ic("bg-brand-soft text-brand")}>
            <CalendarDays className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
          </span>
          <span className="flex-1">Lịch sử dụng phòng</span>
          <ChevronRight className="h-4 w-4 text-subtle" aria-hidden />
        </Link>
        <button type="button" aria-expanded={showEq} onClick={() => setShowEq((v) => !v)} className={rowCls}>
          <span className={ic("bg-[#e3f4ee] text-success")}>
            <Monitor className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
          </span>
          <span className="flex-1">Danh sách thiết bị</span>
          {fixing > 0 && <span className="text-xs font-semibold text-[#b45309]">{fixing} đang sửa</span>}
          <ChevronDown className={cn("h-4 w-4 text-subtle transition-transform", showEq && "rotate-180")} aria-hidden />
        </button>
        {showEq && (
          <ul className="border-b border-[#eef1f4] bg-canvas px-3.5 py-1">
            {equipment.length === 0 && <li className="py-2.5 text-[13px] text-muted">Chưa có thiết bị gắn QR trong phòng này.</li>}
            {equipment.map((e) => (
              <li key={e.code}>
                <Link href={`/report/${e.code}`} className="flex min-h-11 items-center gap-2 text-[13px]">
                  <span className="flex-1">
                    {e.name}
                    <span className="block text-[11.5px] text-muted">{e.code}</span>
                  </span>
                  {e.status !== "OK" ? (
                    <span className="text-xs font-semibold text-[#b45309]">{e.status === "BROKEN" ? "Đang sửa" : "Đang bảo trì"}</span>
                  ) : (
                    <span className="text-xs font-semibold text-brand">Báo hỏng</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href="/notifications" className={rowCls}>
          <span className={ic("bg-violet-soft text-violet")}>
            <Bell className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
          </span>
          <span className="flex-1">Thông báo phòng</span>
          {unread > 0 && <span className="rounded-full bg-accent px-[7px] py-0.5 text-[11px] font-bold text-white">{unread}</span>}
        </Link>
        <Link href="/messages" className={cn(rowCls, "border-b-0")}>
          <span className={ic("bg-[#f1f3f6] text-[#334155]")}>
            <MessageSquare className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
          </span>
          <span className="flex-1">Gửi phản hồi</span>
          <ChevronRight className="h-4 w-4 text-subtle" aria-hidden />
        </Link>
      </div>
      </div>

      {/* Bản web: sự cố đang mở trong phòng (canvas WebRoom); bản mobile xem ở mục Yêu cầu */}
      {openHere.length > 0 && (
        <section className="mt-6 hidden flex-col gap-2.5 lg:flex">
          <h2 className="text-[15px] font-bold">Sự cố đang mở trong phòng</h2>
          <div className="grid grid-cols-2 gap-4">
            {openHere.map((i) => (
              <IncidentCard key={i.id} incident={i} href={`/incidents/${i.id}`} />
            ))}
          </div>
        </section>
      )}
    </MobileShell>
  );
}
