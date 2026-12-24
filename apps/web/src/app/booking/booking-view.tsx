"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, DoorOpen, Monitor, Printer, TriangleAlert } from "lucide-react";
import { MobileShell, PageHeader, TabBar } from "@/components/mobile/shell";
import { Button } from "@/components/ui/button";
import { Badge, Card, ChipGroup, Input, Label } from "@/components/ui/primitives";
import { apiMode, ApiError, cancelBooking, createBooking, fetchBookingResources, fetchBookings, type ApiBookingResource } from "@/lib/api";
import { cn } from "@/lib/cn";
import { RESOURCES, RESOURCE_STATE, SLOTS, TAKEN_SLOTS } from "@/lib/future-data";

const DEMO_DAYS = [
  { dow: "T5", num: "03", label: "03/12", iso: "2026-12-03" },
  { dow: "T6", num: "04", label: "04/12", iso: "2026-12-04" },
  { dow: "T7", num: "05", label: "05/12", iso: "2026-12-05" },
  { dow: "CN", num: "06", label: "06/12", iso: "2026-12-06" },
  { dow: "T2", num: "07", label: "07/12", iso: "2026-12-07" },
  { dow: "T3", num: "08", label: "08/12", iso: "2026-12-08" },
  { dow: "T4", num: "09", label: "09/12", iso: "2026-12-09" },
];

const DOW_VI = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
function buildDays(base: Date) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(base.getTime() + i * 86_400_000);
    const iso = d.toISOString().slice(0, 10);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    return { dow: DOW_VI[d.getDay()], num: dd, label: `${dd}/${mm}`, iso };
  });
}

