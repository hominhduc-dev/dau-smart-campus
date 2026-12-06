/**
 * Gộp báo cáo trùng (FR-REP-07, D24) – hàm thuần, có unit test.
 * Báo cáo mới được gộp vào sự cố đang mở nếu:
 *   - cùng phòng, sự cố được tạo trong `windowMin` phút gần đây,
 *   - sự cố còn đang chờ/đang xử lý (chưa báo xong, chưa hoàn thành),
 *   - cùng thiết bị khi cả hai có mã thiết bị; ngược lại cùng danh mục.
 * Nhiều sự cố khớp → chọn sự cố tạo sớm nhất (bản chính).
 */
import type { CategoryCode, IncidentStatus } from "../db/schema.js";

export const DEDUPE_WINDOW_MIN = 120;
export const MERGEABLE: IncidentStatus[] = ["NEW", "ASSIGNED", "ACCEPTED", "IN_PROGRESS", "ON_HOLD", "OVERDUE"];

export interface DedupeTarget {
  id: string;
  roomCode: string;
  equipmentCode: string | null;
  category: CategoryCode;
  status: IncidentStatus;
  createdAt: Date;
}

export interface NewReport {
  roomCode: string;
  equipmentCode?: string | null;
  category: CategoryCode;
}

export function findDuplicate(r: NewReport, open: DedupeTarget[], now: Date, windowMin = DEDUPE_WINDOW_MIN): DedupeTarget | null {
  if (windowMin <= 0) return null;
  const since = now.getTime() - windowMin * 60_000;
  const hits = open.filter((t) => {
    if (t.roomCode !== r.roomCode || !MERGEABLE.includes(t.status) || t.createdAt.getTime() < since) return false;
    if (r.equipmentCode && t.equipmentCode) return r.equipmentCode === t.equipmentCode;
    return r.category === t.category;
  });
  return hits.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())[0] ?? null;
}
