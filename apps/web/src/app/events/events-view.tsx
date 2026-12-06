"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { Badge, ChipGroup } from "@/components/ui/primitives";
import { apiMode, fetchEvents } from "@/lib/api";
import { cn } from "@/lib/cn";
import { EVENTS, EVENT_STATE } from "@/lib/future-data";

const CATS = ["Tất cả", "Workshop", "Triển lãm", "Hội thảo", "Cuộc thi"] as const;

export function EventsView() {
  const [cat, setCat] = useState<(typeof CATS)[number]>("Tất cả");
  const query = useQuery({ queryKey: ["events"], queryFn: fetchEvents, enabled: apiMode });

  const items = apiMode
    ? (query.data ?? []).map((e) => ({
        slug: e.slug,
        type: e.type,
        day: e.eventDate.slice(8, 10),
        month: e.eventDate.slice(5, 7),
        date: `${e.eventDate.slice(8, 10)}/${e.eventDate.slice(5, 7)}`,
        time: e.timeLabel,
        title: e.title,
        place: e.place,
        registered: e.registered,
        capacity: e.capacity,
        state: e.state,
      }))
    : EVENTS.map((e) => ({ ...e, month: "12" }));

  const list = items.filter((e) => cat === "Tất cả" || e.type === cat);
  const featured = items[1] ?? items[0];

  return (
    <MobileShell>
      <PageHeader
        title="Sự kiện"
        back="/home"
        right={<span className="pr-2 text-xs text-muted">Đã đăng ký: {items.filter((e) => e.state === "reg").length}</span>}
      />
      <div className="border-b border-line bg-white px-4 pb-3">
        <ChipGroup options={CATS} value={cat} onChange={setCat} />
      </div>
      <div className="flex flex-col gap-3 p-4">
        {featured && (
          <Link href={`/events/${featured.slug}`} className="relative block overflow-hidden rounded-[18px] bg-brand-ink p-4 text-white">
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
          return (
            <Link key={e.slug} href={`/events/${e.slug}`} className="flex items-center gap-3 rounded-card border border-line bg-white p-3">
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
          );
        })}
      </div>
    </MobileShell>
  );
}
