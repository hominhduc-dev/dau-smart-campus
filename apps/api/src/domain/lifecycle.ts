/**
 * Máy trạng thái của sự cố. Mỗi chuyển đổi khai báo ai được phép thực hiện.
 * NEW → ASSIGNED → ACCEPTED → IN_PROGRESS (⇄ ON_HOLD) → AWAITING_CONFIRMATION → RESOLVED
 * OVERDUE do SLA engine đặt; từ OVERDUE vẫn xử lý tiếp hoặc phân công lại.
 * KTV được giao có thể trả việc (→ NEW, bắt buộc lý do) khi không đúng chuyên môn / cần nhà thầu (D22).
 */
import type { IncidentStatus, Role } from "../db/schema.js";
import { SLA_RUNNING } from "./sla.js";

/** Người liên quan tới sự cố – quyết định quyền ngoài vai trò */
export type Relation = "reporter" | "assignee" | "other";
type Actor = { role: Role; relation: Relation };
type Rule = (a: Actor) => boolean;

const manager: Rule = (a) => a.role === "MANAGER";
const assignee: Rule = (a) => a.role === "TECHNICIAN" && a.relation === "assignee";
const reporterOrManager: Rule = (a) => a.relation === "reporter" || a.role === "MANAGER";
const assigneeOrManager: Rule = (a) => assignee(a) || manager(a);

/** from → to → ai được phép. Chuyển sang ASSIGNED đi qua API phân công, không qua đây. */
export const TRANSITIONS: Partial<Record<IncidentStatus, Partial<Record<IncidentStatus, Rule>>>> = {
  ASSIGNED: { ACCEPTED: assignee },
  ACCEPTED: { IN_PROGRESS: assignee, NEW: assignee },
  IN_PROGRESS: { ON_HOLD: assigneeOrManager, AWAITING_CONFIRMATION: assignee, NEW: assignee },
  ON_HOLD: { IN_PROGRESS: assigneeOrManager, NEW: assignee },
  AWAITING_CONFIRMATION: { RESOLVED: reporterOrManager, IN_PROGRESS: reporterOrManager },
  OVERDUE: { ACCEPTED: assignee, IN_PROGRESS: assignee, AWAITING_CONFIRMATION: assignee, NEW: assignee },
};

/** Các trạng thái cho phép (phân công lại) */
export const ASSIGNABLE: IncidentStatus[] = ["NEW", "ASSIGNED", "ACCEPTED", "OVERDUE"];
export const OPEN_STATUSES: IncidentStatus[] = ["NEW", "ASSIGNED", "ACCEPTED", "IN_PROGRESS", "ON_HOLD", "AWAITING_CONFIRMATION", "OVERDUE"];

export type TransitionCheck = { ok: true } | { ok: false; reason: "INVALID_TRANSITION" | "FORBIDDEN" };

export function checkTransition(from: IncidentStatus, to: IncidentStatus, actor: Actor): TransitionCheck {
  const rule = TRANSITIONS[from]?.[to];
  if (!rule) return { ok: false, reason: "INVALID_TRANSITION" };
  return rule(actor) ? { ok: true } : { ok: false, reason: "FORBIDDEN" };
}

/**
 * Thoát OVERDUE khi quản lý hạ mức ưu tiên và hạn mới còn ở tương lai: quay về trạng thái ngay trước
 * khi quá hạn (lấy từ lịch sử). Chỉ chấp nhận trạng thái mà đồng hồ SLA đang chạy; null = không quay về được
 * (khi đó phải phân công lại trước).
 */
export function overdueRevertTarget(prev: IncidentStatus | null | undefined): IncidentStatus | null {
  return prev && SLA_RUNNING.includes(prev) ? prev : null;
}

/** Câu thông báo hệ thống ghi vào luồng chat khi đổi trạng thái */
export const SYSTEM_TEXT: Partial<Record<IncidentStatus, string>> = {
  NEW: "Kỹ thuật viên trả việc – chờ điều phối phân công lại",
  ACCEPTED: "Kỹ thuật viên đã nhận việc",
  IN_PROGRESS: "Kỹ thuật viên đang xử lý tại phòng",
  ON_HOLD: "Tạm hoãn chờ linh kiện – SLA tạm dừng",
  AWAITING_CONFIRMATION: "Kỹ thuật viên báo đã xử lý xong – chờ người báo xác nhận",
  RESOLVED: "Người báo đã xác nhận – sự cố hoàn thành",
};

/** Kết quả KTV báo kèm chuyển trạng thái (FR-LIFE-08): đích → loại báo cáo */
export const REPORT_OUTCOME = { AWAITING_CONFIRMATION: "FIXED", ON_HOLD: "ON_HOLD", NEW: "RETURNED" } as const satisfies Partial<Record<IncidentStatus, string>>;
export type ReportOutcome = (typeof REPORT_OUTCOME)[keyof typeof REPORT_OUTCOME];

export type ReportCheck = { ok: true } | { ok: false; message: string };

/**
 * Báo cáo của KTV được giao: đã khắc phục → ghi chú ≥ 5 ký tự và ≥ 1 ảnh; tạm hoãn / trả việc → bắt buộc lý do.
 * Quản lý tạm hoãn thì không cần báo cáo.
 */
export function checkReport(outcome: ReportOutcome, note: string | undefined, photos: number): ReportCheck {
  const text = note?.trim() ?? "";
  if (outcome === "FIXED") {
    if (text.length < 5) return { ok: false, message: "Ghi chú cho người báo cần ít nhất 5 ký tự" };
    if (photos < 1) return { ok: false, message: "Cần ít nhất 1 ảnh sau xử lý" };
    return { ok: true };
  }
  if (text.length < 5) return { ok: false, message: outcome === "ON_HOLD" ? "Ghi lý do tạm hoãn (ít nhất 5 ký tự)" : "Ghi lý do trả việc (ít nhất 5 ký tự)" };
  return { ok: true };
}
