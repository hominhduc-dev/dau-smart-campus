"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { formatRemaining, PRIORITY, progressStep, STATUS } from "@/lib/labels";
import type { IncidentStatus, Priority } from "@/lib/types";

export function PriorityBadge({ p, className }: { p: Priority; className?: string }) {
  const v = PRIORITY[p];
  return (
    <Badge tone={v.tone} pill={false} className={className}>
      {v.label}
    </Badge>
  );
}

export function StatusBadge({ s, className }: { s: IncidentStatus; className?: string }) {
  const v = STATUS[s];
  return (
    <Badge tone={v.tone} className={className}>
      {v.label}
    </Badge>
  );
}

/** 4 đoạn: Tiếp nhận · Phân công · Xử lý · Xác nhận */
export function ProgressBar({ s }: { s: IncidentStatus }) {
  const step = progressStep(s);
  return (
    <div className="flex gap-1" aria-label={`Tiến trình: ${STATUS[s].label}`}>
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={cn(
            "h-1 flex-1 rounded-full",
            i < step ? "bg-success" : i === step ? (s === "OVERDUE" ? "bg-danger" : "bg-[#b45309]") : "bg-line",
          )}
        />
      ))}
    </div>
  );
}

/**
 * Đếm ngược SLA. Giá trị ban đầu cố định (prerender ổn định), chỉ chạy đồng hồ sau khi mount.
 * Backend thật: tính từ slaDeadline do server trả về.
 */
export function SlaCountdown({ minutes, className, live = false }: { minutes: number; className?: string; live?: boolean }) {
  const [sec, setSec] = useState(minutes * 60);
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => setSec((x) => x - 1), 1000);
    return () => clearInterval(t);
  }, [live]);
  const label = live
    ? sec < 0
      ? `Quá hạn ${fmt(-sec)}`
      : `Còn ${fmt(sec)}`
    : formatRemaining(minutes);
  return (
    <span className={cn("tabular-nums", sec < 45 * 60 && "font-bold text-accent-ink", sec < 0 && "text-danger", className)}>{label}</span>
  );
}

function fmt(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

export function PhotoPlaceholder({ label, className, tone = "neutral" }: { label?: string; className?: string; tone?: "neutral" | "success" }) {
  return (
    <div
      className={cn(
        "flex items-end rounded-xl p-1.5 text-[10.5px]",
        tone === "success" ? "bg-[repeating-linear-gradient(45deg,#c7e8d8_0_6px,#ddf2e8_6px_12px)] text-success-ink" : "placeholder-photo text-[#334155]",
        className,
      )}
    >
      {label}
    </div>
  );
}
