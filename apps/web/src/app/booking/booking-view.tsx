"use client";

import { useState } from "react";
import { CheckCircle2, DoorOpen, Monitor, Printer, TriangleAlert } from "lucide-react";
import { FutureTag } from "@/components/future/future-tag";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { Button } from "@/components/ui/button";
import { Badge, ChipGroup } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { RESOURCES, RESOURCE_STATE, SLOTS, TAKEN_SLOTS } from "@/lib/future-data";

const DAYS = [
  ["T5", 3],
  ["T6", 4],
  ["T7", 5],
  ["CN", 6],
  ["T2", 7],
  ["T3", 8],
  ["T4", 9],
] as const;
const KINDS = ["Tất cả", "Studio", "Phòng học", "Phòng máy", "Thiết bị"] as const;
const ICON = { Studio: DoorOpen, "Phòng học": DoorOpen, "Phòng máy": Monitor, "Thiết bị": Printer };
const ICON_BG = { free: "bg-success-soft text-success", busy: "bg-brand-soft text-brand", fix: "bg-warn-soft text-accent-ink" };

export function BookingView() {
  const [day, setDay] = useState(5);
  const [kind, setKind] = useState<(typeof KINDS)[number]>("Tất cả");
  const [sel, setSel] = useState(RESOURCES[0].name);
  const [slot, setSlot] = useState("14:00");
  const [sent, setSent] = useState(false);
  const list = RESOURCES.filter((r) => kind === "Tất cả" || r.kind === kind);

  return (
    <MobileShell>
      <PageHeader title="Đặt phòng & tài nguyên" back="/home" />
      <div className="flex flex-col gap-3 border-b border-line bg-white px-4 pb-3 pt-2">
        <div className="flex gap-1.5" role="group" aria-label="Chọn ngày">
          {DAYS.map(([dow, n]) => (
            <button
              key={n}
              type="button"
              aria-pressed={n === day}
              onClick={() => {
                setDay(n);
                setSent(false);
              }}
              className={cn("flex h-14 flex-1 flex-col items-center justify-center rounded-control", n === day ? "bg-brand text-white" : "bg-canvas")}
            >
              <span className="text-[11px] opacity-80">{dow}</span>
              <span className="text-base font-bold">{String(n).padStart(2, "0")}</span>
            </button>
          ))}
        </div>
        <ChipGroup options={KINDS} value={kind} onChange={setKind} />
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <FutureTag className="self-start" />
        {list.map((r) => {
          const st = RESOURCE_STATE[r.state];
          const Icon = ICON[r.kind];
          const on = r.name === sel;
          return (
            <button
              key={r.name}
              type="button"
              disabled={r.state !== "free"}
              aria-pressed={on}
              onClick={() => {
                setSel(r.name);
                setSent(false);
              }}
              className={cn(
                "flex items-center gap-3 rounded-card bg-white p-3 text-left disabled:cursor-not-allowed",
                on ? "border-2 border-brand" : "border border-line",
              )}
            >
              <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-control", ICON_BG[r.state])}>
                <Icon size={20} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{r.name}</span>
                <span className="block text-xs text-muted">{r.meta}</span>
              </span>
              <Badge tone={st.tone}>{st.label}</Badge>
            </button>
          );
        })}
        <div className="flex items-start gap-2.5 rounded-control border border-[#f8d9a8] bg-warn-soft p-3 text-[12.5px] leading-relaxed text-accent-ink">
          <TriangleAlert size={17} className="mt-px shrink-0" aria-hidden />
          <span>
            Máy in 3D số 02 tự khoá đặt lịch vì có sự cố <b>#SC-0121</b> đang xử lý.
          </span>
        </div>
      </div>

      <div className="sticky bottom-0 rounded-t-[22px] border-t border-line bg-white px-4 pb-6 pt-4 shadow-[0_-8px_24px_rgba(14,23,38,.06)]">
        <div className="mb-3 flex items-baseline justify-between">
          <div className="text-[15px] font-bold">{sel}</div>
          <div className="text-xs text-muted">Chọn khung giờ · {String(day).padStart(2, "0")}/12</div>
        </div>
        <div className="mb-3.5 grid grid-cols-4 gap-2">
          {SLOTS.map((t) => {
            const off = TAKEN_SLOTS.includes(t);
            return (
              <button
                key={t}
                type="button"
                disabled={off}
                aria-pressed={t === slot}
                onClick={() => {
                  setSlot(t);
                  setSent(false);
                }}
                className={cn(
                  "h-11 rounded-[10px] text-[13px] font-semibold",
                  off ? "bg-[#f1f3f6] text-muted line-through" : t === slot ? "bg-brand text-white" : "border border-line-strong bg-white",
                )}
              >
                {t}
              </button>
            );
          })}
        </div>
        {sent ? (
          <div role="status" className="flex items-center gap-2.5 rounded-[14px] bg-success-soft px-3.5 py-3 text-[13px] text-success-ink">
            <CheckCircle2 size={19} aria-hidden />
            Đã gửi yêu cầu BK-2412-031 · chờ Phòng Quản trị duyệt
          </div>
        ) : (
          <Button size="lg" className="w-full" onClick={() => setSent(true)}>
            Gửi yêu cầu đặt · {slot}
          </Button>
        )}
      </div>
    </MobileShell>
  );
}
