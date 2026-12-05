/**
 * SLA – các mốc thời gian của một sự cố (hàm thuần, có unit test).
 *   75% thời hạn  → nhắc kỹ thuật viên + điều phối
 *   100%          → OVERDUE, chuyển cấp bậc 1 (trưởng tổ)
 *   quá hạn 2 giờ → chuyển cấp bậc 2 (Phòng Quản trị)
 * ON_HOLD (chờ linh kiện) dừng đồng hồ: khi tiếp tục, hạn được cộng thêm đúng khoảng đã dừng.
 */
import type { IncidentStatus } from "../db/schema.js";

export const WARN_RATIO = 0.75;
export const ESCALATE_AFTER_MS = 2 * 60 * 60_000;

/** Trạng thái mà đồng hồ SLA đang chạy (ON_HOLD tạm dừng; AWAITING_CONFIRMATION: KTV đã xong phần việc) */
export const SLA_RUNNING: IncidentStatus[] = ["NEW", "ASSIGNED", "ACCEPTED", "IN_PROGRESS"];

export type SlaStep = "warn" | "breach" | "escalate";

export interface SlaPlan {
  warn: Date;
  breach: Date;
  escalate: Date;
}

export function planSla(createdAt: Date, deadline: Date): SlaPlan {
  const span = Math.max(0, deadline.getTime() - createdAt.getTime());
  return {
    warn: new Date(createdAt.getTime() + span * WARN_RATIO),
    breach: deadline,
    escalate: new Date(deadline.getTime() + ESCALATE_AFTER_MS),
  };
}

/** Hạn mới sau khi hết tạm hoãn */
export function resumeDeadline(deadline: Date, pausedAt: Date, now: Date): Date {
  return new Date(deadline.getTime() + Math.max(0, now.getTime() - pausedAt.getTime()));
}

export interface SlaState {
  status: IncidentStatus;
  createdAt: Date;
  slaDeadline: Date;
  slaWarnedAt: Date | null;
  escalationLevel: number;
}

/** Bước SLA đến hạn tại thời điểm now (null = chưa có gì phải làm). Dùng cho cả job BullMQ lẫn vòng quét. */
export function dueStep(s: SlaState, now: Date): SlaStep | null {
  const plan = planSla(s.createdAt, s.slaDeadline);
  if (s.status === "OVERDUE") return s.escalationLevel < 2 && now >= plan.escalate ? "escalate" : null;
  if (!SLA_RUNNING.includes(s.status)) return null;
  if (now >= plan.breach) return "breach";
  if (!s.slaWarnedAt && now >= plan.warn) return "warn";
  return null;
}
