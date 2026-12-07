"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MonitorUp } from "lucide-react";
import { MobileShell, PageHeader, TabBar } from "@/components/mobile/shell";
import { QrCode } from "@/components/qr-code";
import { Button } from "@/components/ui/button";
import { Badge, Card, Switch } from "@/components/ui/primitives";
import { apiMode, checkInAttendance, endAttendanceSession, fetchActiveAttendanceSession, toggleAttendanceGps } from "@/lib/api";
import { ATTENDANCE_CLASS_LIST, ATTENDANCE_RECENT } from "@/lib/future-data";
import { useQrBase } from "@/lib/qr";

const TTL = 30;

export function SessionView() {
  const qc = useQueryClient();
  const [tick, setTick] = useState(0);
  const qrBase = useQrBase();
  const [demoGps, setDemoGps] = useState(true);
  const [demoEnded, setDemoEnded] = useState(false);
  const [manual, setManual] = useState<Record<string, boolean>>({});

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
  const manualExtra = Object.values(manual).filter(Boolean).length;
  const present = apiMode ? (session?.present ?? 0) : 42 + Math.min(round - 1, 12) + manualExtra;
  const late = apiMode ? (session?.late ?? 0) : 3;
  const absent = apiMode ? (session?.absent ?? 0) : Math.max(0, 60 - present - 3);
  const qrValue = apiMode && session ? `${qrBase}/a/${session.id}?t=${session.qrToken}` : `${qrBase}/a/WS-0512?r=${round}`;
  const recent = apiMode
    ? (session?.recent ?? []).map((r) => ({ n: `${r.name} · ${r.unit}`, t: r.via }))
    : ATTENDANCE_RECENT;
  const subtitle = session ? `${session.subject} · ${session.roomCode}` : "Workshop thiết kế kiến trúc · P.308";

  const onToggleGps = (v: boolean) => {
    if (apiMode && session) gpsMut.mutate({ id: session.id, v });
    else setDemoGps(v);
  };
  const onEnd = () => {
    if (apiMode && session) endMut.mutate(session.id);
    else setDemoEnded(true);
  };

  return (
    <MobileShell
      nav={<TabBar active="home" />}
      web={{
        active: "utilities",
        title: "Phiên điểm danh",
        sub: subtitle,
        back: "/teaching",
        backLabel: "Tiện ích giảng dạy",
      }}
    >
      <PageHeader title="Phiên điểm danh" subtitle={subtitle} back="/attendance" />
      <div className="flex flex-1 flex-col gap-3 p-4 lg:grid lg:grid-cols-[1fr_1.45fr] lg:items-start lg:gap-6 lg:p-0">
        <div className="flex flex-col gap-3">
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
            <div className="hidden text-xs text-muted lg:block">
              Mã 6 số: <b className="text-base tracking-widest text-ink tabular-nums">482 913</b>
            </div>
            <div className="flex w-full gap-2">
              <Button variant="outline" size="sm" className="flex-1 lg:bg-violet lg:text-white lg:hover:bg-violet/90">
                <MonitorUp size={16} aria-hidden />
                Trình chiếu toàn màn hình
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="hidden border-danger/30 text-danger lg:inline-flex"
                onClick={onEnd}
                disabled={ended || endMut.isPending}
              >
                {ended ? "Đã kết thúc" : "Kết thúc phiên"}
              </Button>
            </div>
          </section>

          <Card className="hidden items-center justify-between gap-3 px-4 py-3 lg:flex">
            <div>
              <div className="text-[13.5px] font-semibold">Xác minh vị trí (GPS)</div>
              <div className="text-[11.5px] text-muted">Chỉ chấp nhận trong bán kính 50 m</div>
            </div>
            <Switch checked={gps} onChange={onToggleGps} label="Xác minh vị trí" />
          </Card>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex gap-2">
            {[
              [present, "Có mặt", "text-success"],
              [late, "Đi muộn", "text-accent"],
              [absent, "Chưa có mặt", ""],
            ].map(([v, l, c]) => (
              <div key={String(l)} className="flex-1 rounded-[14px] border border-line bg-white p-3 text-center lg:text-left">
                <div className="hidden text-[11.5px] text-muted lg:block">{l}</div>
                <div className={`text-[22px] font-bold tabular-nums ${c}`}>{v}</div>
                <div className="text-[11.5px] text-muted lg:hidden">{l}</div>
              </div>
            ))}
          </div>

          <section className="rounded-card border border-line bg-white px-3.5 pb-2 lg:hidden">
            <div className="flex min-h-[52px] items-center justify-between gap-3 border-b border-[#eef1f4]">
              <div>
                <div className="text-[13.5px] font-semibold">Xác minh vị trí (GPS)</div>
                <div className="text-[11.5px] text-muted">Chỉ chấp nhận trong bán kính 50 m</div>
              </div>
              <Switch checked={gps} onChange={onToggleGps} label="Xác minh vị trí" />
            </div>
            <div className="pb-1 pt-2.5 text-xs text-muted">Vừa điểm danh</div>
            {recent.map((r) => (
              <div key={r.n} className="flex justify-between py-1 text-[13px]">
                <span>{r.n}</span>
                <span className="text-muted">{r.t}</span>
              </div>
            ))}
          </section>

          <Card className="hidden overflow-x-auto p-0 lg:block">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="text-sm font-bold">Danh sách lớp</h2>
              <Button variant="outline" size="sm">
                Xuất Excel
              </Button>
            </div>
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-line bg-canvas/60 text-xs text-muted">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">MSSV</th>
                  <th className="px-4 py-2.5 font-semibold">Họ tên</th>
                  <th className="px-4 py-2.5 font-semibold">Giờ quét</th>
                  <th className="px-4 py-2.5 font-semibold">Trạng thái</th>
                  <th className="px-4 py-2.5 text-right font-semibold" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef1f4]">
                {ATTENDANCE_CLASS_LIST.map((st) => {
                  const marked = manual[st.mssv];
                  const status = marked ? "Có mặt" : st.status;
                  return (
                    <tr key={st.mssv}>
                      <td className="px-4 py-2.5 font-mono text-xs text-muted">{st.mssv}</td>
                      <td className="px-4 py-2.5 font-semibold">{st.name}</td>
                      <td className="px-4 py-2.5 tabular-nums text-muted">{marked ? "Thủ công" : st.time}</td>
                      <td className="px-4 py-2.5">
                        <Badge tone={status === "Có mặt" ? "success" : status === "Đi muộn" ? "warn" : "neutral"}>{status}</Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {status === "Chưa có mặt" ? (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={manualMut.isPending}
                            onClick={() => {
                              setManual((prev) => ({ ...prev, [st.mssv]: true }));
                              if (apiMode && session) manualMut.mutate(session.id);
                            }}
                          >
                            Đánh dấu có mặt
                          </Button>
                        ) : (
                          <Button variant="outline" size="sm">
                            Chi tiết
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        </div>
      </div>

      <div className="sticky bottom-0 flex gap-2.5 border-t border-line bg-white px-4 pb-6 pt-3 lg:hidden">
        <Button
          variant="outline"
          size="lg"
          className="flex-1"
          disabled={ended || manualMut.isPending}
          onClick={() => apiMode && session && manualMut.mutate(session.id)}
        >
          Thêm thủ công
        </Button>
        <Button variant="danger" size="lg" className="flex-1" onClick={onEnd} disabled={ended || endMut.isPending}>
          {ended ? "Đã kết thúc" : "Kết thúc phiên"}
        </Button>
      </div>
    </MobileShell>
  );
}
