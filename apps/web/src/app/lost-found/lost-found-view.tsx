"use client";

import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { FutureTag } from "@/components/future/future-tag";
import { PhotoPlaceholder } from "@/components/incident-bits";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { FOUND_ITEMS, LOST_STATE, SEEKING_ITEMS } from "@/lib/future-data";

export function LostFoundView() {
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState("");
  const list = (tab === 0 ? FOUND_ITEMS : SEEKING_ITEMS).filter((i) => !q || `${i.t} ${i.p}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <MobileShell>
      <PageHeader title="Đồ thất lạc" back="/home" right={<FutureTag className="mr-1" />} />
      <div className="flex flex-col gap-3 border-b border-line bg-white px-4 pb-3 pt-2">
        <div role="tablist" className="flex rounded-control bg-[#f1f3f6] p-1">
          {[`Nhặt được (${FOUND_ITEMS.length})`, `Đang tìm (${SEEKING_ITEMS.length})`].map((label, i) => (
            <button
              key={label}
              role="tab"
              type="button"
              aria-selected={tab === i}
              onClick={() => setTab(i)}
              className={cn("h-10 flex-1 rounded-[10px] text-[13px] font-semibold", tab === i ? "bg-white shadow-[0_1px_3px_rgba(14,23,38,.12)]" : "text-muted")}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="flex h-11 items-center gap-2 rounded-control bg-[#f1f3f6] px-3 text-muted">
          <Search size={18} aria-hidden />
          <span className="sr-only">Tìm đồ vật</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm đồ vật, địa điểm…"
            className="h-full flex-1 bg-transparent text-[13.5px] text-ink outline-none placeholder:text-muted"
          />
        </label>
      </div>

      <div className="flex-1 p-4">
        {list.length ? (
          <ul className="grid grid-cols-2 gap-3">
            {list.map((i) => {
              const st = LOST_STATE[i.s];
              return (
                <li key={i.t} className="overflow-hidden rounded-card border border-line bg-white">
                  <div className="relative">
                    <PhotoPlaceholder className="h-[104px] rounded-none" />
                    <Badge tone={st.tone} pill={false} className="absolute left-2 top-2">
                      {st.label}
                    </Badge>
                  </div>
                  <div className="p-2.5">
                    <div className="text-[13.5px] font-semibold leading-snug">{i.t}</div>
                    <div className="mt-0.5 text-xs text-muted">{i.p}</div>
                    <div className="mt-1 text-[11px] text-muted">{i.d}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="Không tìm thấy đồ vật" hint="Thử từ khoá khác hoặc đăng tin để mọi người cùng tìm." />
        )}
      </div>

      <div className="sticky bottom-0 border-t border-line bg-white px-4 pb-6 pt-3">
        <Button size="lg" className="w-full">
          <Plus size={18} aria-hidden />
          {tab === 0 ? "Đăng tin nhặt được đồ" : "Đăng tin tìm đồ"}
        </Button>
      </div>
    </MobileShell>
  );
}
