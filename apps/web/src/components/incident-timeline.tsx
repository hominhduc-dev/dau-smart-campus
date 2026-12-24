import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { PRIORITY } from "@/lib/labels";
import { categoryOf, useCategories } from "@/lib/categories";
import type { Incident } from "@/lib/types";

export interface TimelineStep {
  title: string;
  sub: string;
  time?: string;
  dateTime?: string;
  done: boolean;
}

/** Vertical Timeline chuẩn: OppositeContent (<time>) · TimelineDot/Connector · TimelineContent */
export function IncidentTimeline({
  incident,
  queued,
  className,
}: {
  incident?: Incident;
  queued?: boolean;
  className?: string;
}) {
  useCategories(); // vẽ lại khi danh mục từ API về hoặc quản lý sửa danh mục
  const rawSteps: TimelineStep[] = incident
    ? [
        {
          title: "Đã tiếp nhận",
          sub: `AI phân loại: ${categoryOf(incident.category)?.name} · ${PRIORITY[incident.priority].label}`,
          time: incident.createdAt,
          dateTime: incident.history[0]?.atIso,
          done: true,
        },
        {
          title: "Đã phân công",
          sub: incident.assigneeName ? `KTV ${incident.assigneeName}` : incident.assigneeId ? "Đã có kỹ thuật viên phụ trách" : "Hệ thống đang chọn kỹ thuật viên phù hợp",
          time: incident.history.find((h) => h.status === "ASSIGNED")?.at,
          dateTime: incident.history.find((h) => h.status === "ASSIGNED")?.atIso,
          done: !!incident.assigneeId,
        },
        {
          title: "Đang xử lý",
          sub:
            incident.status === "ON_HOLD"
              ? "Đang tạm hoãn (chờ linh kiện)"
              : incident.status === "OVERDUE"
                ? "Quá hạn xử lý – đang ưu tiên khắc phục"
                : "Chờ kỹ thuật viên quét QR xác nhận tại phòng",
          time: incident.history.find((h) => h.status === "IN_PROGRESS")?.at,
          dateTime: incident.history.find((h) => h.status === "IN_PROGRESS")?.atIso,
          done:
            ["IN_PROGRESS", "ON_HOLD", "AWAITING_CONFIRMATION", "RESOLVED"].includes(incident.status) ||
            incident.history.some((h) => h.status === "IN_PROGRESS"),
        },
        {
          title: "Hoàn thành & đánh giá",
          sub: incident.status === "AWAITING_CONFIRMATION" ? "KTV đã báo xong – chờ bạn xác nhận" : "Bạn sẽ nhận thông báo khi xong",
          time: incident.history.find((h) => h.status === "RESOLVED")?.at,
          dateTime: incident.history.find((h) => h.status === "RESOLVED")?.atIso,
          done: incident.status === "RESOLVED",
        },
      ]
    : queued
      ? [
          { title: "Đã lưu trên máy", sub: "Kèm mã chống gửi trùng (Idempotency-Key)", time: "Vừa xong", done: true },
          { title: "Tự gửi khi có mạng", sub: "Service Worker gửi lại kể cả khi đã đóng ứng dụng", done: false },
          { title: "Đã tiếp nhận", sub: "Bạn sẽ nhận thông báo khi máy chủ nhận báo cáo", done: false },
        ]
      : [];

  const firstPending = rawSteps.findIndex((s) => !s.done);
  const steps = rawSteps.map((s, idx) => ({ ...s, loading: idx === firstPending }));

  return (
    <ol className={cn("rounded-card border border-line bg-white p-4", className)}>
      {steps.map((s, idx) => {
        const last = idx === steps.length - 1;
        return (
          <li key={s.title} className="flex gap-3">
            <div className="w-14 shrink-0 pt-0.5 text-right">
              <time dateTime={s.dateTime} className={cn("block text-[11.5px] font-medium tabular-nums", s.done ? "text-ink" : s.loading ? "text-brand" : "text-muted")}>
                {s.time ?? (s.loading ? "Đang chờ" : "—")}
              </time>
            </div>
            <div className="flex flex-col items-center">
              <span
                aria-hidden
                className={cn(
                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                  s.done
                    ? "bg-success text-white ring-4 ring-success-soft"
                    : s.loading
                      ? "border-2 border-brand bg-white ring-4 ring-brand-soft"
                      : "border-2 border-line-strong bg-white",
                )}
              >
                {s.done && <Check className="h-3 w-3" strokeWidth={3} />}
                {s.loading && <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />}
              </span>
              {!last && <span aria-hidden className={cn("my-1 w-0.5 flex-1 min-h-5", s.done ? "bg-success/40" : "bg-line")} />}
            </div>
            <div className={cn("min-w-0 flex-1", !last && "pb-4")}>
              <div className={cn("text-[13.5px] font-semibold", !s.done && !s.loading && "text-muted")}>{s.title}</div>
              <div className="mt-0.5 text-xs leading-relaxed text-muted">{s.sub}</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
