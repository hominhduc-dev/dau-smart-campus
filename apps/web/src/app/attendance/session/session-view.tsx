"use client";

import { useEffect, useState } from "react";
import { MonitorUp } from "lucide-react";
import { FutureTag } from "@/components/future/future-tag";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { QrCode } from "@/components/qr-code";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/primitives";
import { ATTENDANCE_RECENT } from "@/lib/future-data";

const TTL = 30;

export function SessionView() {
  const [tick, setTick] = useState(0);
  const [gps, setGps] = useState(true);
  const [ended, setEnded] = useState(false);

  // Mã QR xoay vòng mỗi 30 giây (mô phỏng JWT ngắn hạn)
  useEffect(() => {
    if (ended) return;
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [ended]);

  const left = TTL - (tick % TTL);
  const round = Math.floor(tick / TTL) + 1;
  const pct = Math.round((left / TTL) * 100);
  const present = 42 + Math.min(round - 1, 12);

  return (
    <MobileShell>
      <PageHeader title="Phiên điểm danh" subtitle="Workshop thiết kế kiến trúc · P.308" back="/attendance" />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <FutureTag className="self-start" />
        <section className="flex flex-col items-center gap-3 rounded-[20px] border border-line bg-white p-[18px]">
          <QrCode value={`https://dau.edu.vn/a/WS-0512?r=${round}`} size={210} className={ended ? "opacity-20" : undefined} />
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
              <div className="text-[11.5px] text-muted">Token JWT ký số · hết hạn sau 30 giây</div>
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
            [3, "Đi muộn", "text-accent"],
            [60 - present - 3, "Chưa có mặt", ""],
          ].map(([v, l, c]) => (
            <div key={l} className="flex-1 rounded-[14px] border border-line bg-white p-3 text-center">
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
            <Switch checked={gps} onChange={setGps} label="Xác minh vị trí" />
          </div>
          <div className="pb-1 pt-2.5 text-xs text-muted">Vừa điểm danh</div>
          {ATTENDANCE_RECENT.map((r) => (
            <div key={r.n} className="flex justify-between py-1 text-[13px]">
              <span>{r.n}</span>
              <span className="text-muted">{r.t}</span>
            </div>
          ))}
        </section>
      </div>
      <div className="sticky bottom-0 flex gap-2.5 border-t border-line bg-white px-4 pb-6 pt-3">
        <Button variant="outline" size="lg" className="flex-1">
          Thêm thủ công
        </Button>
        <Button variant="danger" size="lg" className="flex-1" onClick={() => setEnded(true)} disabled={ended}>
          {ended ? "Đã kết thúc" : "Kết thúc phiên"}
        </Button>
      </div>
    </MobileShell>
  );
}
