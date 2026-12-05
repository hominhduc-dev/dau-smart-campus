"use client";

import { useState } from "react";
import { Check, Plus, Sparkles } from "lucide-react";
import { AdminShell, Panel } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { FutureTag } from "@/components/future/future-tag";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { MAINT_AI, MAINT_PLANS, MAINT_WEEK, type MaintKind } from "@/lib/future-data";

const KIND_CLS: Record<MaintKind, string> = {
  dien: "bg-warn-soft text-accent-ink",
  lanh: "bg-brand-soft text-brand-ink",
  av: "bg-violet-soft text-violet",
  pccc: "bg-danger-soft text-danger-strong",
  it: "bg-success-soft text-success-ink",
};

export function MaintenanceView() {
  const [taken, setTaken] = useState<Record<number, boolean>>({});

  return (
    <AdminShell
      active="maintenance"
      title="Bảo trì định kỳ"
      subtitle={
        <>
          Tuần 07–13/12/2026 · 8 công việc · Nhắc lịch tự động qua BullMQ <FutureTag className="ml-1 align-middle" />
        </>
      }
      actions={
        <Button>
          <Plus size={16} aria-hidden />
          Tạo lịch bảo trì
        </Button>
      }
    >
      <section className="overflow-x-auto rounded-card border border-line bg-white p-3">
        <div className="grid min-w-[880px] grid-cols-7 gap-2">
          {MAINT_WEEK.map(([label, tasks], i) => (
            <div key={label} className="flex min-h-[150px] flex-col gap-1.5 rounded-control bg-canvas p-2">
              <div className={cn("px-1 pb-1 text-xs font-semibold", i === 0 ? "text-brand" : "text-[#334155]")}>{label}</div>
              {tasks.map(([t, w, k]) => (
                <div key={t} className={cn("rounded-lg px-2 py-1.5 text-[11.5px] leading-snug", KIND_CLS[k])}>
                  <b className="block text-xs">{t}</b>
                  {w}
                </div>
              ))}
              {tasks.length === 0 && <div className="px-1 text-[11.5px] text-muted">Không có lịch</div>}
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-start gap-4">
        <Panel title="Lịch bảo trì theo nhóm thiết bị" className="flex-[2_1_560px] px-2 pb-2">
          <Table head={["Nhóm thiết bị", "Số lượng", "Chu kỳ", "Lần tới", "Phụ trách", "Tiến độ kỳ này"]}>
            {MAINT_PLANS.map(([g, n, c, next, who, pct]) => (
              <tr key={g}>
                <Td className="whitespace-nowrap font-semibold">{g}</Td>
                <Td className="tabular-nums">{n}</Td>
                <Td className="whitespace-nowrap">{c}</Td>
                <Td>{next}</Td>
                <Td className="whitespace-nowrap text-muted">{who}</Td>
                <Td className="min-w-[140px]">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 rounded-full bg-[#eef1f4]">
                      <div className={cn("h-1.5 rounded-full", pct === 100 ? "bg-success" : "bg-brand")} style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-9 text-right text-xs tabular-nums">{pct}%</span>
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        </Panel>

        <Panel title="Đề xuất bảo trì phòng ngừa (AI)" className="flex-[1_1_300px]">
          <ul className="flex flex-col gap-3">
            {MAINT_AI.map((a, i) => (
              <li key={a.t} className="rounded-control border border-violet/15 bg-violet-soft/60 p-3">
                <div className="flex items-center gap-1.5 text-[13.5px] font-semibold">
                  <Sparkles size={15} className="text-violet" aria-hidden />
                  {a.t}
                </div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{a.why}</p>
                <Button
                  size="sm"
                  variant={taken[i] ? "soft" : "primary"}
                  className={cn("mt-2", !taken[i] && "bg-violet hover:bg-violet/90")}
                  onClick={() => setTaken({ ...taken, [i]: true })}
                  disabled={taken[i]}
                >
                  {taken[i] && <Check size={14} aria-hidden />}
                  {taken[i] ? "Đã thêm vào lịch" : "Thêm vào lịch"}
                </Button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </AdminShell>
  );
}
