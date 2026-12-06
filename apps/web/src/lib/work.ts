/**
 * Luồng KTV tại hiện trường – cùng luật với API (apps/api/src/domain/{presence,lifecycle}.ts):
 * - FR-LIFE-07: bắt đầu / quay lại xử lý phải quét QR của phòng hoặc thiết bị trong phòng;
 * - FR-LIFE-08: báo kết quả (khắc phục / tạm hoãn / trả việc) kèm ghi chú, ảnh, vật tư, thời gian.
 */
import type { Tone } from "./labels";
import type { Incident, IncidentStatus, Material, WorkOutcome } from "./types";

export interface WorkSubmission {
  outcome: WorkOutcome;
  /** Ghi chú cho người báo (khắc phục) hoặc lý do (tạm hoãn / trả việc) */
  note: string;
  materials: Material[];
  photos: number;
  photoUrls?: string[];
  workMin?: number;
}

/** Kết quả → trạng thái đích */
export const OUTCOME_TO: Record<WorkOutcome, IncidentStatus> = { FIXED: "AWAITING_CONFIRMATION", ON_HOLD: "ON_HOLD", RETURNED: "NEW" };

export const OUTCOME: Record<WorkOutcome, { label: string; sub: string; tone: Tone }> = {
  FIXED: { label: "Đã khắc phục", sub: "Chuyển sang chờ người báo xác nhận", tone: "success" },
  ON_HOLD: { label: "Cần linh kiện – tạm hoãn", sub: "SLA tạm dừng, quét QR lại khi quay lại xử lý", tone: "warn" },
  RETURNED: { label: "Chuyển tổ khác / nhà thầu", sub: "Trả việc để điều phối viên phân công lại", tone: "accent" },
};

/** Báo cáo hợp lệ: khắc phục → ghi chú ≥ 5 ký tự + ≥ 1 ảnh; tạm hoãn / trả việc → lý do ≥ 5 ký tự. Trả về lỗi hoặc null */
export function workError(outcome: WorkOutcome, note: string, photos: number): string | null {
  const text = note.trim();
  if (outcome === "FIXED") {
    if (text.length < 5) return "Ghi chú cho người báo cần ít nhất 5 ký tự";
    if (photos < 1) return "Cần ít nhất 1 ảnh sau xử lý";
    return null;
  }
  return text.length < 5 ? (outcome === "ON_HOLD" ? "Ghi lý do tạm hoãn (ít nhất 5 ký tự)" : "Ghi lý do trả việc (ít nhất 5 ký tự)") : null;
}

/** Trạng thái đang làm của KTV: OVERDUE được thay bằng trạng thái ngay trước khi quá hạn */
export function workingStatus(i: Pick<Incident, "status" | "history">): IncidentStatus {
  if (i.status !== "OVERDUE") return i.status;
  const prev = [...i.history].reverse().find((h) => h.status !== "OVERDUE");
  return prev?.status ?? "ASSIGNED";
}

/** Kết quả KTV được chọn ở trạng thái hiện tại (khớp bảng chuyển trạng thái của API) */
export function allowedOutcomes(i: Pick<Incident, "status" | "history">): WorkOutcome[] {
  const w = workingStatus(i);
  if (w === "IN_PROGRESS") return i.status === "OVERDUE" ? ["FIXED", "RETURNED"] : ["FIXED", "ON_HOLD", "RETURNED"];
  if (w === "ACCEPTED" || w === "ON_HOLD") return ["RETURNED"];
  return [];
}

/** "Bóng đèn ELPLP97 × 1 · Dây HDMI × 2" */
export const materialsText = (m: Material[]) => m.map((x) => `${x.name} × ${x.qty}`).join(" · ");

/** Lần quét QR có mặt gần nhất (để hiện "Đã quét QR phòng P.302 lúc 09:14" và tính thời gian làm) */
export function lastCheckIn(i: Pick<Incident, "history">) {
  return [...i.history].reverse().find((h) => h.status === "IN_PROGRESS" && h.presence);
}
