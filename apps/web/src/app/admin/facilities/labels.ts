import type { EquipmentStatus } from "@/lib/api";

/** Nhãn + màu Badge của trạng thái thiết bị */
export const EQUIPMENT_STATUS: Record<EquipmentStatus, { label: string; tone: "success" | "danger" | "warn" }> = {
  OK: { label: "Hoạt động", tone: "success" },
  BROKEN: { label: "Hỏng", tone: "danger" },
  MAINTENANCE: { label: "Đang bảo trì", tone: "warn" },
};
