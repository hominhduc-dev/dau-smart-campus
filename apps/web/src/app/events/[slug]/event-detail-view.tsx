"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, CalendarPlus, ChevronLeft, MapPin, MessageCircle, Share2, Users } from "lucide-react";
import { MobileShell } from "@/components/mobile/shell";
import { QrCode } from "@/components/qr-code";
import { Button } from "@/components/ui/button";
import { apiMode, fetchEventDetail, loadSession, registerEvent, unregisterEvent } from "@/lib/api";
import type { CampusEvent } from "@/lib/future-data";
import { useQrBase } from "@/lib/qr";

export function EventDetailView({ slug, fallbackEvent }: { slug: string; fallbackEvent?: CampusEvent }) {
  const qc = useQueryClient();
  const [demoReg, setDemoReg] = useState(fallbackEvent?.state === "reg");
  const qrBase = useQrBase();

  const query = useQuery({
    queryKey: ["event", slug],
    queryFn: () => fetchEventDetail(slug),
    enabled: apiMode,
  });

  const regMut = useMutation({
    mutationFn: () => registerEvent(slug),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["event", slug] });
      void qc.invalidateQueries({ queryKey: ["events"] });
    },
  });

  const unregMut = useMutation({
    mutationFn: () => unregisterEvent(slug),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["event", slug] });
      void qc.invalidateQueries({ queryKey: ["events"] });
    },
  });

  const apiEv = query.data;
  const event = apiMode
    ? apiEv
      ? {
          slug: apiEv.slug,
          type: apiEv.type,
          org: apiEv.org,
          dateLong: apiEv.eventDate,
          time: apiEv.timeLabel,
          title: apiEv.title,
          place: apiEv.place,
          placeNote: apiEv.placeNote ?? undefined,
          registered: apiEv.registered,
          capacity: apiEv.capacity,
          desc: apiEv.description,
          isReg: apiEv.myStatus === "REGISTERED" || apiEv.myStatus === "CHECKED_IN",
          isWait: apiEv.myStatus === "WAITLIST",
        }
      : null
    : fallbackEvent
      ? {
          ...fallbackEvent,
          isReg: demoReg,
          isWait: false,
        }
      : null;

  if (!event) {
    return (
      <MobileShell className="bg-white">
        <div className="p-6 text-center text-sm text-muted">
          {query.isLoading ? "Đang tải sự kiện..." : "Không tìm thấy sự kiện."}
          <div className="mt-4">
            <Link href="/events" className="font-semibold text-brand">
              Quay lại danh sách
            </Link>
          </div>
        </div>
      </MobileShell>
    );
  }

  const reg = event.isReg;
  const count = apiMode
    ? event.registered
    : event.registered + (demoReg && fallbackEvent?.state !== "reg" ? 1 : 0) - (!demoReg && fallbackEvent?.state === "reg" ? 1 : 0);
  const full = count >= event.capacity && !reg;
  const userId = apiMode ? (loadSession()?.user.id ?? "u-sv1") : "u-sv1";

  return (
    <MobileShell
      web={{ active: "utilities", title: event.title, sub: `${event.type} · ${event.org}`, back: "/events", backLabel: "Sự kiện" }}
      className="bg-white lg:bg-canvas"
    >
      <div className="relative bg-brand-ink px-5 pb-6 pt-4 text-white lg:hidden">
        <span
          aria-hidden
          className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgb(255_255_255/.06)_0_1px,transparent_1px_22px),repeating-linear-gradient(90deg,rgb(255_255_255/.06)_0_1px,transparent_1px_22px)]"
        />
        <div className="relative flex justify-between">
          <Link href="/events" aria-label="Quay lại" className="flex h-11 w-11 items-center justify-center rounded-control bg-white/[.12]">
            <ChevronLeft size={20} aria-hidden />
          </Link>
          <button type="button" aria-label="Chia sẻ" className="flex h-11 w-11 items-center justify-center rounded-control bg-white/[.12]">
            <Share2 size={18} aria-hidden />
          </button>
        </div>
        <div className="relative mt-4 text-xs font-semibold uppercase text-[#bfdbfe]">
          {event.type} · {event.org}
        </div>
        <h1 className="relative mt-1.5 text-2xl font-bold leading-tight">{event.title}</h1>
      </div>

      <div className="flex-1 px-5 pb-4">
        <div className="flex min-h-[60px] items-center gap-3 border-b border-[#eef1f4] py-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-control bg-brand-soft text-brand">
            <CalendarClock size={19} aria-hidden />
          </span>
          <div>
            <b className="text-sm">{event.dateLong}</b>
            <div className="text-xs text-muted">{event.time}</div>
          </div>
        </div>
        <div className="flex min-h-[60px] items-center gap-3 border-b border-[#eef1f4] py-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-control bg-brand-soft text-brand">
            <MapPin size={19} aria-hidden />
          </span>
          <div className="flex-1">
            <b className="text-sm">{event.place}</b>
            {event.placeNote && <div className="text-xs text-accent-ink">{event.placeNote}</div>}
          </div>
          {event.placeNote && (
            <Link href="/map" className="text-xs font-semibold text-brand">
              Xem sơ đồ
            </Link>
          )}
        </div>
        <div className="flex min-h-[60px] items-center gap-3 border-b border-[#eef1f4] py-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-control bg-brand-soft text-brand">
            <Users size={19} aria-hidden />
          </span>
          <div className="flex-1">
            <b className="text-sm">
              {count} / {event.capacity} đã đăng ký
            </b>
            <div className="mt-1.5 h-1 rounded-full bg-[#eef1f4]">
              <div className="h-1 rounded-full bg-brand" style={{ width: `${Math.min(100, Math.round((count / Math.max(1, event.capacity)) * 100))}%` }} />
            </div>
          </div>
        </div>
        <p className="mt-3 text-[13.5px] leading-relaxed text-[#334155]">{event.desc}</p>

        {reg && (
          <div className="mt-3.5 flex items-center gap-3 rounded-card border-[1.5px] border-dashed border-brand/40 bg-brand-soft/50 p-3">
            <QrCode value={`${qrBase}/ve/${event.slug}/${userId}`} size={64} className="shrink-0 rounded-md" />
            <div className="flex-1">
              <div className="text-[13.5px] font-bold">Vé check-in của bạn</div>
              <div className="mt-0.5 text-xs text-muted">Đưa mã cho BTC quét tại cửa · Nhắc lịch trước 30 phút</div>
            </div>
          </div>
        )}
        <Link href="/messages" className="mt-3 flex min-h-11 items-center gap-2.5 text-[13px] font-semibold text-brand">
          <MessageCircle size={18} aria-hidden />
          Nhóm chat sự kiện · {count + 1} thành viên
        </Link>
      </div>

      <div className="sticky bottom-0 flex gap-2.5 border-t border-line bg-white px-4 pb-6 pt-3">
        <Button variant="outline" size="lg" aria-label="Thêm vào lịch" className="w-[52px] px-0">
          <CalendarPlus size={20} aria-hidden />
        </Button>
        {reg || event.isWait ? (
          <Button
            variant="outline"
            size="lg"
            className="flex-1 border-danger/40 text-danger"
            disabled={unregMut.isPending}
            onClick={() => (apiMode ? unregMut.mutate() : setDemoReg(false))}
          >
            {event.isWait ? "Rời danh sách chờ" : "Huỷ đăng ký"}
          </Button>
        ) : (
          <Button
            size="lg"
            className="flex-1"
            disabled={regMut.isPending}
            onClick={() => (apiMode ? regMut.mutate() : setDemoReg(true))}
          >
            {full ? "Vào danh sách chờ" : "Đăng ký tham gia"}
          </Button>
        )}
      </div>
    </MobileShell>
  );
}
