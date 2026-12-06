import type { IncidentStatus, Priority } from "./types";

export type Tone = "brand" | "accent" | "warn" | "success" | "danger" | "violet" | "neutral" | "dark" | "solidDanger";

export const PRIORITY: Record<Priority, { label: string; tone: Tone }> = {
  EMERGENCY: { label: "Khẩn cấp", tone: "solidDanger" },
  HIGH: { label: "Cao", tone: "accent" },
  MEDIUM: { label: "Trung bình", tone: "warn" },
  LOW: { label: "Thấp", tone: "neutral" },
};

/** Cấp nhận chuyển cấp theo bậc (khớp apps/api/src/domain/sla.ts#ESCALATION_TARGET) */
export const ESCALATION_TARGET: Record<1 | 2, string> = { 1: "trưởng tổ", 2: "Phòng Quản trị" };

/** Bậc chuyển cấp; dữ liệu giả lập không có cột này: quá hạn coi như bậc 1 */
export function escalationLevelOf(i: { status: IncidentStatus; escalationLevel?: number }): number {
  return i.escalationLevel ?? (i.status === "OVERDUE" ? 1 : 0);
}

export const STATUS: Record<IncidentStatus, { label: string; tone: Tone }> = {
  NEW: { label: "Mới", tone: "brand" },
  ASSIGNED: { label: "Đã phân công", tone: "violet" },
  ACCEPTED: { label: "KTV đã nhận", tone: "violet" },
  IN_PROGRESS: { label: "Đang xử lý", tone: "warn" },
  ON_HOLD: { label: "Tạm hoãn", tone: "neutral" },
  AWAITING_CONFIRMATION: { label: "Chờ xác nhận", tone: "success" },
  RESOLVED: { label: "Hoàn thành", tone: "success" },
  OVERDUE: { label: "Quá hạn", tone: "solidDanger" },
};

/** Thứ tự bước dùng cho thanh tiến trình 4 đoạn */
export function progressStep(s: IncidentStatus): number {
  switch (s) {
    case "NEW":
      return 0;
    case "ASSIGNED":
    case "ACCEPTED":
      return 1;
    case "IN_PROGRESS":
    case "ON_HOLD":
    case "OVERDUE":
      return 2;
    case "AWAITING_CONFIRMATION":
      return 3;
    case "RESOLVED":
      return 4;
  }
}

export function formatRemaining(min: number) {
  if (min < 0) return `Quá hạn ${Math.abs(min)} phút`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `Còn ${h}:${String(m).padStart(2, "0")}`;
}
