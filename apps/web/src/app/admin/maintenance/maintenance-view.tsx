"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Plus, Sparkles } from "lucide-react";
import { AdminShell, Panel } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { apiMode, createMaintenanceTask, fetchMaintenance, updateMaintenanceTask, type ApiMaintenanceSuggestion, type MaintKind } from "@/lib/api";
import { cn } from "@/lib/cn";
import { MAINT_AI, MAINT_PLANS, MAINT_WEEK } from "@/lib/future-data";

const KIND_CLS: Record<MaintKind, string> = {
  dien: "bg-warn-soft text-accent-ink",
  lanh: "bg-brand-soft text-brand-ink",
  av: "bg-violet-soft text-violet",
  pccc: "bg-danger-soft text-danger-strong",
  it: "bg-success-soft text-success-ink",
};

const DOW_VI = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

export function MaintenanceView() {
  const qc = useQueryClient();
  const [weekStart, setWeekStart] = useState("2026-12-07");
  const [taken, setTaken] = useState<Record<number, boolean>>({});
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<MaintKind>("dien");
  const [team, setTeam] = useState("Tổ điện");
  const [date, setDate] = useState("2026-12-07");
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);

  useEffect(() => {
    if (!apiMode) return;
    const id = requestAnimationFrame(() => {
      const today = new Date().toISOString().slice(0, 10);
      setWeekStart(today);
      setDate(today);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const query = useQuery({
    queryKey: ["maintenance", weekStart],
    queryFn: () => fetchMaintenance(weekStart),
    enabled: apiMode,
  });

  const addTaskMut = useMutation({
    mutationFn: (input: Parameters<typeof createMaintenanceTask>[0]) => createMaintenanceTask(input, crypto.randomUUID()),
    onSuccess: () => {
      setShowForm(false);
      setTitle("");
      void qc.invalidateQueries({ queryKey: ["maintenance", weekStart] });
    },
  });

  const doneMut = useMutation({
    mutationFn: (id: string) => updateMaintenanceTask(id, "DONE"),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["maintenance", weekStart] }),
  });

  const weekColumns = apiMode
    ? Array.from({ length: 7 }, (_, i) => {
        const d = new Date(`${weekStart}T00:00:00Z`);
        d.setUTCDate(d.getUTCDate() + i);
        const iso = d.toISOString().slice(0, 10);
        const label = `${DOW_VI[d.getUTCDay()]} · ${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
        const tasks = (query.data?.weekTasks ?? []).filter((t) => t.scheduledDate === iso);
        return { label, tasks };
      })
    : MAINT_WEEK.map(([label, tasks]) => ({
        label,
        tasks: tasks.map(([t, w, k]) => ({
          id: t,
          title: t,
          scheduledTime: "",
          assigneeTeam: w,
          kind: k,
          status: "SCHEDULED" as const,
        })),
      }));

  const plans = apiMode
    ? (query.data?.plans ?? []).map((p) => [p.groupName, p.deviceCount, p.cycleLabel, p.nextDate.slice(5).split("-").reverse().join("/"), p.assigneeTeam, p.progressPct] as const)
    : MAINT_PLANS;

  const suggestions: ApiMaintenanceSuggestion[] = apiMode
    ? (query.data?.suggestions ?? [])
    : MAINT_AI.map((a, i) => ({
        key: String(i),
        title: a.t,
        why: a.why,
        kind: "av" as MaintKind,
        assigneeTeam: "KTV âm thanh – hình ảnh",
        added: !!taken[i],
      }));

  const selectedDay = weekColumns[selectedDayIdx] ?? weekColumns[0];

  return (
    <AdminShell
      active="maintenance"
      title="Bảo trì định kỳ"
      subtitle={
        <>
          {apiMode ? `${query.data?.tasks.length ?? 0} công việc · Dữ liệu trực tiếp từ API` : "Tuần 07–13/12/2026 · 14 công việc · Nhắc lịch tự động qua BullMQ"}
        </>
      }
      actions={
        <Button onClick={() => setShowForm((v) => !v)}>
          <Plus size={16} aria-hidden />
          Tạo lịch bảo trì
        </Button>
      }
    >
      {/* Mobile tuần theo ngày */}
      <section className="rounded-card border border-line bg-white p-3 md:hidden">
        <div className="flex gap-1.5 overflow-x-auto pb-2" role="tablist" aria-label="Chọn ngày trong tuần">
          {weekColumns.map((col, idx) => {
            const active = idx === selectedDayIdx;
            return (
              <button
                key={col.label}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedDayIdx(idx)}
                className={cn(
                  "flex min-h-11 shrink-0 items-center gap-1.5 rounded-control border px-3 text-xs font-semibold",
                  active ? "border-brand bg-brand text-white" : "border-line bg-canvas text-ink",
                )}
              >
                <span>{col.label}</span>
                {col.tasks.length > 0 && (
                  <span className={cn("rounded-full px-1.5 py-0.5 text-[10.5px] tabular-nums", active ? "bg-white/20 text-white" : "bg-white text-muted")}>
                    {col.tasks.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-1 flex flex-col gap-2">
          {selectedDay?.tasks.map((t) => (
            <div key={t.id} className={cn("rounded-control px-3 py-2.5 text-xs leading-snug", KIND_CLS[t.kind], t.status === "DONE" && "opacity-60")}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <b className={cn("block text-[13.5px]", t.status === "DONE" && "line-through")}>{t.title}</b>
                  <div className="mt-0.5">
                    {t.assigneeTeam}
                    {t.scheduledTime ? ` · ${t.scheduledTime}` : ""}
                  </div>
                </div>
                {apiMode && t.status !== "DONE" && (
                  <button
                    type="button"
                    onClick={() => doneMut.mutate(t.id)}
                    className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg bg-white/90 px-3 text-xs font-semibold text-success-ink"
                  >
                    <Check size={14} aria-hidden />
                    Xong
                  </button>
                )}
              </div>
            </div>
          ))}
          {(!selectedDay || selectedDay.tasks.length === 0) && (
            <p className="rounded-control bg-canvas px-3 py-4 text-center text-[13px] text-muted">Không có lịch bảo trì trong ngày này.</p>
          )}
        </div>
      </section>

      {/* Desktop 7 cột */}
      <section className="hidden overflow-x-auto rounded-card border border-line bg-white p-3 md:block">
        <div className="grid min-w-[880px] grid-cols-7 gap-2">
          {weekColumns.map((col, i) => (
            <div key={col.label} className="flex min-h-[150px] flex-col gap-1.5 rounded-control bg-canvas p-2">
              <div className={cn("px-1 pb-1 text-xs font-semibold", i === 0 ? "text-brand" : "text-[#334155]")}>{col.label}</div>
              {col.tasks.map((t) => (
                <div key={t.id} className={cn("rounded-lg px-2 py-1.5 text-[11.5px] leading-snug", KIND_CLS[t.kind], t.status === "DONE" && "opacity-60")}>
                  <b className={cn("block text-xs", t.status === "DONE" && "line-through")}>{t.title}</b>
                  <div>
                    {t.assigneeTeam}
                    {t.scheduledTime ? ` · ${t.scheduledTime}` : ""}
                  </div>
                  {apiMode && t.status !== "DONE" && (
                    <button
                      type="button"
                      onClick={() => doneMut.mutate(t.id)}
                      className="mt-1 inline-flex items-center gap-1 rounded bg-white/80 px-1.5 py-0.5 text-[10.5px] font-semibold text-success-ink"
                    >
                      <Check size={11} aria-hidden />
                      Xong
                    </button>
                  )}
                </div>
              ))}
              {col.tasks.length === 0 && <div className="px-1 text-[11.5px] text-muted">Không có lịch</div>}
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-start gap-4">
        <Panel title="Lịch bảo trì theo nhóm thiết bị" className="flex-[2_1_560px] px-2 pb-2">
          <div className="divide-y divide-[#eef1f4] px-2 md:hidden">
            {plans.map(([g, n, c, next, who, pct]) => (
              <div key={g} className="flex flex-col gap-1.5 py-3 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-[14px] font-semibold text-ink">{g}</div>
                  <span className="shrink-0 text-xs font-bold tabular-nums text-ink">{pct}%</span>
                </div>
                <div className="flex flex-wrap gap-x-3 text-xs text-muted">
                  <span>{n} thiết bị</span>
                  <span>Chu kỳ: {c}</span>
                  <span>Lần tới: {next}</span>
                  <span>{who}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#eef1f4]">
                  <div className={cn("h-1.5 rounded-full", pct === 100 ? "bg-success" : "bg-brand")} style={{ width: `${pct}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="hidden md:block">
            <Table head={["Nhóm thiết bị", "Số lượng", "Chu kỳ", "Lần tới", "Phụ trách", "Tiến độ kỳ này"]}>
              {plans.map(([g, n, c, next, who, pct]) => (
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
          </div>
        </Panel>

        <Panel title="Đề xuất bảo trì phòng ngừa (AI)" className="flex-[1_1_300px]">
          <ul className="flex flex-col gap-3">
            {suggestions.map((a, i) => (
              <li key={a.key} className="rounded-control border border-violet/15 bg-violet-soft/60 p-3">
                <div className="flex items-center gap-1.5 text-[13.5px] font-semibold">
                  <Sparkles size={15} className="text-violet" aria-hidden />
                  {a.title}
                </div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{a.why}</p>
                <Button
                  size="sm"
                  variant={a.added ? "soft" : "primary"}
                  className={cn("mt-2", !a.added && "bg-violet hover:bg-violet/90")}
                  onClick={() => {
                    if (!apiMode) {
                      setTaken({ ...taken, [i]: true });
                      return;
                    }
                    addTaskMut.mutate({
                      title: a.title,
                      kind: a.kind,
                      scheduledDate: weekStart,
                      assigneeTeam: a.assigneeTeam,
                      roomCode: a.roomCode,
                      equipmentCode: a.equipmentCode,
                      source: "AI_SUGGESTION",
                      notes: a.why,
                    });
                  }}
                  disabled={a.added || addTaskMut.isPending}
                >
                  {a.added && <Check size={14} aria-hidden />}
                  {a.added ? "Đã thêm vào lịch" : "Thêm vào lịch"}
                </Button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Modal open={showForm} onClose={() => setShowForm(false)} label="Thêm công việc bảo trì" title="Thêm công việc bảo trì">
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            if (!apiMode) {
              setShowForm(false);
              return;
            }
            addTaskMut.mutate({ title: title.trim(), kind, scheduledDate: date, assigneeTeam: team, source: "MANUAL" });
          }}
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tên công việc bảo trì..."
            className="h-11 rounded-control border border-line-strong px-3 text-sm"
            required
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <select value={kind} onChange={(e) => setKind(e.target.value as MaintKind)} className="h-11 rounded-control border border-line-strong bg-white px-3 text-sm">
              <option value="dien">Điện</option>
              <option value="lanh">Điện lạnh</option>
              <option value="av">Âm thanh – hình ảnh</option>
              <option value="pccc">PCCC</option>
              <option value="it">CNTT</option>
            </select>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-11 rounded-control border border-line-strong px-3 text-sm" />
          </div>
          <input
            type="text"
            value={team}
            onChange={(e) => setTeam(e.target.value)}
            placeholder="Tổ phụ trách"
            className="h-11 rounded-control border border-line-strong px-3 text-sm"
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
              Huỷ
            </Button>
            <Button type="submit" disabled={addTaskMut.isPending}>
              Lưu lịch
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
