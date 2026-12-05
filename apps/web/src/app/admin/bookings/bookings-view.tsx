"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AdminShell, Panel } from "@/components/admin/shell";
import { FutureTag } from "@/components/future/future-tag";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { BOOKING_LANES, BOOKING_REQUESTS, type LaneKind } from "@/lib/future-data";

const H0 = 7;
const H1 = 18;
const HOURS = Array.from({ length: H1 - H0 }, (_, i) => `${H0 + i}:00`);
const BLOCK_CLS: Record<LaneKind, string> = {
  ok: "bg-brand text-white",
  pending: "bg-[#fde68a] text-accent-ink",
  locked: "border border-dashed border-subtle bg-[#f1f3f6] text-muted",
};

export function BookingsView() {
  const [dec, setDec] = useState<Record<string, "ok" | "no">>({});
  const pending = BOOKING_REQUESTS.filter((r) => !dec[r.id]).length;

  return (
    <AdminShell
      active="bookings"
      title="Duyệt đặt phòng & tài nguyên"
      subtitle={
        <>
          Thứ 7, 05/12/2026 · Trùng lịch được chặn bằng transaction ở tầng cơ sở dữ liệu <FutureTag className="ml-1 align-middle" />
        </>
      }
      actions={
        <>
          <Button variant="outline" size="icon" aria-label="Ngày trước">
            <ChevronLeft size={18} aria-hidden />
          </Button>
          <Button variant="outline">Hôm nay</Button>
          <Button variant="outline" size="icon" aria-label="Ngày sau">
            <ChevronRight size={18} aria-hidden />
          </Button>
        </>
      }
    >
      <section className="overflow-x-auto rounded-card border border-line bg-white p-4">
        <div className="min-w-[860px]">
          <div className="ml-[150px] flex border-b border-line pb-1.5">
            {HOURS.map((h) => (
              <span key={h} className="flex-1 text-[11px] text-muted">
                {h}
              </span>
            ))}
          </div>
          {BOOKING_LANES.map((l) => (
            <div key={l.n} className="flex items-center border-b border-[#eef1f4] py-2">
              <div className="w-[150px] shrink-0 text-[13px] font-semibold">
                {l.n}
                <div className="text-[11.5px] font-normal text-muted">{l.sub}</div>
              </div>
              <div className="relative h-10 flex-1">
                {HOURS.map((h, i) => (
                  <span key={h} aria-hidden className="absolute inset-y-0 border-l border-[#eef1f4]" style={{ left: `${(i / HOURS.length) * 100}%` }} />
                ))}
                {l.blocks.map(([a, b, t, k, id]) => {
                  const d = id ? dec[id] : undefined;
                  if (d === "no") return null;
                  return (
                    <div
                      key={t}
                      className={cn("absolute inset-y-1 truncate rounded-lg px-2 py-1.5 text-[11.5px] font-semibold", BLOCK_CLS[d === "ok" ? "ok" : k])}
                      style={{ left: `${((a - H0) / (H1 - H0)) * 100}%`, width: `${((b - a) / (H1 - H0)) * 100}%` }}
                      title={t}
                    >
                      {t}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
            {(
              [
                ["ok", "Đã duyệt"],
                ["pending", "Chờ duyệt"],
                ["locked", "Khoá do bảo trì / sự cố"],
              ] as const
            ).map(([k, l]) => (
              <span key={k} className="flex items-center gap-1.5">
                <span className={cn("h-3 w-5 rounded", BLOCK_CLS[k])} />
                {l}
              </span>
            ))}
          </div>
        </div>
      </section>

      <Panel title={`Yêu cầu chờ duyệt (${pending})`}>
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(250px,1fr))]">
          {BOOKING_REQUESTS.map((r) => {
            const d = dec[r.id];
            return (
              <div key={r.id} className="flex flex-col gap-1.5 rounded-control border border-line p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold">{r.id}</span>
                  <Badge tone={r.via === "Trợ lý AI" ? "violet" : "neutral"} pill={false} className="text-[10.5px]">
                    {r.via}
                  </Badge>
                </div>
                <div className="text-sm font-semibold">
                  {r.res} · {r.time}
                </div>
                <div className="text-[12.5px] text-muted">
                  {r.who} · {r.purpose}
                </div>
                <div className={cn("text-xs", r.ok ? "text-success" : "font-semibold text-danger")}>{r.check}</div>
                {d ? (
                  <div className={cn("mt-1 rounded-lg px-2.5 py-2 text-xs font-semibold", d === "ok" ? "bg-success-soft text-success-ink" : "bg-[#f1f3f6] text-[#334155]")}>
                    {d === "ok" ? "Đã duyệt · đã gửi thông báo" : "Đã từ chối · đã gửi lý do"}
                  </div>
                ) : (
                  <div className="mt-1 flex gap-2">
                    <Button size="sm" className="flex-1" disabled={!r.ok} onClick={() => setDec({ ...dec, [r.id]: "ok" })}>
                      Duyệt
                    </Button>
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => setDec({ ...dec, [r.id]: "no" })}>
                      Từ chối
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Panel>
    </AdminShell>
  );
}