function addHours(slot: string, hours = 2): string {
  const [h, m] = slot.split(":").map(Number);
  return `${String(Math.min(22, h + hours)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

const KINDS = ["Tất cả", "Studio", "Phòng học", "Phòng máy", "Thiết bị"] as const;
const ICON = { Studio: DoorOpen, "Phòng học": DoorOpen, "Phòng máy": Monitor, "Thiết bị": Printer };
const ICON_BG = { free: "bg-success-soft text-success", busy: "bg-brand-soft text-brand", fix: "bg-warn-soft text-accent-ink" };
const GRID_SLOTS = ["08:00", "10:00", "13:00", "14:00", "16:00", "18:00"] as const;

export function BookingView() {
  const qc = useQueryClient();
  const [days, setDays] = useState(DEMO_DAYS);
  const [dateIso, setDateIso] = useState(DEMO_DAYS[2].iso);
  const [kind, setKind] = useState<(typeof KINDS)[number]>("Tất cả");
  const [selCode, setSelCode] = useState<string>(RESOURCES[0].name);
  const [slot, setSlot] = useState("14:00");
  const [people, setPeople] = useState("5");
  const [purpose, setPurpose] = useState("Học nhóm / làm đồ án");
  const [sentId, setSentId] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!apiMode) return;
    const id = requestAnimationFrame(() => {
      const list = buildDays(new Date());
      setDays(list);
      setDateIso(list[0].iso);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const resQuery = useQuery({
    queryKey: ["booking-resources", dateIso],
    queryFn: () => fetchBookingResources(dateIso),
    enabled: apiMode,
  });

  const mineQuery = useQuery({
    queryKey: ["bookings-mine"],
    queryFn: () => fetchBookings({ mine: "1" }),
    enabled: apiMode,
  });

  const createMut = useMutation({
    mutationFn: (res: ApiBookingResource) =>
      createBooking(
        {
          targetType: res.targetType,
          roomCode: res.targetType === "ROOM" ? res.code : undefined,
          equipmentCode: res.targetType === "EQUIPMENT" ? res.code : undefined,
          date: dateIso,
          startTime: slot,
          endTime: addHours(slot, 2),
          purpose: purpose.trim() || "Đặt phòng học nhóm",
          attendees: Math.max(1, Number(people) || 1),
          via: "Web",
        },
        crypto.randomUUID(),
      ),
    onSuccess: (data) => {
      setErrMsg(null);
      setSentId(data.booking.id);
      void qc.invalidateQueries({ queryKey: ["booking-resources", dateIso] });
      void qc.invalidateQueries({ queryKey: ["bookings-mine"] });
    },
    onError: (e) => {
      setErrMsg(e instanceof ApiError ? e.message : "Không gửi được yêu cầu đặt phòng");
    },
  });

  const cancelMut = useMutation({
    mutationFn: (id: string) => cancelBooking(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["bookings-mine"] });
      void qc.invalidateQueries({ queryKey: ["booking-resources", dateIso] });
    },
  });

  const resources: ApiBookingResource[] = apiMode
    ? (resQuery.data ?? [])
    : RESOURCES.map((r) => ({
        targetType: r.kind === "Thiết bị" ? "EQUIPMENT" : "ROOM",
        code: r.name,
        name: r.name,
        kind: r.kind,
        meta: r.meta,
        state: r.state,
        lockReason: r.state === "fix" ? "Đang khoá vì có sự cố #SC-0121" : null,
        takenSlots: TAKEN_SLOTS,
      }));

  const list = resources.filter((r) => kind === "Tất cả" || r.kind === kind);
  const selected = resources.find((r) => r.code === selCode) ?? list.find((r) => r.state === "free") ?? list[0];
  const lockedNote = resources.find((r) => r.lockReason)?.lockReason;
  const takenSlots = selected?.takenSlots ?? (apiMode ? [] : TAKEN_SLOTS);
  const activeDay = days.find((d) => d.iso === dateIso) ?? days[0];

  const submitBooking = () => {
    if (!apiMode) {
      setSentId("BK-2412-031");
      return;
    }
    if (selected) createMut.mutate(selected);
  };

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
        <div className="flex gap-1.5 lg:max-w-[520px]" role="group" aria-label="Chọn ngày">
          {days.map((d) => (
            <button
              key={d.iso}
              type="button"
              aria-pressed={d.iso === dateIso}
              onClick={() => {
                setDateIso(d.iso);
                setSentId(null);
                setErrMsg(null);
              }}
              className={cn(
                "flex h-14 flex-1 flex-col items-center justify-center rounded-control border",
                d.iso === dateIso ? "border-brand bg-brand text-white" : "border-line bg-canvas lg:bg-white",
              )}
            >
              <span className="text-[11px] opacity-80">{d.dow}</span>
              <span className="text-base font-bold">{d.num}</span>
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
          const on = selected?.code === r.code;
          return (
            <button
              key={r.code}
              type="button"
              disabled={r.state !== "free"}
              aria-pressed={on}
              onClick={() => {
                setSelCode(r.code);
                setSentId(null);
                setErrMsg(null);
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

        {lockedNote && (
          <div className="flex items-start gap-2.5 rounded-control border border-[#f8d9a8] bg-warn-soft p-3 text-[12.5px] leading-relaxed text-accent-ink">
            <TriangleAlert size={17} className="mt-px shrink-0" aria-hidden />
            <span>{lockedNote}</span>
          </div>
        )}

        {apiMode && (mineQuery.data?.length ?? 0) > 0 && (
          <div className="mt-2 rounded-card border border-line bg-white p-3">
            <div className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Yêu cầu của tôi</div>
            <ul className="flex flex-col gap-2">
              {mineQuery.data!.slice(0, 4).map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-2 border-t border-line/60 pt-2 text-xs first:border-t-0 first:pt-0">
                  <div className="min-w-0">
                    <div className="font-semibold">
                      {b.id} · {b.resourceLabel}
                    </div>
                    <div className="text-muted">
                      {b.date} · {b.startTime}–{b.endTime}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge tone={b.status === "APPROVED" ? "success" : b.status === "REJECTED" ? "danger" : b.status === "CANCELLED" ? "neutral" : "brand"}>
                      {b.status === "APPROVED" ? "Đã duyệt" : b.status === "REJECTED" ? "Từ chối" : b.status === "CANCELLED" ? "Đã huỷ" : "Chờ duyệt"}
                    </Badge>
                    {b.status === "PENDING" && (
                      <button
                        type="button"
                        onClick={() => cancelMut.mutate(b.id)}
                        className="rounded px-1.5 py-1 text-[11px] font-semibold text-muted hover:bg-canvas"
                      >
                        Huỷ
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Desktop 2-column grid */}
      <div className="hidden items-start gap-6 lg:grid lg:grid-cols-[1.6fr_1fr]">
        <div className="flex flex-col gap-4">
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
                {resources.map((row) => (
                  <tr key={row.code}>
                    <td className="py-3 pr-3">
                      <div className="font-semibold">{row.name}</div>
                      <div className="text-[11.5px] text-muted">{row.meta}</div>
                    </td>
                    {GRID_SLOTS.map((t) => {
                      const state: "free" | "busy" | "fix" =
                        row.state === "fix" ? "fix" : row.takenSlots.includes(t) ? "busy" : "free";
                      const active = selected?.code === row.code && slot === t;
                      return (
                        <td key={t} className="px-1 py-2 text-center">
                          <button
                            type="button"
                            disabled={state !== "free"}
                            onClick={() => {
                              setSelCode(row.code);
                              setSlot(t);
                              setSentId(null);
                              setErrMsg(null);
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

          {apiMode && (mineQuery.data?.length ?? 0) > 0 && (
            <Card className="p-4">
              <div className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Yêu cầu của tôi</div>
              <ul className="divide-y divide-line/60">
                {mineQuery.data!.slice(0, 5).map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                    <div className="min-w-0">
                      <div className="font-semibold">
                        {b.id} · {b.resourceLabel}
                      </div>
                      <div className="text-xs text-muted">
                        {b.date} · {b.startTime}–{b.endTime} · {b.purpose}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={b.status === "APPROVED" ? "success" : b.status === "REJECTED" ? "danger" : b.status === "CANCELLED" ? "neutral" : "brand"}>
                        {b.status === "APPROVED" ? "Đã duyệt" : b.status === "REJECTED" ? "Từ chối" : b.status === "CANCELLED" ? "Đã huỷ" : "Chờ duyệt"}
                      </Badge>
                      {b.status === "PENDING" && (
                        <Button variant="outline" size="sm" onClick={() => cancelMut.mutate(b.id)}>
                          Huỷ
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <Card className="flex flex-col gap-3.5 p-5">
          <h2 className="text-[15px] font-bold">Yêu cầu đặt</h2>
          <div className="rounded-control bg-canvas px-3.5 py-2.5">
            <div className="text-sm font-bold">{selected?.name ?? "Chọn phòng"}</div>
            <div className="mt-0.5 text-xs text-muted">
              {activeDay.dow}, {activeDay.label} · {slot} – {addHours(slot, 2)}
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
          {lockedNote && (
            <div className="rounded-control bg-warn-soft px-3 py-2.5 text-xs leading-relaxed text-accent-ink">
              {lockedNote}
            </div>
          )}
          {errMsg && (
            <div role="alert" className="rounded-control bg-danger-soft px-3 py-2 text-xs font-semibold text-danger-strong">
              {errMsg}
            </div>
          )}
          {sentId ? (
            <div role="status" className="flex items-center gap-2 rounded-control bg-success-soft px-3.5 py-3 text-[13px] font-semibold text-success-ink">
              <CheckCircle2 size={18} aria-hidden />
              Đã gửi yêu cầu {sentId} · chờ duyệt
            </div>
          ) : (
            <Button size="lg" className="w-full" disabled={!selected || selected.state !== "free" || createMut.isPending} onClick={submitBooking}>
              {createMut.isPending ? "Đang gửi..." : "Gửi yêu cầu đặt"}
            </Button>
          )}
        </Card>
      </div>

      {/* Mobile bottom sheet */}
      <div className="sticky bottom-0 rounded-t-[22px] border-t border-line bg-white px-4 pb-6 pt-4 shadow-[0_-8px_24px_rgba(14,23,38,.06)] lg:hidden">
        <div className="mb-3 flex items-baseline justify-between">
          <div className="text-[15px] font-bold">{selected?.name ?? "Chọn tài nguyên"}</div>
          <div className="text-xs text-muted">Chọn khung giờ · {activeDay.label}</div>
        </div>
        <div className="mb-3 grid grid-cols-4 gap-2">
          {SLOTS.map((t) => {
            const off = takenSlots.includes(t);
            return (
              <button
                key={t}
                type="button"
                disabled={off}
                aria-pressed={t === slot}
                onClick={() => {
                  setSlot(t);
                  setSentId(null);
                  setErrMsg(null);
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
        {apiMode && (
          <input
            type="text"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="Mục đích sử dụng..."
            aria-label="Mục đích sử dụng"
            className="mb-3 h-10 w-full rounded-[10px] border border-line-strong px-3 text-sm outline-none focus:border-brand"
          />
        )}
        {errMsg && (
          <div role="alert" className="mb-2.5 rounded-[12px] bg-danger-soft px-3 py-2 text-xs font-semibold text-danger-strong">
            {errMsg}
          </div>
        )}
        {sentId ? (
          <div role="status" className="flex items-center gap-2.5 rounded-[14px] bg-success-soft px-3.5 py-3 text-[13px] text-success-ink">
            <CheckCircle2 size={19} aria-hidden />
            Đã gửi yêu cầu {sentId} · chờ Phòng Quản trị duyệt
          </div>
        ) : (
          <Button size="lg" className="w-full" disabled={!selected || selected.state !== "free" || createMut.isPending} onClick={submitBooking}>
            {createMut.isPending ? "Đang gửi..." : `Gửi yêu cầu đặt · ${slot}`}
          </Button>
        )}
      </div>
    </MobileShell>
  );
}
