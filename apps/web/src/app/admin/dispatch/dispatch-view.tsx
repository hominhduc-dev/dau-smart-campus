"use client";

import { useState } from "react";
import { AdminShell, Panel } from "@/components/admin/shell";
import { PriorityBadge } from "@/components/incident-bits";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { STAFF, WEIGHTS, scoreCandidates, vn } from "@/lib/dispatch";
import { categoryByCode, roomByCode } from "@/lib/mock-data";
import { useApp } from "@/lib/store";
import { locate } from "@/lib/floorplan";

export function DispatchView() {
  const incidents = useApp((s) => s.incidents);
  const assign = useApp((s) => s.assign);
  const queue = incidents.filter((i) => ["NEW", "OVERDUE"].includes(i.status));
  const [selId, setSelId] = useState<string | undefined>(queue[0]?.id);
  const sel = incidents.find((i) => i.id === selId) ?? queue[0];

  const floor = sel ? (roomByCode(sel.roomCode)?.floor ?? locate(sel.roomCode)?.floor ?? 1) : 1;
  const rows = sel ? scoreCandidates(sel.category, floor).slice(0, 4) : [];
  const formula = `Điểm = ${vn(WEIGHTS.skill)}·Chuyên môn + ${vn(WEIGHTS.load)}·(1 − Tải việc) + ${vn(WEIGHTS.distance)}·Khoảng cách + ${vn(WEIGHTS.speed)}·Tốc độ`;

  return (
    <AdminShell
      active="dispatch"
      title="Điều phối nhân viên"
      subtitle="Gợi ý phân công bằng thuật toán chấm điểm có trọng số · người điều phối quyết định cuối cùng"
    >
      {queue.length === 0 ? (
        <Panel>
          <EmptyState title="Không còn sự cố chờ phân công" hint="Sự cố mới hoặc quá hạn sẽ xuất hiện ở đây." />
        </Panel>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
          {queue.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => setSelId(q.id)}
              aria-pressed={sel?.id === q.id}
              className={cn("rounded-[14px] bg-white p-3.5 text-left", sel?.id === q.id ? "border-2 border-brand" : "border border-line")}
            >
              <span className="flex justify-between text-xs text-muted">
                #{q.id} <PriorityBadge p={q.priority} />
              </span>
              <span className="mt-1 block text-sm font-semibold">{q.title}</span>
              <span className="mt-0.5 block text-xs text-muted">
                {q.roomCode} · cần: {categoryByCode(q.category)?.name}
              </span>
            </button>
          ))}
        </div>
      )}

      {sel && (
        <div className="flex flex-wrap items-start gap-4">
          <Panel className="flex-[3_1_560px] px-2" title={`Gợi ý phân công cho #${sel.id}`}>
            <div className="mx-3 mb-3 overflow-x-auto whitespace-nowrap rounded-lg bg-canvas px-2.5 py-2 font-mono text-xs text-[#334155]">{formula}</div>
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-0">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    {["Nhân viên", "Chuyên môn", "Tải việc", "Khoảng cách", "Tốc độ", "Tổng điểm", ""].map((h) => (
                      <th key={h} className="whitespace-nowrap border-b border-line px-3 py-2.5 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, k) => {
                    const mine = sel.assigneeId === r.staff.id && sel.status === "ASSIGNED";
                    return (
                      <tr key={r.staff.id} className="text-[13px] tabular-nums">
                        <td className="whitespace-nowrap border-b border-[#eef1f4] px-3 py-3">
                          <b>{r.staff.name}</b>
                          {k === 0 && <span className="ml-1.5 rounded bg-success-soft px-1.5 py-px text-[10.5px] font-semibold text-success-ink">Đề xuất</span>}
                          <div className="text-[11.5px] text-muted">{r.staff.team}</div>
                        </td>
                        <td className="border-b border-[#eef1f4] px-3 py-3">{vn(r.skill)}</td>
                        <td className="border-b border-[#eef1f4] px-3 py-3">{Math.round(r.load * 100)}%</td>
                        <td className="border-b border-[#eef1f4] px-3 py-3">{vn(r.distance)}</td>
                        <td className="border-b border-[#eef1f4] px-3 py-3">{vn(r.speed)}</td>
                        <td className="min-w-[150px] border-b border-[#eef1f4] px-3 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 flex-1 rounded-full bg-[#eef1f4]">
                              <div className={cn("h-2 rounded-full", k === 0 ? "bg-success" : "bg-brand")} style={{ width: `${r.score * 100}%` }} />
                            </div>
                            <b>{vn(r.score)}</b>
                          </div>
                        </td>
                        <td className="border-b border-[#eef1f4] px-3 py-3">
                          <Button
                            size="sm"
                            variant={mine ? "soft" : k === 0 ? "primary" : "outline"}
                            disabled={mine}
                            onClick={() => assign(sel.id, r.staff.id, r.staff.name, vn(r.score))}
                          >
                            {mine ? "Đã giao" : "Phân công"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>

          <div className="flex min-w-0 flex-[2_1_320px] flex-col gap-4">
            <Panel title="Khối lượng công việc hôm nay">
              <div className="flex flex-col gap-3">
                {STAFF.map((s) => {
                  const tone = !s.onShift ? "#94a3b8" : s.load >= 0.7 ? "#b91c1c" : s.load >= 0.4 ? "#b45309" : "#047857";
                  const label = !s.onShift ? "Ngoài ca" : s.load >= 0.7 ? "Gần quá tải" : s.load >= 0.4 ? "Đang xử lý" : "Sẵn sàng";
                  return (
                    <div key={s.id}>
                      <div className="mb-1 flex justify-between text-[13px]">
                        <span>
                          {s.name} · {s.team}
                        </span>
                        <span className="text-[11.5px] font-semibold" style={{ color: tone }}>
                          {label}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#eef1f4]">
                        <div className="h-1.5 rounded-full" style={{ width: `${s.load * 100}%`, background: tone }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
            <section className="rounded-card bg-ink p-5 text-white">
              <h2 className="text-[15px] font-bold">So với phân công tuần tự (mô phỏng 30 ngày)</h2>
              <div className="mt-3 flex gap-4">
                <div className="flex-1">
                  <div className="text-[26px] font-bold">−27%</div>
                  <div className="text-xs text-[#b8c2d3]">Thời gian xử lý TB</div>
                </div>
                <div className="flex-1">
                  <div className="text-[26px] font-bold">−41%</div>
                  <div className="text-xs text-[#b8c2d3]">Sự cố quá hạn SLA</div>
                </div>
              </div>
              <p className="mt-2.5 text-[11.5px] text-[#9aa6b8]">Số liệu minh hoạ – thay bằng kết quả chạy trình mô phỏng ở giai đoạn đánh giá (RQ3).</p>
            </section>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
