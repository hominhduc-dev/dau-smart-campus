"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MobileTabs } from "@/components/admin/mobile-tabs";
import { AdminShell, Panel } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { apiMode, ApiError, approveBooking, fetchBookingResources, fetchBookings, rejectBooking } from "@/lib/api";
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

function shiftIso(iso: string, delta: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export function BookingsView() {
  const qc = useQueryClient();
  const [dateIso, setDateIso] = useState("2026-12-05");
  const [dec, setDec] = useState<Record<string, "ok" | "no">>({});
  const [err, setErr] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"pending" | "schedule">("pending");

  useEffect(() => {
    if (!apiMode) return;
    const id = requestAnimationFrame(() => setDateIso(new Date().toISOString().slice(0, 10)));
    return () => cancelAnimationFrame(id);
  }, []);

  const bookingsQuery = useQuery({
    queryKey: ["admin-bookings", dateIso],
    queryFn: () => fetchBookings({ date: dateIso }),
    enabled: apiMode,
  });

  const resourcesQuery = useQuery({
    queryKey: ["admin-booking-resources", dateIso],
    queryFn: () => fetchBookingResources(dateIso),
    enabled: apiMode,
  });

  const approveMut = useMutation({
    mutationFn: (id: string) => approveBooking(id),
    onSuccess: () => {
      setErr(null);
      void qc.invalidateQueries({ queryKey: ["admin-bookings", dateIso] });
      void qc.invalidateQueries({ queryKey: ["admin-booking-resources", dateIso] });
    },
    onError: (e) => setErr(e instanceof ApiError ? e.message : "Không thể duyệt yêu cầu"),
  });

  const rejectMut = useMutation({
    mutationFn: (id: string) => rejectBooking(id, "Không phù hợp lịch phòng"),
    onSuccess: () => {
      setErr(null);
      void qc.invalidateQueries({ queryKey: ["admin-bookings", dateIso] });
    },
    onError: (e) => setErr(e instanceof ApiError ? e.message : "Không thể từ chối yêu cầu"),
  });

  const lanes = apiMode
    ? (resourcesQuery.data ?? []).map((r) => {
        const blocks: [number, number, string, LaneKind, string?][] = [];
        if (r.lockReason) blocks.push([7, 18, r.lockReason, "locked"]);
        for (const b of bookingsQuery.data ?? []) {
          const match = (b.targetType === "ROOM" && b.roomCode === r.code) || (b.targetType === "EQUIPMENT" && b.equipmentCode === r.code);
          if (!match || b.status === "REJECTED" || b.status === "CANCELLED") continue;
          blocks.push([b.startMin / 60, b.endMin / 60, `${b.id} · ${b.purpose}`, b.status === "APPROVED" ? "ok" : "pending", b.id]);
        }
        return { n: r.name, sub: r.meta, blocks };
      })
    : BOOKING_LANES;

  const requests = apiMode
    ? (bookingsQuery.data ?? []).map((b) => {
        const resLocked = resourcesQuery.data?.find((r) => (b.targetType === "ROOM" ? r.code === b.roomCode : r.code === b.equipmentCode))?.state === "fix";
        return {
          id: b.id,
          via: b.via,
          res: b.resourceLabel,
          time: `${b.startTime}–${b.endTime}`,
          who: b.requesterName,
          purpose: b.purpose,
          check: resLocked ? "Tài nguyên đang khoá do sự cố / bảo trì" : "Không trùng lịch · hợp lệ",
          ok: !resLocked,
          status: b.status,
        };
      })
    : BOOKING_REQUESTS.map((r) => ({
        ...r,
        status: dec[r.id] === "ok" ? "APPROVED" : dec[r.id] === "no" ? "REJECTED" : "PENDING",
      }));

  const pending = requests.filter((r) => r.status === "PENDING").length;

  return (
    <AdminShell
      active="bookings"
      title="Duyệt đặt phòng & tài nguyên"
      subtitle={
        <>
          {dateIso} · Trùng lịch được chặn bằng transaction ở tầng cơ sở dữ liệu
        </>
      }
      actions={
        <>
          <Button variant="outline" size="icon" aria-label="Ngày trước" onClick={() => setDateIso((d) => shiftIso(d, -1))}>
            <ChevronLeft size={18} aria-hidden />
          </Button>
          <Button
            variant="outline"
            onClick={() => setDateIso(apiMode ? new Date().toISOString().slice(0, 10) : "2026-12-05")}
          >
            Hôm nay
          </Button>
          <Button variant="outline" size="icon" aria-label="Ngày sau" onClick={() => setDateIso((d) => shiftIso(d, 1))}>
            <ChevronRight size={18} aria-hidden />
          </Button>
        </>
      }
    >
      {err && (
        <div role="alert" className="rounded-control bg-danger-soft px-4 py-2.5 text-sm font-semibold text-danger-strong">
          {err}
        </div>
      )}

      <MobileTabs
        value={mobileTab}
        onChange={setMobileTab}
        tabs={[
          { key: "pending", label: "Chờ duyệt", badge: pending },
          { key: "schedule", label: "Lịch phòng theo giờ" },
        ]}
      />

      <section className={cn("overflow-x-auto rounded-card border border-line bg-white p-4", mobileTab !== "schedule" && "hidden lg:block")}>
        <div className="min-w-[860px]">
          <div className="ml-[150px] flex border-b border-line pb-1.5">
            {HOURS.map((h) => (
              <span key={h} className="flex-1 text-[11px] text-muted">
                {h}
              </span>
            ))}
          </div>
          {lanes.map((l) => (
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
                  const d = !apiMode && id ? dec[id] : undefined;
                  if (d === "no") return null;
                  return (
                    <div
                      key={`${t}-${a}`}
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

      <Panel title={`Yêu cầu chờ duyệt (${pending})`} className={cn(mobileTab !== "pending" && "hidden lg:block")}>
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(250px,1fr))]">
          {requests.map((r) => (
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
              {r.status !== "PENDING" ? (
                <div
                  className={cn(
                    "mt-1 rounded-lg px-2.5 py-2 text-xs font-semibold",
                    r.status === "APPROVED" ? "bg-success-soft text-success-ink" : "bg-[#f1f3f6] text-[#334155]",
                  )}
                >
                  {r.status === "APPROVED" ? "Đã duyệt · đã gửi thông báo" : r.status === "CANCELLED" ? "Người đặt đã huỷ" : "Đã từ chối · đã gửi lý do"}
                </div>
              ) : (
                <div className="mt-1 flex gap-2">
                  <Button
                    size="sm"
                    className="min-h-11 flex-1"
                    disabled={!r.ok || approveMut.isPending}
                    onClick={() => (apiMode ? approveMut.mutate(r.id) : setDec({ ...dec, [r.id]: "ok" }))}
                  >
                    Duyệt
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="min-h-11 flex-1"
                    disabled={rejectMut.isPending}
                    onClick={() => (apiMode ? rejectMut.mutate(r.id) : setDec({ ...dec, [r.id]: "no" }))}
                  >
                    Từ chối
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </Panel>
    </AdminShell>
  );
}
