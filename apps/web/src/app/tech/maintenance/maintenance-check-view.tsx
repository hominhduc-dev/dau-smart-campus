"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, QrCode } from "lucide-react";
import { EnsureRole } from "@/components/ensure-role";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { Button } from "@/components/ui/button";
import { Badge, Card, Input, SectionTitle } from "@/components/ui/primitives";
import { apiMode, fetchMaintenance, updateMaintenanceTask } from "@/lib/api";
import { cn } from "@/lib/cn";
import { KTV_MAINT_NEXT, KTV_MAINT_STEPS } from "@/lib/future-data";

/** Các bước kiểm tra chung cho mọi công việc bảo trì (chế độ API) */
const GENERIC_STEPS = [
  { id: "g1", label: "Kiểm tra tình trạng chung của thiết bị/khu vực", done: false },
  { id: "g2", label: "Vệ sinh, siết chặt các điểm kết nối", done: false },
  { id: "g3", label: "Chạy thử và đối chiếu thông số vận hành", done: false },
  { id: "g4", label: "Ghi nhận vật tư cần thay (nếu có)", done: false },
];

export function MaintenanceCheckView() {
  // Chế độ API: công việc bảo trì chưa có checklist riêng trên máy chủ → dùng các bước chung, chưa đánh dấu, ghi chú trống
  const [steps, setSteps] = useState(apiMode ? GENERIC_STEPS : KTV_MAINT_STEPS);
  const [note, setNote] = useState(apiMode ? "" : "Giờ bóng đèn 3.120h, còn khoảng 30%");
  const [doneRooms, setDoneRooms] = useState(3);
  const [submitted, setSubmitted] = useState(false);

  const qc = useQueryClient();
  const { data: remoteMaint } = useQuery({
    queryKey: ["maintenance-overview"],
    queryFn: () => fetchMaintenance(),
    enabled: apiMode,
  });
  const tasks = remoteMaint?.tasks ?? [];
  const activeTask = tasks.find((t) => t.status !== "DONE" && t.status !== "SKIPPED") ?? tasks[0];
  const activePlan = remoteMaint?.plans.find((p) => p.id === activeTask?.planId) ?? remoteMaint?.plans[0];
  const nextTasks = tasks.filter((t) => t.id !== activeTask?.id && t.status !== "DONE" && t.status !== "SKIPPED").slice(0, 3);
  const patchMut = useMutation({
    mutationFn: (status: "IN_PROGRESS" | "DONE") => updateMaintenanceTask(activeTask?.id ?? "MT-0004", status),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["maintenance-overview"] }),
  });
  const activeSteps = steps;

  const toggle = (id: string) => {
    setSubmitted(false);
    const next = activeSteps.map((s) => (s.id === id ? { ...s, done: !s.done } : s));
    setSteps(next);
  };

  const remaining = activeSteps.filter((s) => !s.done).length;
  const totalCount = apiMode ? Math.max(1, tasks.length) : 14;
  const doneCount = apiMode ? tasks.filter((t) => t.status === "DONE").length : doneRooms;
  const pct = Math.round((doneCount / totalCount) * 100);
  const pageTitle = apiMode ? (activePlan?.groupName ?? activeTask?.title ?? "Bảo trì định kỳ") : "Bảo trì máy chiếu tầng 3";
  const pageSub = apiMode
    ? activeTask
      ? `${activeTask.id} · ${activeTask.scheduledDate} · ${activeTask.scheduledTime}`
      : "Đang tải kế hoạch bảo trì…"
    : "BT-1210 · Thứ 5, 10/12 · 13:30";
  const cardTitle = apiMode ? (activeTask ? `${activeTask.roomCode ?? activeTask.assigneeTeam} · ${activeTask.title}` : "Không có công việc chờ") : "P.304 · Epson EB-X51";
  const targetRoom = apiMode ? (activeTask?.roomCode ?? activeTask?.id ?? "công việc") : "P.304";

  return (
    <MobileShell web={{ variant: "tech", techActive: "maintenance", title: pageTitle, sub: pageSub, back: "/tech", backLabel: "Việc của tôi" }}>
      <EnsureRole role="TECHNICIAN" />
      <PageHeader title={pageTitle} subtitle={pageSub} back="/tech" />

      <div className="flex flex-1 flex-col lg:grid lg:flex-none lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6">
        <div className="flex flex-col gap-3.5 p-4 pb-2 lg:gap-4 lg:p-0">
          <div className="flex items-center justify-between gap-4 rounded-[18px] bg-success-ink p-4 text-white lg:p-5">
            <div>
              <div className="text-xs text-[#bbf7d0]">Tiến độ đợt bảo trì</div>
              <div className="mt-0.5 text-xl font-bold tabular-nums">
                {doneCount}/{totalCount} {apiMode ? "việc" : "phòng"}
              </div>
            </div>
            <div className="h-2 w-[140px] rounded-full bg-white/15">
              <div className="h-2 rounded-full bg-[#86efac]" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <Card className="flex flex-col gap-3 p-4 lg:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[15px] font-bold">{cardTitle}</div>
              <Badge tone={submitted || activeTask?.status === "DONE" ? "success" : "warn"}>
                {submitted || activeTask?.status === "DONE" ? "Đã xong" : "Đang làm"}
              </Badge>
            </div>

            <ul className="divide-y divide-[#eef1f4]">
              {activeSteps.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={s.done}
                    onClick={() => toggle(s.id)}
                    className="flex min-h-12 w-full items-center gap-3 py-2 text-left"
                  >
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border",
                        s.done ? "border-success bg-success text-white" : "border-line-strong bg-white",
                      )}
                    >
                      {s.done && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />}
                    </span>
                    <span className={cn("text-[13.5px]", s.done ? "text-muted line-through" : "font-medium text-ink")}>
                      {s.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <div>
              <div className="mb-1.5 text-xs font-semibold text-muted">Ghi chú tình trạng</div>
              <Input value={note} onChange={(e) => setNote(e.target.value)} aria-label="Ghi chú tình trạng" />
            </div>
          </Card>
        </div>

        <div className="flex flex-1 flex-col gap-3.5 lg:sticky lg:top-6 lg:flex-none lg:gap-4">
          <section className="px-4 lg:px-0">
            <SectionTitle>{apiMode ? "Công việc tiếp theo" : "Phòng tiếp theo"}</SectionTitle>
            <Card className="divide-y divide-[#eef1f4] p-0">
              {apiMode ? (
                nextTasks.length ? (
                  nextTasks.map((n) => (
                    <div key={n.id} className="flex items-center justify-between gap-2 px-4 py-3 text-[13.5px]">
                      <span className="font-semibold">{n.roomCode ? `${n.roomCode} · ${n.title}` : n.title}</span>
                      <span className="shrink-0 text-xs font-medium text-accent-ink">
                        {n.scheduledDate} · {n.scheduledTime}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="px-4 py-3 text-xs text-muted">Không còn công việc bảo trì kế tiếp.</div>
                )
              ) : (
                KTV_MAINT_NEXT.map((n) => (
                  <div key={n.room} className="flex items-center justify-between px-4 py-3 text-[13.5px]">
                    <span className="font-semibold">{n.room}</span>
                    <span className={n.tone === "warn" ? "text-xs font-medium text-accent-ink" : "text-xs font-medium text-success"}>
                      {n.note}
                    </span>
                  </div>
                ))
              )}
            </Card>
          </section>

          <div className="sticky bottom-0 mt-auto border-t border-line bg-white px-4 pb-6 pt-3 lg:static lg:mt-0 lg:rounded-card lg:border lg:p-4">
            <Button
              variant={remaining === 0 && !submitted ? "success" : "outline"}
              size="lg"
              disabled={remaining > 0 || submitted || (apiMode && (!activeTask || activeTask.status === "DONE"))}
              onClick={() => {
                setSubmitted(true);
                setDoneRooms((v) => Math.min(14, v + 1));
                if (apiMode && activeTask) patchMut.mutate("DONE");
              }}
              className="w-full"
            >
              <QrCode className="h-5 w-5" aria-hidden />
              {submitted || activeTask?.status === "DONE"
                ? `Đã xác nhận hoàn thành ${targetRoom}`
                : remaining === 0
                  ? `Quét QR xác nhận xong ${targetRoom}`
                  : `Còn ${remaining} bước chưa xong`}
            </Button>
          </div>
        </div>
      </div>
    </MobileShell>
  );
}
