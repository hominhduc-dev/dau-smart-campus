"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin, QrCode } from "lucide-react";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge, Card, SectionTitle } from "@/components/ui/primitives";
import { apiMode, ApiError, checkInAttendance, fetchAttendanceSummary, getCurrentGps } from "@/lib/api";
import { cn } from "@/lib/cn";
import { ATTENDANCE_SUBJECTS, ATTENDANCE_TODAY } from "@/lib/future-data";

export function AttendanceView() {
  const qc = useQueryClient();
  const [token, setToken] = useState("");
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["attendance-summary"],
    queryFn: fetchAttendanceSummary,
    enabled: apiMode,
  });

  const checkInMut = useMutation({
    mutationFn: async (sessionId: string) => {
      setErrMsg(null);
      setGpsStatus("Đang lấy toạ độ GPS...");
      const pos = await getCurrentGps();
      setGpsStatus(`GPS: ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`);
      return checkInAttendance(sessionId, { token: token.trim(), lat: pos.lat, lng: pos.lng });
    },
    onSuccess: () => {
      setToken("");
      void qc.invalidateQueries({ queryKey: ["attendance-summary"] });
    },
    onError: (e) => {
      setGpsStatus(null);
      setErrMsg(e instanceof ApiError || e instanceof Error ? e.message : "Điểm danh thất bại");
    },
  });

  const data = apiMode ? query.data : undefined;
  // Chế độ API: lúc đang tải hoặc lỗi hiện 0 / danh sách trống – không lấp bằng số liệu giả lập
  const demo = !apiMode;
  const attended = data?.attended ?? (demo ? 32 : 0);
  const total = data?.total ?? (demo ? 34 : 0);
  const pct = data?.pct ?? Math.round((attended / Math.max(1, total)) * 100);
  const late = data?.late ?? (demo ? 1 : 0);
  const absent = data?.absent ?? (demo ? 2 : 0);
  const excused = data?.excused ?? (demo ? 1 : 0);

  const today =
    data?.today ??
    (demo ? ATTENDANCE_TODAY : []).map((s, idx) => ({
      id: `demo-${idx}`,
      subject: s.subject,
      time: s.time,
      room: s.room,
      active: s.state === "open",
      state: s.state,
      at: "at" in s ? (s.at ?? null) : null,
    }));
  const subjects = data?.subjects ?? (demo ? ATTENDANCE_SUBJECTS : []).map(([name, a, t]) => ({ name, attended: a, total: t }));

  return (
    <MobileShell>
      <PageHeader
        title="Điểm danh"
        back="/home"
        right={
          <Link href="/attendance/session" className="rounded-full bg-violet-soft px-3 py-2 text-xs font-semibold text-violet">
            Chế độ giảng viên
          </Link>
        }
      />
      <div className="flex flex-col gap-3.5 p-4">
        <div className="flex items-center gap-4 rounded-[18px] bg-ink p-4 text-white">
          <div
            className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-full"
            style={{ background: `conic-gradient(#60a5fa 0 ${pct}%, rgb(255 255 255 / .12) ${pct}% 100%)` }}
            role="img"
            aria-label={`Tỷ lệ chuyên cần ${pct}%`}
          >
            <div className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-ink text-[17px] font-bold">{pct}%</div>
          </div>
          <div className="flex-1">
            <div className="text-[12.5px] text-[#b8c2d3]">Tỷ lệ chuyên cần</div>
            <div className="mt-0.5 text-[15px] font-semibold">
              {attended}/{total} buổi có mặt
            </div>
            <div className="mt-1.5 flex gap-3 text-xs text-[#d6deea]">
              <span>Muộn: {late}</span>
              <span>Vắng: {absent}</span>
              <span>Có phép: {excused}</span>
            </div>
          </div>
        </div>

        <section>
          <SectionTitle>Hôm nay</SectionTitle>
          <div className="flex flex-col gap-2.5">
            {today.length === 0 && <p className="text-[13px] text-muted">{query.isPending ? "Đang tải…" : "Hôm nay chưa có buổi học cần điểm danh."}</p>}
            {today.map((s) => (
              <Card key={s.id} className="flex flex-col gap-2.5">
                <div className="flex items-center gap-3">
                  <span className={cn("w-1 self-stretch rounded-sm", s.state === "present" ? "bg-success" : "bg-brand")} />
                  <div className="flex-1">
                    <div className="text-sm font-semibold">{s.subject}</div>
                    <div className="mt-0.5 text-xs text-muted">
                      {s.time} · {s.room}
                    </div>
                  </div>
                  <Badge tone={s.state === "present" ? "success" : "brand"}>
                    {s.state === "present" ? `Có mặt ${s.at ?? ""}`.trim() : s.state === "open" ? "Đang mở" : "Đã kết thúc"}
                  </Badge>
                </div>
                {s.state === "open" && (
                  <div className="flex flex-col gap-2">
                    {apiMode ? (
                      <>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={token}
                            onChange={(e) => setToken(e.target.value)}
                            placeholder="Nhập mã token QR (12 ký tự)"
                            aria-label="Mã token điểm danh"
                            className="h-11 flex-1 rounded-control border border-line-strong px-3 text-sm"
                          />
                          <Button
                            type="button"
                            disabled={!token.trim() || checkInMut.isPending}
                            onClick={() => checkInMut.mutate(s.id)}
                          >
                            <MapPin size={16} aria-hidden />
                            {checkInMut.isPending ? "Đang định vị..." : "Điểm danh GPS"}
                          </Button>
                        </div>
                        {gpsStatus && <div className="text-xs text-brand">{gpsStatus}</div>}
                        {errMsg && (
                          <div role="alert" className="rounded-control bg-danger-soft px-3 py-2 text-xs font-semibold text-danger-strong">
                            {errMsg}
                          </div>
                        )}
                      </>
                    ) : (
                      <Link href="/scan" className={buttonVariants({ className: "w-full" })}>
                        <QrCode size={18} aria-hidden />
                        Quét QR điểm danh
                      </Link>
                    )}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </section>

        <section>
          <SectionTitle>Theo môn học</SectionTitle>
          <Card className="flex flex-col gap-3.5">
            {subjects.length === 0 && <p className="text-[13px] text-muted">{query.isPending ? "Đang tải…" : "Chưa có dữ liệu chuyên cần."}</p>}
            {subjects.map((sub) => {
              const p = Math.round((sub.attended / Math.max(1, sub.total)) * 100);
              return (
                <div key={sub.name}>
                  <div className="mb-1.5 flex justify-between text-[13px]">
                    <span className="font-medium">{sub.name}</span>
                    <span className="text-muted">
                      {sub.attended}/{sub.total} buổi
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#eef1f4]">
                    <div className={cn("h-1.5 rounded-full", p < 90 ? "bg-accent" : "bg-success")} style={{ width: `${p}%` }} />
                  </div>
                </div>
              );
            })}
          </Card>
        </section>
        <p className="text-[11.5px] leading-relaxed text-muted">
          Mã điểm danh làm mới mỗi 30 giây, gắn với tài khoản và vị trí GPS phòng học (Haversine) để hạn chế điểm danh hộ.
        </p>
      </div>
    </MobileShell>
  );
}
