"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MonitorUp } from "lucide-react";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { QrCode } from "@/components/qr-code";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/primitives";
import { apiMode, checkInAttendance, endAttendanceSession, fetchActiveAttendanceSession, toggleAttendanceGps } from "@/lib/api";
import { ATTENDANCE_RECENT } from "@/lib/future-data";
import { useQrBase } from "@/lib/qr";

const TTL = 30;

export function SessionView() {
  const qc = useQueryClient();
  const [tick, setTick] = useState(0);
  const qrBase = useQrBase();
  const [demoGps, setDemoGps] = useState(true);
  const [demoEnded, setDemoEnded] = useState(false);

  const query = useQuery({
    queryKey: ["attendance-active-session"],
    queryFn: fetchActiveAttendanceSession,
    enabled: apiMode,
    refetchInterval: 10_000,
  });

  const gpsMut = useMutation({
    mutationFn: ({ id, v }: { id: string; v: boolean }) => toggleAttendanceGps(id, v),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["attendance-active-session"] }),
  });

  const endMut = useMutation({
    mutationFn: (id: string) => endAttendanceSession(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["attendance-active-session"] }),
  });

  const manualMut = useMutation({
    mutationFn: (id: string) => checkInAttendance(id, { studentId: "u-sv1", status: "PRESENT" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["attendance-active-session"] }),
  });

  const session = apiMode ? query.data : undefined;
  const ended = apiMode ? !(session?.active ?? false) : demoEnded;
  const gps = apiMode ? (session?.requireGps ?? true) : demoGps;

  // Mã QR xoay vòng mỗi 30 giây
  useEffect(() => {
    if (ended) return;
    const t = setInterval(() => {
      setTick((n) => n + 1);
      if (apiMode && tick % 30 === 29) void qc.invalidateQueries({ queryKey: ["attendance-active-session"] });
    }, 1000);
    return () => clearInterval(t);
  }, [ended, qc, tick]);

  const left = TTL - (tick % TTL);
  const round = Math.floor(tick / TTL) + 1;
  const pct = Math.round((left / TTL) * 100);
  const present = apiMode ? (session?.present ?? 0) : 42 + Math.min(round - 1, 12);
  const late = apiMode ? (session?.late ?? 0) : 3;
  const absent = apiMode ? (session?.absent ?? 0) : Math.max(0, 60 - present - 3);
  const qrValue = apiMode && session ? `${qrBase}/a/${session.id}?t=${session.qrToken}` : `${qrBase}/a/WS-0512?r=${round}`;
  const recent = apiMode
    ? (session?.recent ?? []).map((r) => ({ n: `${r.name} · ${r.unit}`, t: r.via }))
    : ATTENDANCE_RECENT;

  return (
    <MobileShell>
      <PageHeader
        title="Phiên điểm danh"
        subtitle={session ? `${session.subject} · ${session.roomCode}` : "Workshop thiết kế kiến trúc · P.308"}
        back="/attendance"
      />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <section className="flex flex-col items-center gap-3 rounded-[20px] border border-line bg-white p-[18px]">
          <QrCode value={qrValue} size={210} className={ended ? "opacity-20" : undefined} />
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-[30px] w-[30px] items-center justify-center rounded-full"
              style={{ background: `conic-gradient(var(--color-brand) 0 ${pct}%, var(--color-line) ${pct}% 100%)` }}
              aria-hidden
            >
              <span className="h-[22px] w-[22px] rounded-full bg-white" />
            </span>
            <div className="text-[13px]" aria-live="polite">
              <b>{ended ? "Phiên đã kết thúc" : `Làm mới sau ${left} giây`}</b>
              <div className="text-[11.5px] text-muted">Token HMAC ký số · hết hạn sau 30 giây</div>
            </div>
          </div>
          <Button variant="outline" size="sm">
            <MonitorUp size={16} aria-hidden />
            Trình chiếu lên máy chiếu
          </Button>
        </section>

        <div className="flex gap-2">
          {[
            [present, "Có mặt", "text-success"],
            [late, "Đi muộn", "text-accent"],
            [absent, "Chưa có mặt", ""],
          ].map(([v, l, c]) => (
            <div key={String(l)} className="flex-1 rounded-[14px] border border-line bg-white p-3 text-center">
              <div className={`text-[22px] font-bold tabular-nums ${c}`}>{v}</div>
              <div className="text-[11.5px] text-muted">{l}</div>
            </div>
          ))}
        </div>

        <section className="rounded-card border border-line bg-white px-3.5 pb-2">
          <div className="flex min-h-[52px] items-center justify-between gap-3 border-b border-[#eef1f4]">
            <div>
              <div className="text-[13.5px] font-semibold">Xác minh vị trí (GPS)</div>
              <div className="text-[11.5px] text-muted">Chỉ chấp nhận trong bán kính 50 m</div>
            </div>
            <Switch
              checked={gps}
              onChange={(v) => (apiMode && session ? gpsMut.mutate({ id: session.id, v }) : setDemoGps(v))}
              label="Xác minh vị trí"
            />
          </div>
          <div className="pb-1 pt-2.5 text-xs text-muted">Vừa điểm danh</div>
          {recent.map((r) => (
            <div key={r.n} className="flex justify-between py-1 text-[13px]">
              <span>{r.n}</span>
              <span className="text-muted">{r.t}</span>
            </div>
          ))}
        </section>
      </div>
      <div className="sticky bottom-0 flex gap-2.5 border-t border-line bg-white px-4 pb-6 pt-3">
        <Button
          variant="outline"
          size="lg"
          className="flex-1"
          disabled={ended || manualMut.isPending}
          onClick={() => apiMode && session && manualMut.mutate(session.id)}
        >
          Thêm thủ công
        </Button>
        <Button
          variant="danger"
          size="lg"
          className="flex-1"
          onClick={() => (apiMode && session ? endMut.mutate(session.id) : setDemoEnded(true))}
          disabled={ended || endMut.isPending}
        >
          {ended ? "Đã kết thúc" : "Kết thúc phiên"}
        </Button>
      </div>
    </MobileShell>
  );
}
