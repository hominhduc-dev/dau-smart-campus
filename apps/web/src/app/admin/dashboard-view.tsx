"use client";

import Link from "next/link";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Sparkles } from "lucide-react";
import { AdminShell, Kpi, Panel } from "@/components/admin/shell";
import { PriorityBadge, SlaCountdown, StatusBadge } from "@/components/incident-bits";
import { buttonVariants } from "@/components/ui/button";
import { useApp } from "@/lib/store";

/** Số liệu 30 ngày – giả lập */
const BY_FLOOR = [
  { floor: "T1", n: 21 },
  { floor: "T2", n: 26 },
  { floor: "T3", n: 31 },
  { floor: "T4", n: 14 },
  { floor: "T5", n: 12 },
  { floor: "T6", n: 11 },
  { floor: "T7", n: 6 },
  { floor: "T8", n: 7 },
];

export function DashboardView() {
  const incidents = useApp((s) => s.incidents);
  const open = incidents.filter((i) => i.status !== "RESOLVED");
  const overdue = incidents.filter((i) => i.status === "OVERDUE").length;
  const needAction = incidents.filter((i) => ["NEW", "OVERDUE"].includes(i.status));
  const max = Math.max(...BY_FLOOR.map((b) => b.n));

  return (
    <AdminShell
      active="dashboard"
      title="Tổng quan vận hành"
      subtitle="30 ngày gần nhất · số liệu thống kê là dữ liệu giả lập"
      actions={
        <Link href="/admin/alerts" className={buttonVariants({ variant: "accent", size: "md" })}>
          Phát thông báo khẩn
        </Link>
      }
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        <Kpi label="Sự cố đang mở" value={String(open.length)} hint={`${overdue} quá hạn SLA`} hintClass={overdue ? "text-danger font-semibold" : ""} />
        <Kpi label="Tỷ lệ đạt SLA" value="92%" hint="118 / 128 sự cố trong hạn" hintClass="text-success" />
        <Kpi label="Thời gian xử lý TB" value="3,2h" hint="▼ 0,6h so với kỳ trước" hintClass="text-success" />
        <Kpi label="Đánh giá hài lòng" value="4,6/5" hint="96 lượt đánh giá" />
      </div>

      <div className="flex flex-wrap gap-4">
        <Panel title="Sự cố theo tầng (30 ngày)" className="flex-[3_1_420px]">
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={BY_FLOOR} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                <CartesianGrid vertical={false} stroke="#eef1f4" />
                <XAxis dataKey="floor" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#556070" }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#556070" }} />
                <Tooltip cursor={{ fill: "#f3f5f7" }} formatter={(v) => [`${v} sự cố`, "Số lượng"]} />
                <Bar dataKey="n" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {BY_FLOOR.map((b) => (
                    <Cell key={b.floor} fill={b.n === max ? "#c2410c" : "#1e40af"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Tỷ lệ sự cố theo danh mục" className="flex-[2_1_300px]">
          <div className="flex flex-col gap-3.5">
            {[
              ["Điện", 31],
              ["Âm thanh – hình ảnh", 27],
              ["Mạng & CNTT", 22],
              ["Nước", 18],
              ["Điện lạnh", 14],
            ].map(([l, n]) => (
              <div key={l}>
                <div className="mb-1.5 flex justify-between text-[13px]">
                  <span>{l}</span>
                  <b>{n}</b>
                </div>
                <div className="h-2 rounded-full bg-[#eef1f4]">
                  <div className="h-2 rounded-full bg-brand" style={{ width: `${((n as number) / 31) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <Panel
          title="Cần điều phối ngay"
          className="flex-[3_1_520px] px-2 pb-2"
          action={
            <Link href="/admin/incidents" className="pr-3 text-[13px] font-semibold text-brand">
              Xem tất cả
            </Link>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0">
              <thead>
                <tr className="text-left text-xs text-muted">
                  {["Mã", "Sự cố", "Vị trí", "Ưu tiên", "Trạng thái", "SLA"].map((h) => (
                    <th key={h} className="whitespace-nowrap border-b border-line px-3 py-2.5 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {needAction.map((i) => (
                  <tr key={i.id} className="text-[13px]">
                    <td className="border-b border-[#eef1f4] px-3 py-3 font-semibold">
                      <Link href="/admin/dispatch" className="text-brand">
                        #{i.id}
                      </Link>
                    </td>
                    <td className="border-b border-[#eef1f4] px-3 py-3">{i.title}</td>
                    <td className="whitespace-nowrap border-b border-[#eef1f4] px-3 py-3 text-muted">{i.roomCode}</td>
                    <td className="border-b border-[#eef1f4] px-3 py-3">
                      <PriorityBadge p={i.priority} />
                    </td>
                    <td className="border-b border-[#eef1f4] px-3 py-3">
                      <StatusBadge s={i.status} />
                    </td>
                    <td className="whitespace-nowrap border-b border-[#eef1f4] px-3 py-3">
                      <SlaCountdown minutes={i.slaRemainingMin} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <section className="flex flex-[2_1_300px] flex-col gap-3 rounded-card bg-ink p-5 text-white">
          <h2 className="flex items-center gap-2 text-[15px] font-bold">
            <Sparkles className="h-[18px] w-[18px]" /> Đề xuất tối ưu từ AI
          </h2>
          {[
            "Tầng 3 có nhiều sự cố nhất – rà soát thiết bị dãy phòng P.302–P.312.",
            "Máy chiếu P.302 hỏng 5 lần trong 90 ngày – đề xuất thay thế thay vì sửa tiếp.",
            "Tổ điện đang quá tải 75% – cân nhắc điều thêm người hỗ trợ ca chiều.",
          ].map((t) => (
            <p key={t} className="rounded-xl bg-white/[.08] p-3 text-[13px] leading-relaxed">
              {t}
            </p>
          ))}
        </section>
      </div>
    </AdminShell>
  );
}
