"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { QrCode } from "lucide-react";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { buttonVariants } from "@/components/ui/button";
import { Badge, Card, SectionTitle } from "@/components/ui/primitives";
import { apiMode, fetchAttendanceSummary } from "@/lib/api";
import { cn } from "@/lib/cn";
import { ATTENDANCE_SUBJECTS, ATTENDANCE_TODAY } from "@/lib/future-data";

export function AttendanceView() {
  const query = useQuery({
    queryKey: ["attendance-summary"],
    queryFn: fetchAttendanceSummary,
    enabled: apiMode,
  });

  const data = apiMode ? query.data : undefined;
  const attended = data?.attended ?? 32;
  const total = data?.total ?? 34;
  const pct = data?.pct ?? Math.round((attended / Math.max(1, total)) * 100);
  const late = data?.late ?? 1;
  const absent = data?.absent ?? 2;
  const excused = data?.excused ?? 1;

  const today = data?.today ?? ATTENDANCE_TODAY.map((s, idx) => ({ id: `demo-${idx}`, subject: s.subject, time: s.time, room: s.room, active: s.state === "open", state: s.state, at: "at" in s ? (s.at ?? null) : null }));
  const subjects = data?.subjects ?? ATTENDANCE_SUBJECTS.map(([name, a, t]) => ({ name, attended: a, total: t }));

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
                  <Link href="/scan" className={buttonVariants({ className: "w-full" })}>
                    <QrCode size={18} aria-hidden />
                    Quét QR điểm danh
                  </Link>
                )}
              </Card>
            ))}
          </div>
        </section>

        <section>
          <SectionTitle>Theo môn học</SectionTitle>
          <Card className="flex flex-col gap-3.5">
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
          Mã điểm danh làm mới mỗi 30 giây, gắn với tài khoản và vị trí phòng học để hạn chế điểm danh hộ.
        </p>
      </div>
    </MobileShell>
  );
}
