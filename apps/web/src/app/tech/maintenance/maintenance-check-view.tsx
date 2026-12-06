"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, QrCode } from "lucide-react";
import { EnsureRole } from "@/components/ensure-role";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { Button } from "@/components/ui/button";
import { Badge, Card, Input, SectionTitle } from "@/components/ui/primitives";
import { apiMode } from "@/lib/api";
import { campusApi } from "@/lib/campus-api";
import { cn } from "@/lib/cn";
import { KTV_MAINT_NEXT, KTV_MAINT_STEPS } from "@/lib/future-data";

export function MaintenanceCheckView() {
  const [steps, setSteps] = useState(KTV_MAINT_STEPS);
  const [note, setNote] = useState("Giờ bóng đèn 3.120h, còn khoảng 30%");
  const [doneRooms, setDoneRooms] = useState(3);
  const [submitted, setSubmitted] = useState(false);

  const { data: remoteMaint } = useQuery({
    queryKey: ["campus-maintenance"],
    queryFn: campusApi.maintenance,
    enabled: apiMode,
  });
  const patchMut = useMutation({
    mutationFn: (body: { steps?: { id: string; label: string; done: boolean }[]; note?: string; status?: "in_progress" | "done" }) =>
      campusApi.patchMaintenance("BT-1210", body),
  });
  const activeTask = remoteMaint?.tasks.find((t) => t.id === "BT-1210");
  const activeSteps = activeTask && steps === KTV_MAINT_STEPS ? activeTask.steps : steps;

  const toggle = (id: string) => {
    setSubmitted(false);
    const next = activeSteps.map((s) => (s.id === id ? { ...s, done: !s.done } : s));
    setSteps(next);
    if (apiMode) patchMut.mutate({ steps: next });
  };

  const remaining = activeSteps.filter((s) => !s.done).length;
  const pct = Math.round((doneRooms / 14) * 100);

  return (
    <MobileShell>
      <EnsureRole role="TECHNICIAN" />
      <PageHeader title="Bảo trì máy chiếu tầng 3" subtitle="BT-1210 · Thứ 5, 10/12 · 13:30" back="/tech" />

      <div className="flex flex-1 flex-col gap-3.5 p-4">
        <div className="flex items-center justify-between gap-4 rounded-[18px] bg-success-ink p-4 text-white">
          <div>
            <div className="text-xs text-[#bbf7d0]">Tiến độ đợt bảo trì</div>
            <div className="mt-0.5 text-xl font-bold tabular-nums">{doneRooms}/14 phòng</div>
          </div>
          <div className="h-2 w-[140px] rounded-full bg-white/15">
            <div className="h-2 rounded-full bg-[#86efac]" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <Card className="flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[15px] font-bold">P.304 · Epson EB-X51</div>
            <Badge tone={submitted ? "success" : "warn"}>{submitted ? "Đã xong" : "Đang làm"}</Badge>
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

        <section>
          <SectionTitle>Phòng tiếp theo</SectionTitle>
          <Card className="divide-y divide-[#eef1f4] p-0">
            {KTV_MAINT_NEXT.map((n) => (
              <div key={n.room} className="flex items-center justify-between px-4 py-3 text-[13.5px]">
                <span className="font-semibold">{n.room}</span>
                <span className={n.tone === "warn" ? "text-xs font-medium text-accent-ink" : "text-xs font-medium text-success"}>
                  {n.note}
                </span>
              </div>
            ))}
          </Card>
        </section>
      </div>

      <div className="sticky bottom-0 border-t border-line bg-white px-4 pb-6 pt-3">
        <Button
          variant={remaining === 0 && !submitted ? "success" : "outline"}
          size="lg"
          disabled={remaining > 0 || submitted}
          onClick={() => {
            setSubmitted(true);
            setDoneRooms((v) => Math.min(14, v + 1));
            if (apiMode) patchMut.mutate({ steps: activeSteps, note, status: "done" });
          }}
          className="w-full"
        >
          <QrCode className="h-5 w-5" aria-hidden />
          {submitted
            ? "Đã xác nhận hoàn thành P.304"
            : remaining === 0
              ? "Quét QR xác nhận xong P.304"
              : `Còn ${remaining} bước chưa xong`}
        </Button>
      </div>
    </MobileShell>
  );
}
