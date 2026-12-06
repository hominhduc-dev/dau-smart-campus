/**
 * SLA – các mốc thời gian của một sự cố (hàm thuần, có unit test).
 *   75% thời hạn  → nhắc kỹ thuật viên + điều phối
 *   100%          → OVERDUE, chuyển cấp bậc 1 (trưởng tổ)
 *   quá hạn 2 giờ → chuyển cấp bậc 2 (Phòng Quản trị)
 * ON_HOLD (chờ linh kiện) dừng đồng hồ: khi tiếp tục, hạn được cộng thêm đúng khoảng đã dừng.
 */
import type { IncidentStatus, Priority } from "../db/schema.js";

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

/* ---------- Giờ làm việc (FR-SLA-07, D30) ---------- */

/** Lịch làm việc: khung giờ trong ngày (phút từ 0h giờ địa phương), ngày nghỉ trong tuần (0 = Chủ nhật), ngày lễ "YYYY-MM-DD" hoặc "MM-DD" (hằng năm) */
export interface WorkCalendar {
  startMin: number;
  endMin: number;
  utcOffsetMin: number;
  closedWeekdays: number[];
  holidays: ReadonlySet<string>;
}

/** Ngày lễ dương lịch cố định; Tết âm lịch và nghỉ bù khai qua SLA_HOLIDAYS */
export const FIXED_HOLIDAYS = ["01-01", "04-30", "05-01", "09-02"];

/** Lịch DAU: 07:00–21:00 giờ Việt Nam (UTC+7, không đổi giờ mùa hè), nghỉ Chủ nhật */
export function dauCalendar(extraHolidays: string[] = []): WorkCalendar {
  return { startMin: 7 * 60, endMin: 21 * 60, utcOffsetMin: 7 * 60, closedWeekdays: [0], holidays: new Set([...FIXED_HOLIDAYS, ...extraHolidays]) };
}

const DAY_MS = 86_400_000;

function isWorkingDay(dayIndex: number, cal: WorkCalendar) {
  // dayIndex: số ngày địa phương kể từ 1970-01-01 (thứ Năm)
  if (cal.closedWeekdays.includes((dayIndex + 4) % 7)) return false;
  const iso = new Date(dayIndex * DAY_MS).toISOString().slice(0, 10);
  return !cal.holidays.has(iso) && !cal.holidays.has(iso.slice(5));
}

/** Cộng `minutes` phút làm việc vào `start` – thời gian ngoài khung giờ, Chủ nhật, ngày lễ không tính */
export function addWorkingMinutes(start: Date, minutes: number, cal: WorkCalendar): Date {
  const off = cal.utcOffsetMin * 60_000;
  let local = start.getTime() + off;
  let left = Math.max(0, minutes) * 60_000;
  // Giới hạn vòng lặp: đủ cho vài năm ngày nghỉ liên tiếp
  for (let guard = 0; guard < 4000; guard++) {
    const day = Math.floor(local / DAY_MS);
    const open = day * DAY_MS + cal.startMin * 60_000;
    const close = day * DAY_MS + cal.endMin * 60_000;
    if (!isWorkingDay(day, cal) || local >= close) {
      local = (day + 1) * DAY_MS + cal.startMin * 60_000;
      continue;
    }
    if (local < open) local = open;
    if (left === 0) return new Date(local - off);
    const take = Math.min(left, close - local);
    local += take;
    left -= take;
    if (left === 0) return new Date(local - off);
  }
  throw new Error("Lịch làm việc không có ngày làm việc nào");
}

/**
 * Hạn SLA tính từ `start`. Chế độ giờ làm việc không áp cho EMERGENCY – sự cố khẩn cấp (cháy, chập điện…)
 * luôn tính liên tục 24/7.
 */
export function slaDeadlineFor(start: Date, minutes: number, priority: Priority, businessHours: boolean, cal: WorkCalendar): Date {
  if (!businessHours || priority === "EMERGENCY") return new Date(start.getTime() + minutes * 60_000);
  return addWorkingMinutes(start, minutes, cal);
}
