"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Plus, Sparkles } from "lucide-react";
import { AdminShell, Panel } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { Button } from "@/components/ui/button";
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
      {showForm && (
        <Panel title="Thêm công việc bảo trì">
          <form
            className="grid gap-3 md:grid-cols-4"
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
              className="h-10 rounded-control border border-line-strong px-3 text-sm md:col-span-2"
              required
            />
            <select value={kind} onChange={(e) => setKind(e.target.value as MaintKind)} className="h-10 rounded-control border border-line-strong px-3 text-sm">
              <option value="dien">Điện</option>
              <option value="lanh">Điện lạnh</option>
              <option value="av">Âm thanh – hình ảnh</option>
              <option value="pccc">PCCC</option>
              <option value="it">CNTT</option>
            </select>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-10 rounded-control border border-line-strong px-3 text-sm" />
            <input
              type="text"
              value={team}
              onChange={(e) => setTeam(e.target.value)}
              placeholder="Tổ phụ trách"
              className="h-10 rounded-control border border-line-strong px-3 text-sm md:col-span-2"
            />
            <div className="flex gap-2 md:col-span-2">
              <Button type="submit" disabled={addTaskMut.isPending}>
                Lưu lịch
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                Huỷ
              </Button>
            </div>
          </form>
        </Panel>
      )}

      <section className="overflow-x-auto rounded-card border border-line bg-white p-3">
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
    </AdminShell>
  );
}
