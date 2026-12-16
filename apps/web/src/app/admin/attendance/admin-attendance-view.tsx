"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AdminShell, Kpi, Panel } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { Button } from "@/components/ui/button";
import { apiMode, fetchAttendanceSummary } from "@/lib/api";
import { cn } from "@/lib/cn";
import { ATTENDANCE_CLASSES, ATTENDANCE_WEEKLY } from "@/lib/future-data";

export function AdminAttendanceView() {
  const [faculty, setFaculty] = useState("all");
  const { data: live } = useQuery({
    queryKey: ["attendance-summary"],
    queryFn: () => fetchAttendanceSummary(),
    enabled: apiMode,
  });
  const classes = apiMode
    ? (live?.subjects ?? []).map((s) => {
        const rate = s.total > 0 ? Math.round((s.attended / s.total) * 100) : 0;
        return { cls: s.name, lecturer: `${s.attended}/${s.total} buổi`, rate, absent20: s.total - s.attended, suspect: 0 };
      })
    : ATTENDANCE_CLASSES;
  const kpiRate = apiMode ? `${live?.pct ?? 0}%` : "90,4%";
  const kpiSessions = apiMode ? String(live?.total ?? 0) : "1.286";
  const kpiAbsent = apiMode ? String(live?.absent ?? 0) : "74";
  const kpiLate = apiMode ? String(live?.late ?? 0) : "19";

  return (
    <AdminShell
      active="attendanceStats"
      title="Thống kê điểm danh"
      subtitle="Học kỳ I 2026–2027 · dữ liệu từ các phiên điểm danh QR do giảng viên mở"
      actions={
        <>
          <select
            aria-label="Lọc theo khoa"
            value={faculty}
            onChange={(e) => setFaculty(e.target.value)}
            className="h-11 flex-1 rounded-control border border-line bg-white px-3 text-[13.5px] text-ink outline-none focus:border-brand sm:w-[180px] sm:flex-none"
          >
            <option value="all">Tất cả khoa</option>
            <option value="kt">Khoa Kiến trúc</option>
            <option value="xd">Khoa Xây dựng</option>
            <option value="cntt">Khoa CNTT</option>
          </select>
          <Button variant="outline" className="h-11 shrink-0">
            Xuất Excel
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Kpi label="Chuyên cần toàn trường" value={kpiRate} hint="Dữ liệu điểm danh QR" />
        <Kpi label="Lượt điểm danh ghi nhận" value={kpiSessions} hint="Học kỳ này" />
        <Kpi label={apiMode ? "Lượt vắng mặt" : "SV vắng quá 20%"} value={kpiAbsent} hint="Cần theo dõi học vụ" hintClass="text-danger" />
        <Kpi label={apiMode ? "Lượt đi muộn" : "Lượt quét bị chặn"} value={kpiLate} hint={apiMode ? "Điểm danh sau giờ" : "Sai vị trí hoặc mã hết hạn"} hintClass="text-danger" />
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <Panel title="Tỷ lệ chuyên cần theo tuần" className="flex-[1_1_360px]">
          <div className="flex h-[220px] items-end gap-2.5 pt-6">
            {ATTENDANCE_WEEKLY.map((w) => (
              <div key={w.week} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="text-[11px] font-semibold tabular-nums text-muted">{w.pct}%</span>
                <div className="flex h-[150px] w-full items-end">
                  <div
                    className={cn("w-full rounded-t-md", w.alert ? "bg-accent" : "bg-brand")}
                    style={{ height: `${Math.max(20, (w.pct - 60) * 3.8)}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-muted">{w.week}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Lớp cần chú ý" className="flex-[1.5_1_480px] px-2 pb-2">
          <div className="divide-y divide-[#eef1f4] px-2 md:hidden">
            {classes.map((c) => (
              <div key={c.cls} className="flex flex-col gap-1 py-3 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-ink">{c.cls}</div>
                    <div className="text-xs text-muted">{c.lecturer}</div>
                  </div>
                  <span className={cn("shrink-0 text-sm font-bold tabular-nums", c.rate < 85 ? "text-danger" : c.rate < 90 ? "text-accent-ink" : "text-success")}>
                    {c.rate}%
                  </span>
                </div>
                <div className="flex gap-4 text-xs text-muted tabular-nums">
                  <span>SV vắng &gt; 20%: <b className="text-ink">{c.absent20}</b></span>
                  <span>Phiên nghi vấn: <b className="text-ink">{c.suspect}</b></span>
                </div>
              </div>
            ))}
          </div>
          <div className="hidden md:block">
            <Table head={["Lớp học phần", "Giảng viên", "Chuyên cần", "SV vắng > 20%", "Phiên nghi vấn"]}>
              {classes.map((c) => (
                <tr key={c.cls}>
                  <Td className="font-semibold">{c.cls}</Td>
                  <Td className="text-muted">{c.lecturer}</Td>
                  <Td className={cn("font-bold tabular-nums", c.rate < 85 ? "text-danger" : c.rate < 90 ? "text-accent-ink" : "text-success")}>
                    {c.rate}%
                  </Td>
                  <Td className="tabular-nums">{c.absent20}</Td>
                  <Td className="tabular-nums">{c.suspect}</Td>
                </tr>
              ))}
            </Table>
          </div>
          <p className="px-3 pt-2 text-[11.5px] text-muted">
            Phiên nghi vấn: nhiều lượt quét cùng thiết bị hoặc quét ngoài vị trí phòng học.
          </p>
        </Panel>
      </div>
    </AdminShell>
  );
}
