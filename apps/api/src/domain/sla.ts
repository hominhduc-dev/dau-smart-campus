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

/** Cấp nhận chuyển cấp theo bậc (FR-SLA-03, FR-SLA-08) */
export const ESCALATION_TARGET: Record<1 | 2, string> = { 1: "trưởng tổ", 2: "Phòng Quản trị" };

/**
 * Bậc tiếp theo khi quản lý chuyển cấp thủ công (FR-SLA-08): 0 → 1 → 2.
 * null: sự cố đã xong hoặc đã ở bậc cao nhất.
 */
export function nextEscalationLevel(status: IncidentStatus, level: number): 1 | 2 | null {
  if (status === "RESOLVED" || level >= 2) return null;
  return level <= 0 ? 1 : 2;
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

export interface Reprioritized {
  /** Hạn mới = hạn cũ + chênh lệch thời hạn giữa hai mức (giữ phần đã cộng thêm khi ON_HOLD) */
  deadline: Date;
  /** Hạn lùi xa hơn và mốc 75% mới còn ở tương lai → được nhắc lại */
  resetWarn: boolean;
  /** Đồng hồ đang chạy mà hạn mới đã qua → SLA engine sẽ đặt OVERDUE ngay */
  pastDue: boolean;
}

/** Đổi mức ưu tiên (quản lý sửa phân loại – FR-AI-04): tính lại hạn SLA */
export function reprioritize(s: Omit<SlaState, "escalationLevel">, oldMinutes: number, newMinutes: number, now: Date): Reprioritized {
  const deadline = new Date(s.slaDeadline.getTime() + (newMinutes - oldMinutes) * 60_000);
  return {
    deadline,
    resetWarn: s.slaWarnedAt !== null && deadline > s.slaDeadline && planSla(s.createdAt, deadline).warn > now,
    pastDue: SLA_RUNNING.includes(s.status) && deadline <= now,
  };
}
