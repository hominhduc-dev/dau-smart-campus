"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AdminShell, Kpi, Panel } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { Button } from "@/components/ui/button";
import { apiMode } from "@/lib/api";
import { campusApi } from "@/lib/campus-api";
import { cn } from "@/lib/cn";
import { ATTENDANCE_CLASSES, ATTENDANCE_WEEKLY } from "@/lib/future-data";

export function AdminAttendanceView() {
  const [faculty, setFaculty] = useState("all");
  const { data: remoteAtt } = useQuery({
    queryKey: ["campus-attendance"],
    queryFn: campusApi.attendance,
    enabled: apiMode,
  });
  const classes =
    apiMode && remoteAtt
      ? remoteAtt.classStats.map((c) => ({
          cls: c.className,
          lecturer: c.lecturer,
          rate: c.rate,
          absent20: c.absentOver20,
          suspect: c.suspectCount,
        }))
      : ATTENDANCE_CLASSES;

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
            className="h-10 w-[180px] rounded-control border border-line bg-white px-3 text-[13.5px] text-ink outline-none focus:border-brand"
          >
            <option value="all">Tất cả khoa</option>
            <option value="kt">Khoa Kiến trúc</option>
            <option value="xd">Khoa Xây dựng</option>
            <option value="cntt">Khoa CNTT</option>
          </select>
          <Button variant="outline">Xuất Excel</Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Kpi label="Chuyên cần toàn trường" value="90,4%" hint="Tuần này" />
        <Kpi label="Phiên điểm danh đã mở" value="1.286" hint="Học kỳ này" />
        <Kpi label="SV vắng quá 20%" value="74" hint="Cần cảnh báo học vụ" hintClass="text-danger" />
        <Kpi label="Lượt quét bị chặn" value="19" hint="Sai vị trí hoặc mã hết hạn" hintClass="text-danger" />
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
          <p className="px-3 pt-2 text-[11.5px] text-muted">
            Phiên nghi vấn: nhiều lượt quét cùng thiết bị hoặc quét ngoài vị trí phòng học.
          </p>
        </Panel>
      </div>
    </AdminShell>
  );
}
