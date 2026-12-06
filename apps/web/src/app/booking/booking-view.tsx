"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { CheckCircle2, DoorOpen, Monitor, Printer, TriangleAlert } from "lucide-react";
import { MobileShell, PageHeader, TabBar } from "@/components/mobile/shell";
import { Button } from "@/components/ui/button";
import { Badge, Card, ChipGroup, Input, Label } from "@/components/ui/primitives";
import { apiMode } from "@/lib/api";
import { campusApi } from "@/lib/campus-api";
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

const GRID_SLOTS = ["08:00", "10:00", "13:00", "14:00", "16:00", "18:00"] as const;
const GRID_ROWS: { name: string; sub: string; cells: ("free" | "busy" | "fix")[] }[] = [
  { name: "P. Studio", sub: "30 chỗ · Tầng 2", cells: ["free", "free", "busy", "free", "free", "busy"] },
  { name: "Phòng Lab", sub: "45 máy · Tầng 2", cells: ["busy", "busy", "busy", "free", "free", "free"] },
  { name: "Phòng tự học T.4-02", sub: "8 chỗ · Tầng 4", cells: ["free", "busy", "free", "free", "free", "busy"] },
  { name: "Hội trường P.101", sub: "100 chỗ · Tầng 1", cells: ["busy", "busy", "free", "free", "busy", "busy"] },
  { name: "Máy in 3D số 02", sub: "Xưởng điêu khắc 1", cells: ["fix", "fix", "fix", "fix", "fix", "fix"] },
];

