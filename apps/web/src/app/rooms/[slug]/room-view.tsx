"use client";

import Link from "next/link";
import { AlertTriangle, ChevronLeft, ChevronRight, Map as MapIcon, Wrench } from "lucide-react";
import { MobileShell } from "@/components/mobile/shell";
import { StatusBadge } from "@/components/incident-bits";
import { Badge } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { EQUIPMENT } from "@/lib/mock-data";
import { useApp } from "@/lib/store";
import type { Room } from "@/lib/types";

export function RoomView({ room }: { room: Room }) {
  const all = useApp((s) => s.incidents);
  const incidents = all.filter((i) => i.roomCode === room.code && i.status !== "RESOLVED");
  const equipment = EQUIPMENT.filter((e) => e.roomCode === room.code);

  return (
    <MobileShell>
      <div className="bg-ink px-5 pb-16 pt-4 text-white">
        <div className="flex items-center justify-between">
          <Link href="/scan" aria-label="Quay lại" className="flex h-11 w-11 items-center justify-center rounded-control bg-white/10">
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <span className="flex items-center gap-2 text-[13px] font-semibold">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/dau-logo.png" alt="" width={22} height={22} className="h-[22px] w-[22px] object-contain" />
            </span>
            DAU Smart Campus
          </span>
          <span className="w-11" />
        </div>
        <div className="mt-5 text-[13px] text-[#b8c2d3]">
          Tầng {room.floor} · {room.block} · {room.side}
        </div>
        <h1 className="mt-1 text-[32px] font-bold tracking-tight">{room.code}</h1>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs">{room.kind}{room.capacity ? ` · ${room.capacity} chỗ` : ""}</span>
          {room.inClass ? (
            <span className="rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success-ink">● Đang có lớp</span>
          ) : (
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs">Đang trống</span>
          )}
        </div>
      </div>

      <div className="relative -mt-11 mx-4 rounded-[18px] border border-line bg-white p-4 shadow-[0_10px_24px_rgba(14,23,38,.08)]">
        {room.inClass && (
          <div className="mb-3">
            <div className="text-xs text-muted">Lớp đang diễn ra</div>
            <div className="text-[15px] font-semibold">{room.inClass.title}</div>
            <div className="text-[12.5px] text-muted">{room.inClass.time}</div>
          </div>
        )}
        <Link href={`/report/${room.slug}`} className={buttonVariants({ variant: "accent", size: "lg", className: "w-full" })}>
          <AlertTriangle className="h-5 w-5" /> Báo sự cố tại phòng này
        </Link>
        <Link href="/map" className="mt-2 flex min-h-11 items-center justify-center gap-2 text-[13px] font-semibold text-brand">
          <MapIcon className="h-4 w-4" /> Xem vị trí trên sơ đồ toà nhà
        </Link>
      </div>

      {incidents.length > 0 && (
        <section className="mx-4 mt-4">
          <h2 className="mb-2 text-[13px] font-semibold text-muted">SỰ CỐ ĐANG XỬ LÝ TẠI PHÒNG</h2>
          <div className="flex flex-col gap-2">
            {incidents.map((i) => (
              <Link key={i.id} href={`/incidents/${i.id}`} className="flex items-center gap-3 rounded-[14px] border border-line bg-white px-3.5 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-muted">#{i.id}</span>
                  <span className="block truncate text-sm font-semibold">{i.title}</span>
                </span>
                <StatusBadge s={i.status} />
              </Link>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Nếu bạn gặp đúng sự cố này, mở để theo dõi thay vì báo mới – hệ thống cũng tự gộp báo cáo trùng.</p>
        </section>
      )}

      <section className="mx-4 mb-8 mt-4">
        <h2 className="mb-2 text-[13px] font-semibold text-muted">THIẾT BỊ TRONG PHÒNG</h2>
        {equipment.length === 0 ? (
          <p className="rounded-[14px] border border-dashed border-line-strong p-4 text-center text-[13px] text-muted">Chưa có thiết bị được gắn QR trong phòng này.</p>
        ) : (
          <div className="overflow-hidden rounded-[16px] border border-line bg-white">
            {equipment.map((e) => (
              <Link key={e.code} href={`/report/${e.code}`} className="flex min-h-14 items-center gap-3 border-b border-[#eef1f4] px-3.5 last:border-b-0">
                <span className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-[#e3f4ee] text-success">
                  <Wrench className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{e.name}</span>
                  <span className="block text-[11.5px] text-muted">{e.code}</span>
                </span>
                {e.status === "BROKEN" ? <Badge tone="warn">Đang sửa</Badge> : <ChevronRight className="h-4 w-4 text-subtle" />}
              </Link>
            ))}
          </div>
        )}
      </section>
    </MobileShell>
  );
}
