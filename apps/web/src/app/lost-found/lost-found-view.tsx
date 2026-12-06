"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { PhotoPlaceholder } from "@/components/incident-bits";
import { MobileShell, PageHeader, TabBar } from "@/components/mobile/shell";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { apiMode } from "@/lib/api";
import { campusApi } from "@/lib/campus-api";
import { cn } from "@/lib/cn";
import { FOUND_ITEMS, LOST_STATE, SEEKING_ITEMS } from "@/lib/future-data";

export function LostFoundView() {
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState("");
  const [claimed, setClaimed] = useState<Record<string, boolean>>({});
  const { data: remoteItems } = useQuery({
    queryKey: ["campus-lost-found"],
    queryFn: campusApi.lostFound,
    enabled: apiMode,
  });
  const foundSource =
    apiMode && remoteItems
      ? remoteItems.filter((i) => i.kind === "found").map((i) => ({ t: i.title, p: i.place, d: i.dateLabel, s: i.status }))
      : FOUND_ITEMS;
  const seekingSource =
    apiMode && remoteItems
      ? remoteItems.filter((i) => i.kind === "lost").map((i) => ({ t: i.title, p: i.place, d: i.dateLabel, s: i.status }))
      : SEEKING_ITEMS;
  const list = (tab === 0 ? foundSource : seekingSource).filter((i) => !q || `${i.t} ${i.p}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <MobileShell
      nav={<TabBar active="home" />}
      web={{
        active: "utilities",
        title: "Đồ thất lạc",
        sub: "Đồ nhặt được giữ tại Phòng Công tác sinh viên, tầng 1",
        back: "/utilities",
        backLabel: "Tiện ích",
      }}
    >
      <PageHeader title="Đồ thất lạc" back="/home" />
      <div className="flex flex-col gap-3 border-b border-line bg-white px-4 pb-3 pt-2 lg:flex-row lg:items-center lg:border-b-0 lg:bg-transparent lg:px-0 lg:pb-4 lg:pt-0">
        <div role="tablist" className="flex rounded-control bg-[#f1f3f6] p-1 lg:w-[280px] lg:bg-white lg:border lg:border-line">
          {[`Nhặt được (${foundSource.length})`, `Đang tìm (${seekingSource.length})`].map((label, i) => (
            <button
              key={label}
              role="tab"
              type="button"
              aria-selected={tab === i}
              onClick={() => setTab(i)}
              className={cn(
                "h-10 flex-1 rounded-[10px] text-[13px] font-semibold",
                tab === i ? "bg-white shadow-[0_1px_3px_rgba(14,23,38,.12)] lg:bg-canvas" : "text-muted",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="flex h-11 items-center gap-2 rounded-control bg-[#f1f3f6] px-3 text-muted lg:flex-1 lg:border lg:border-line lg:bg-white">
          <Search size={18} aria-hidden />
          <span className="sr-only">Tìm đồ vật</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm đồ vật, địa điểm…"
            className="h-full flex-1 bg-transparent text-[13.5px] text-ink outline-none placeholder:text-muted"
          />
        </label>
        <Button className="hidden lg:inline-flex">
          <Plus size={18} aria-hidden />
          {tab === 0 ? "Đăng tin nhặt được đồ" : "Đăng tin tìm đồ"}
        </Button>
      </div>

      <div className="flex-1 p-4 lg:p-0">
        {list.length ? (
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {list.map((i) => {
              const st = LOST_STATE[i.s];
              const isClaimed = claimed[i.t];
              return (
                <li key={i.t} className="flex flex-col overflow-hidden rounded-card border border-line bg-white">
                  <div className="relative">
                    <PhotoPlaceholder className="h-[104px] rounded-none lg:h-[120px]" />
                    <Badge tone={st.tone} pill={false} className="absolute left-2 top-2 lg:static lg:mx-3 lg:mt-3 lg:inline-flex">
                      {st.label}
                    </Badge>
                  </div>
                  <div className="flex flex-1 flex-col p-2.5 lg:p-3">
                    <div className="text-[13.5px] font-semibold leading-snug">{i.t}</div>
                    <div className="mt-0.5 text-xs text-muted">{i.p}</div>
                    <div className="mt-1 text-[11px] text-muted">{i.d}</div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isClaimed}
                      onClick={() => setClaimed((prev) => ({ ...prev, [i.t]: true }))}
                      className="mt-3 hidden w-full lg:inline-flex"
                    >
                      {isClaimed ? "Đã gửi xác nhận" : i.s === "keep" ? "Đây là đồ của tôi" : "Xem chi tiết"}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="Không tìm thấy đồ vật" hint="Thử từ khoá khác hoặc đăng tin để mọi người cùng tìm." />
        )}
      </div>

      <div className="sticky bottom-0 border-t border-line bg-white px-4 pb-6 pt-3 lg:hidden">
        <Button size="lg" className="w-full">
          <Plus size={18} aria-hidden />
          {tab === 0 ? "Đăng tin nhặt được đồ" : "Đăng tin tìm đồ"}
        </Button>
      </div>
    </MobileShell>
  );
}
