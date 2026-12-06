"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { MessageCircle, Sparkles } from "lucide-react";
import { MobileShell, PageHeader, TabBar } from "@/components/mobile/shell";
import { QrCode } from "@/components/qr-code";
import { Button } from "@/components/ui/button";
import { Badge, Card, ChipGroup } from "@/components/ui/primitives";
import { apiMode, fetchEvents, registerEvent, unregisterEvent } from "@/lib/api";
import { cn } from "@/lib/cn";
import { EVENTS, EVENT_STATE } from "@/lib/future-data";
import { useQrBase } from "@/lib/qr";
import { useApp } from "@/lib/store";

const CATS = ["Tất cả", "Workshop", "Triển lãm", "Hội thảo", "Cuộc thi"] as const;

export function EventsView() {
  const qc = useQueryClient();
  const userId = useApp((s) => s.userId);
  const [cat, setCat] = useState<(typeof CATS)[number]>("Tất cả");
  const [selSlug, setSelSlug] = useState(EVENTS[0].slug);
  const [demoRegMap, setDemoRegMap] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(EVENTS.map((e) => [e.slug, e.state === "reg"])),
  );
  const qrBase = useQrBase();

  const query = useQuery({ queryKey: ["events"], queryFn: fetchEvents, enabled: apiMode });

  const regMut = useMutation({
    mutationFn: ({ slug, registered }: { slug: string; registered: boolean }) => (registered ? unregisterEvent(slug) : registerEvent(slug)),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["events"] }),
  });

  const items = apiMode
    ? (query.data ?? []).map((e) => ({
        slug: e.slug,
        type: e.type,
        org: e.org,
        day: e.eventDate.slice(8, 10),
        month: e.eventDate.slice(5, 7),
        date: `${e.eventDate.slice(8, 10)}/${e.eventDate.slice(5, 7)}`,
        dateLong: e.eventDate,
        time: e.timeLabel,
        title: e.title,
        place: e.place,
        placeNote: e.placeNote,
        registered: e.registered,
        capacity: e.capacity,
        state: e.state,
        desc: e.description,
      }))
    : EVENTS.map((e) => ({
        ...e,
        month: "12",
        state: demoRegMap[e.slug] ? ("reg" as const) : e.state === "wait" ? ("wait" as const) : ("open" as const),
      }));

  const list = items.filter((e) => cat === "Tất cả" || e.type === cat);
  const featured = items[1] ?? items[0];
  const selected = list.find((e) => e.slug === selSlug) ?? list[0] ?? items[0];
  const isReg = selected ? (apiMode ? selected.state === "reg" : (demoRegMap[selected.slug] ?? false)) : false;
  const totalReg = items.filter((e) => e.state === "reg").length;

  return (
    <MobileShell
      nav={<TabBar active="home" />}
      web={{
        active: "utilities",
        title: "Sự kiện",
        sub: `Đã đăng ký: ${totalReg} sự kiện`,
        back: "/utilities",
        backLabel: "Tiện ích",
      }}
    >
      <PageHeader title="Sự kiện" back="/home" right={<span className="pr-2 text-xs text-muted">Đã đăng ký: {totalReg}</span>} />
      <div className="border-b border-line bg-white px-4 pb-3 lg:border-b-0 lg:bg-transparent lg:px-0 lg:pb-4">
        <ChipGroup options={CATS} value={cat} onChange={setCat} />
      </div>

      <div className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-start lg:gap-6 lg:p-0">
        <div className="flex flex-col gap-3">
          {featured && (
            <Link href={`/events/${featured.slug}`} className="relative block overflow-hidden rounded-[18px] bg-brand-ink p-4 text-white lg:hidden">
              <span
                aria-hidden
                className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgb(255_255_255/.06)_0_1px,transparent_1px_20px),repeating-linear-gradient(90deg,rgb(255_255_255/.06)_0_1px,transparent_1px_20px)]"
              />
              <span className="relative flex items-center gap-1.5 text-[11.5px] font-semibold text-[#bfdbfe]">
                <Sparkles size={14} aria-hidden />
                AI gợi ý theo khoa của bạn
              </span>
              <span className="relative mt-2 block text-lg font-bold leading-snug">{featured.title}</span>
              <span className="relative mt-1 block text-[12.5px] text-[#dbeafe]">
                {featured.date} · {featured.place.split(" · ")[0]} · {featured.registered}/{featured.capacity} chỗ
              </span>
            </Link>
          )}

          {list.map((e) => {
            const st = EVENT_STATE[e.state];
            const full = e.registered >= e.capacity;
            const active = selected?.slug === e.slug;
            return (
              <div key={e.slug}>
                <Link href={`/events/${e.slug}`} className="flex items-center gap-3 rounded-card border border-line bg-white p-3 lg:hidden">
                  <span
                    className={cn(
                      "flex h-[58px] w-[52px] shrink-0 flex-col items-center justify-center rounded-control",
                      e.state === "reg" ? "bg-brand text-white" : "bg-brand-soft text-brand",
                    )}
                  >
                    <span className="text-[11px] font-semibold">TH {e.month}</span>
                    <span className="text-xl font-bold leading-tight">{e.day}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11.5px] text-muted">{e.type}</span>
                    <span className="mt-px block text-sm font-semibold leading-snug">{e.title}</span>
                    <span className="mt-0.5 block text-xs text-muted">
                      {e.time} · {e.place.split(" · ")[0]}
                    </span>
                    <span className="mt-2 block h-1 rounded-full bg-[#eef1f4]">
                      <span
                        className={cn("block h-1 rounded-full", full ? "bg-accent" : "bg-brand")}
                        style={{ width: `${Math.min(100, Math.round((e.registered / Math.max(1, e.capacity)) * 100))}%` }}
                      />
                    </span>
                  </span>
                  <Badge tone={st.tone} className="self-start">
                    {st.label}
                  </Badge>
                </Link>

                <button
                  type="button"
                  onClick={() => setSelSlug(e.slug)}
                  className={cn(
                    "hidden w-full items-center gap-3 rounded-card bg-white p-3.5 text-left lg:flex",
                    active ? "border-2 border-violet" : "border border-line hover:border-line-strong",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-[58px] w-[52px] shrink-0 flex-col items-center justify-center rounded-control",
                      active ? "bg-violet text-white" : "bg-violet-soft text-violet",
                    )}
                  >
                    <span className="text-[11px] font-semibold">TH {e.month}</span>
                    <span className="text-xl font-bold leading-tight">{e.day}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11.5px] text-muted">{e.type}</span>
                    <span className="mt-px block text-sm font-semibold leading-snug">{e.title}</span>
                    <span className="mt-0.5 block text-xs text-muted">
                      {e.place.split(" · ")[0]}
                      {e.placeNote ? ` (${e.placeNote})` : ""}
                    </span>
                  </span>
                  <Badge tone={e.state === "reg" ? "success" : st.tone}>{st.label}</Badge>
                </button>
              </div>
            );
          })}
        </div>

        {selected && (
          <Card className="hidden flex-col gap-4 p-5 lg:flex">
            <div>
              <div className="text-xs font-semibold uppercase text-violet">
                {selected.type} · {selected.org}
              </div>
              <h2 className="mt-1 text-xl font-bold">{selected.title}</h2>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-control bg-canvas p-3">
                <div className="text-[11.5px] text-muted">Thời gian</div>
                <div className="mt-0.5 text-[13px] font-semibold">
                  {selected.date} · {selected.time}
                </div>
              </div>
              <div className="rounded-control bg-canvas p-3">
                <div className="text-[11.5px] text-muted">Địa điểm</div>
                <div className="mt-0.5 text-[13px] font-semibold">
                  {selected.place.split(" · ")[0]}
                  {selected.placeNote ? ` (${selected.placeNote})` : ""}
                </div>
              </div>
            </div>

            <div className="rounded-control bg-canvas p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted">Đăng ký</span>
                <span className="font-bold tabular-nums">
                  {selected.registered}/{selected.capacity}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-white">
                <div
                  className="h-1.5 rounded-full bg-violet"
                  style={{ width: `${Math.min(100, Math.round((selected.registered / Math.max(1, selected.capacity)) * 100))}%` }}
                />
              </div>
            </div>

            <p className="text-[13.5px] leading-relaxed text-[#334155]">{selected.desc}</p>

            {isReg && (
              <div className="flex items-center gap-3 rounded-card border border-dashed border-violet/40 bg-violet-soft/40 p-3">
                <QrCode value={`${qrBase}/ve/${selected.slug}/${userId}`} size={58} className="shrink-0 rounded-md" />
                <div>
                  <div className="text-[13.5px] font-bold">Vé check-in của bạn</div>
                  <div className="mt-0.5 text-xs text-muted">Đưa mã cho ban tổ chức quét tại cửa. Nhắc lịch trước 30 phút.</div>
                </div>
              </div>
            )}

            <div className="flex gap-2.5">
              <Button
                variant="outline"
                className={cn("flex-1", isReg && "border-danger/40 text-danger")}
                disabled={regMut.isPending}
                onClick={() => {
                  if (apiMode) regMut.mutate({ slug: selected.slug, registered: isReg });
                  else setDemoRegMap((prev) => ({ ...prev, [selected.slug]: !isReg }));
                }}
              >
                {isReg ? "Huỷ đăng ký" : "Đăng ký tham gia"}
              </Button>
              <Link
                href={`/events/${selected.slug}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line bg-white px-4 text-[13.5px] font-semibold hover:bg-canvas"
              >
                <MessageCircle className="h-4 w-4" aria-hidden />
                Chi tiết sự kiện
              </Link>
            </div>
          </Card>
        )}
      </div>
    </MobileShell>
  );
}
