/**
 * Xác nhận có mặt tại phòng (FR-LIFE-07): KTV quét QR in tại phòng hoặc trên thiết bị trước khi bắt đầu xử lý.
 * Nội dung QR: `<NEXT_PUBLIC_QR_BASE_URL>/r/<slug phòng>` hoặc `/e/<mã thiết bị>` (D20).
 * QR in sẵn là mã tĩnh – xác nhận KTV đã tới đúng phòng trong điều kiện bình thường, không chống gian lận (D22).
 */
import type { IncidentStatus, Role } from "../db/schema.js";
import type { Relation } from "./lifecycle.js";

export type QrTarget = { kind: "room"; slug: string } | { kind: "equipment"; code: string };

/** Đọc nội dung QR: URL đầy đủ, đường dẫn tương đối, hoặc chỉ "r/<slug>"; null nếu không phải QR của hệ thống */
export function parseQr(text: string): QrTarget | null {
  const m = text.trim().match(/(?:^|\/)(r|e)\/([A-Za-z0-9][A-Za-z0-9.-]{0,79})\/?(?:[?#].*)?$/);
  if (!m) return null;
  return m[1].toLowerCase() === "r" ? { kind: "room", slug: m[2].toLowerCase() } : { kind: "equipment", code: m[2].toUpperCase() };
}

/** Trạng thái mà KTV bắt đầu (hoặc quay lại) xử lý tại phòng – phải quét QR */
const START_FROM: IncidentStatus[] = ["ACCEPTED", "OVERDUE", "ON_HOLD"];

/** Chỉ KTV được giao chuyển sang IN_PROGRESS từ các trạng thái trên mới cần QR; quản lý/người báo mở lại thì không */
export function requiresPresence(from: IncidentStatus, to: IncidentStatus, actor: { role: Role; relation: Relation }): boolean {
  return to === "IN_PROGRESS" && START_FROM.includes(from) && actor.role === "TECHNICIAN" && actor.relation === "assignee";
}