export function BookingView() {
  const [day, setDay] = useState(5);
  const [kind, setKind] = useState<(typeof KINDS)[number]>("Tất cả");
  const [sel, setSel] = useState(RESOURCES[0].name);
  const [slot, setSlot] = useState("14:00");
  const [people, setPeople] = useState("5");
  const [purpose, setPurpose] = useState("Làm đồ án nhóm");
  const [sent, setSent] = useState(false);
  const [createdId, setCreatedId] = useState("BK-2412-031");
  const bookMut = useMutation({
    mutationFn: () =>
      campusApi.createBooking({
        resourceName: sel,
        day,
        slot,
        timeRange: `${slot}–${String(Number(slot.slice(0, 2)) + 2).padStart(2, "0")}:00`,
        purpose: purpose.trim() || "Đặt phòng học nhóm",
        people: Math.max(1, Number(people) || 1),
        via: "Web",
      }),
    onSuccess: (res) => {
      setCreatedId(res.id);
      setSent(true);
    },
  });
  const submitBooking = () => {
    if (apiMode) bookMut.mutate();
    else setSent(true);
  };
  const list = RESOURCES.filter((r) => kind === "Tất cả" || r.kind === kind);
  const dayLabel = DAYS.find(([, n]) => n === day)?.[0] ?? "T7";

  return (
    <MobileShell
      nav={<TabBar active="home" />}
      web={{
        active: "utilities",
        title: "Đặt phòng & tài nguyên",
        sub: "Phòng tự học, phòng CLB, phòng máy và thiết bị",
        back: "/utilities",
        backLabel: "Tiện ích",
      }}
    >
      <PageHeader title="Đặt phòng & tài nguyên" back="/home" />

      <div className="flex flex-col gap-3 border-b border-line bg-white px-4 pb-3 pt-2 lg:border-b-0 lg:bg-transparent lg:px-0 lg:pb-4 lg:pt-0">
        <div className="flex gap-1.5 lg:max-w-[440px]" role="group" aria-label="Chọn ngày">
          {DAYS.map(([dow, n]) => (
            <button
              key={n}
              type="button"
              aria-pressed={n === day}
              onClick={() => {
                setDay(n);
                setSent(false);
              }}
              className={cn(
                "flex h-14 flex-1 flex-col items-center justify-center rounded-control border",
                n === day ? "border-brand bg-brand text-white" : "border-line bg-canvas lg:bg-white",
              )}
            >
              <span className="text-[11px] opacity-80">{dow}</span>
              <span className="text-base font-bold">{String(n).padStart(2, "0")}</span>
            </button>
          ))}
        </div>
        <div className="lg:hidden">
          <ChipGroup options={KINDS} value={kind} onChange={setKind} />
        </div>
      </div>

      {/* Mobile list */}
      <div className="flex flex-1 flex-col gap-2.5 p-4 lg:hidden">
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

      {/* Desktop 2-column grid (Page 23) */}
      <div className="hidden items-start gap-6 lg:grid lg:grid-cols-[1.6fr_1fr]">
        <Card className="overflow-x-auto p-4">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-line text-xs text-muted">
                <th className="pb-3 pr-3 font-semibold">Phòng / tài nguyên</th>
                {GRID_SLOTS.map((t) => (
                  <th key={t} className="pb-3 text-center font-semibold tabular-nums">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef1f4]">
              {GRID_ROWS.map((row) => (
                <tr key={row.name}>
                  <td className="py-3 pr-3">
                    <div className="font-semibold">{row.name}</div>
                    <div className="text-[11.5px] text-muted">{row.sub}</div>
                  </td>
                  {row.cells.map((state, idx) => {
                    const t = GRID_SLOTS[idx];
                    const active = sel === row.name && slot === t;
                    return (
                      <td key={t} className="px-1 py-2 text-center">
                        <button
                          type="button"
                          disabled={state !== "free"}
                          onClick={() => {
                            setSel(row.name);
                            setSlot(t);
                            setSent(false);
                          }}
                          className={cn(
                            "h-9 w-full min-w-[66px] rounded-lg text-xs font-semibold transition-colors",
                            active
                              ? "bg-brand text-white"
                              : state === "free"
                                ? "bg-success-soft text-success-ink hover:bg-success/20"
                                : state === "busy"
                                  ? "bg-brand-soft/60 text-brand-ink"
                                  : "bg-warn-soft text-accent-ink",
                          )}
                        >
                          {state === "free" ? "Trống" : state === "busy" ? "Đã đặt" : "Bảo trì"}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 flex items-center gap-4 border-t border-line pt-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-success-soft" /> Trống
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-brand-soft" /> Đã đặt
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-warn-soft" /> Bảo trì / có sự cố
            </span>
          </div>
        </Card>

        <Card className="flex flex-col gap-3.5 p-5">
          <h2 className="text-[15px] font-bold">Yêu cầu đặt</h2>
          <div className="rounded-control bg-canvas px-3.5 py-2.5">
            <div className="text-sm font-bold">{sel}</div>
            <div className="mt-0.5 text-xs text-muted">
              {dayLabel}, {String(day).padStart(2, "0")}/12 · {slot} – 2 giờ
            </div>
          </div>
          <div>
            <Label htmlFor="bk-people">Số người</Label>
            <Input id="bk-people" value={people} onChange={(e) => setPeople(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="bk-purpose">Mục đích</Label>
            <Input id="bk-purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} />
          </div>
          <div className="rounded-control bg-warn-soft px-3 py-2.5 text-xs leading-relaxed text-accent-ink">
            Máy in 3D số 02 tự khoá đặt lịch vì có sự cố <b>#SC-0121</b> đang xử lý.
          </div>
          {sent ? (
            <div role="status" className="flex items-center gap-2 rounded-control bg-success-soft px-3.5 py-3 text-[13px] font-semibold text-success-ink">
              <CheckCircle2 size={18} aria-hidden />
              Đã gửi yêu cầu {createdId} · chờ duyệt
            </div>
          ) : (
            <Button size="lg" className="w-full" disabled={bookMut.isPending} onClick={submitBooking}>
              Gửi yêu cầu đặt
            </Button>
          )}
        </Card>
      </div>

      {/* Mobile bottom sheet */}
      <div className="sticky bottom-0 rounded-t-[22px] border-t border-line bg-white px-4 pb-6 pt-4 shadow-[0_-8px_24px_rgba(14,23,38,.06)] lg:hidden">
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
            Đã gửi yêu cầu {createdId} · chờ Phòng Quản trị duyệt
          </div>
        ) : (
          <Button size="lg" className="w-full" disabled={bookMut.isPending} onClick={submitBooking}>
            Gửi yêu cầu đặt · {slot}
          </Button>
        )}
      </div>
    </MobileShell>
  );
}
