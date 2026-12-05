"use client";

import Link from "next/link";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { AdminShell, Panel } from "@/components/admin/shell";
import { PhotoPlaceholder, PriorityBadge, SlaCountdown, StatusBadge } from "@/components/incident-bits";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { STATUS } from "@/lib/labels";
import { categoryByCode, userById } from "@/lib/mock-data";
import { useApp } from "@/lib/store";
import type { IncidentStatus } from "@/lib/types";

const LIFECYCLE: IncidentStatus[] = ["NEW", "ASSIGNED", "IN_PROGRESS", "AWAITING_CONFIRMATION", "RESOLVED"];
const FILTERS = ["Tất cả", "Đang mở", "Quá hạn", "Đã đóng"] as const;

export function IncidentsAdmin() {
  const incidents = useApp((s) => s.incidents);
  const transition = useApp((s) => s.transition);
  const [sel, setSel] = useState("SC-0128");
  const [f, setF] = useState<(typeof FILTERS)[number]>("Tất cả");
  const [q, setQ] = useState("");

  const list = incidents.filter((i) => {
    const okF =
      f === "Tất cả" ||
      (f === "Đang mở" && i.status !== "RESOLVED") ||
      (f === "Quá hạn" && i.status === "OVERDUE") ||
      (f === "Đã đóng" && i.status === "RESOLVED");
    const okQ = !q || `${i.id} ${i.title} ${i.roomCode}`.toLowerCase().includes(q.toLowerCase());
    return okF && okQ;
  });
  const d = incidents.find((i) => i.id === sel) ?? list[0];
  const idx = d ? (d.status === "OVERDUE" ? 2 : LIFECYCLE.indexOf(d.status === "ACCEPTED" ? "ASSIGNED" : d.status === "ON_HOLD" ? "IN_PROGRESS" : d.status)) : 0;

  return (
    <AdminShell
      active="incidents"
      title="Quản lý sự cố"
      subtitle={`${incidents.filter((i) => i.status !== "RESOLVED").length} sự cố đang mở · ${incidents.filter((i) => i.status === "OVERDUE").length} quá hạn SLA`}
      actions={<Button variant="outline">Xuất báo cáo</Button>}
    >
      <div className="flex flex-wrap gap-2">
        <label htmlFor="q" className="sr-only">
          Tìm sự cố
        </label>
        <input
          id="q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm theo mã, mô tả, phòng…"
          className="h-10 flex-[1_1_240px] rounded-[10px] border border-line-strong bg-white px-3 text-[13px]"
        />
        {FILTERS.map((x) => (
          <button
            key={x}
            type="button"
            aria-pressed={f === x}
            onClick={() => setF(x)}
            className={cn("h-10 rounded-[10px] border px-3.5 text-[13px] font-medium", f === x ? "border-ink bg-ink text-white" : "border-line-strong bg-white")}
          >
            {x}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <Panel className="flex-[3_1_560px] p-2">
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0">
              <thead>
                <tr className="text-left text-xs text-muted">
                  {["Mã", "Sự cố", "Vị trí", "Ưu tiên", "Trạng thái", "Phụ trách", "SLA"].map((h) => (
                    <th key={h} className="whitespace-nowrap border-b border-line px-3 py-2.5 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((i) => (
                  <tr key={i.id} onClick={() => setSel(i.id)} className={cn("cursor-pointer text-[13px]", d?.id === i.id && "bg-[#f5f7ff]")}>
                    <td className="whitespace-nowrap border-b border-[#eef1f4] px-3 py-3">
                      <button type="button" onClick={() => setSel(i.id)} className="font-semibold text-brand">
                        #{i.id}
                      </button>
                    </td>
                    <td className="min-w-[190px] border-b border-[#eef1f4] px-3 py-3">
                      {i.title}
                      {i.duplicates > 0 && <span className="ml-1.5 rounded bg-violet-soft px-1.5 py-px text-[10.5px] text-violet">+{i.duplicates} trùng</span>}
                    </td>
                    <td className="whitespace-nowrap border-b border-[#eef1f4] px-3 py-3 text-muted">{i.roomCode}</td>
                    <td className="border-b border-[#eef1f4] px-3 py-3">
                      <PriorityBadge p={i.priority} />
                    </td>
                    <td className="border-b border-[#eef1f4] px-3 py-3">
                      <StatusBadge s={i.status} />
                    </td>
                    <td className="whitespace-nowrap border-b border-[#eef1f4] px-3 py-3">{userById(i.assigneeId)?.name ?? "—"}</td>
                    <td className="whitespace-nowrap border-b border-[#eef1f4] px-3 py-3">{i.status === "RESOLVED" ? "—" : <SlaCountdown minutes={i.slaRemainingMin} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        {d && (
          <aside className="flex min-w-0 flex-[2_1_340px] flex-col gap-3.5 rounded-card border border-line bg-white p-5">
            <div className="flex justify-between gap-2 text-[12.5px] text-muted">
              <span>
                #{d.id} · báo lúc {d.createdAt} bởi {userById(d.reporterId)?.name}
              </span>
              <StatusBadge s={d.status} />
            </div>
            <h2 className="text-[19px] font-bold leading-snug">{d.title}</h2>
            <p className="text-[13px] text-[#334155]">{d.description}</p>
            {d.photos > 0 && (
              <div className="flex gap-2">
                {Array.from({ length: Math.min(d.photos, 3) }).map((_, k) => (
                  <PhotoPlaceholder key={k} className="h-[76px] flex-1" />
                ))}
              </div>
            )}
            {d.ai && (
              <div className="flex flex-col gap-1.5 rounded-xl border border-[#ddd6fe] bg-[#f5f3ff] p-3">
                <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-violet">
                  <Sparkles className="h-3.5 w-3.5" />
                  {d.ai.source === "LLM" ? "Phân tích AI" : "Luật dự phòng"} · độ tin cậy {d.ai.confidence.toFixed(2).replace(".", ",")}
                </div>
                <div className="text-[13px]">
                  Loại: <b>{categoryByCode(d.ai.category)?.name}</b> · Mức độ: <PriorityBadge p={d.ai.priority} />
                </div>
                <div className="text-[13px] leading-relaxed">{d.ai.note}</div>
              </div>
            )}
            <div>
              <div className="mb-2 text-[12.5px] font-semibold text-muted">Vòng đời sự cố</div>
              <div className="flex gap-1">
                {LIFECYCLE.map((s, k) => (
                  <div key={s} className="flex-1">
                    <div className={cn("h-[5px] rounded-full", k < idx ? "bg-success" : k === idx ? (d.status === "OVERDUE" ? "bg-danger" : "bg-[#b45309]") : "bg-line")} />
                    <div className="mt-1 text-[10.5px] text-muted">{STATUS[s].label}</div>
                  </div>
                ))}
              </div>
            </div>
            <ol className="flex flex-col gap-1 border-t border-[#eef1f4] pt-3 text-xs text-muted">
              {d.history.map((h, k) => (
                <li key={k}>
                  <b className="text-ink">{h.at}</b> · {STATUS[h.status].label} · {h.by}
                  {h.note ? ` · ${h.note}` : ""}
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap gap-2">
              {["NEW", "OVERDUE"].includes(d.status) ? (
                <Link href="/admin/dispatch" className={buttonVariants({ className: "flex-[1_1_140px]" })}>
                  Điều phối nhân viên
                </Link>
              ) : (
                <Link href={`/incidents/${d.id}`} className={buttonVariants({ variant: "outline", className: "flex-[1_1_140px]" })}>
                  Mở luồng trao đổi
                </Link>
              )}
              {d.status === "AWAITING_CONFIRMATION" && (
                <Button variant="success" className="flex-[1_1_120px]" onClick={() => transition(d.id, "RESOLVED", "Quản lý đóng thay người báo")}>
                  Đóng sự cố
                </Button>
              )}
            </div>
          </aside>
        )}
      </div>
    </AdminShell>
  );
}
