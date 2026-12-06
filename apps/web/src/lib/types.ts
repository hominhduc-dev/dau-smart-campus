/**
 * Domain types – khớp với nhóm entity trong tài liệu kiến trúc.
 * Khi có backend NestJS, chuyển file này sang packages/shared-types.
 */

export type Role = "STUDENT" | "LECTURER" | "TECHNICIAN" | "MANAGER";

export type Priority = "EMERGENCY" | "HIGH" | "MEDIUM" | "LOW";

/** Vòng đời sự cố (state machine) */
export type IncidentStatus =
  | "NEW"
  | "ASSIGNED"
  | "ACCEPTED"
  | "IN_PROGRESS"
  | "ON_HOLD"
  | "AWAITING_CONFIRMATION"
  | "RESOLVED"
  | "OVERDUE";

export type CategoryCode = "ELECTRIC" | "WATER" | "AV" | "HVAC" | "IT" | "SAFETY" | "FACILITY";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  unit: string; // lớp / khoa / tổ
  initials: string;
}

export interface Room {
  slug: string; // dùng trong URL, ví dụ "p302"
  code: string; // "P.302"
  floor: number;
  block: "Khối nhà số 1" | "Khối nhà nối" | "Khối nhà số 2" | "Khối nhà số 3";
  side: "dãy phía cổng" | "dãy phía sau" | "khu xưởng phía sau";
  kind: string;
  capacity?: number;
  inClass?: { title: string; time: string };
}

export interface Equipment {
  code: string; // "TB-P302-01"
  name: string;
  roomCode: string;
  status: "OK" | "BROKEN" | "MAINTENANCE";
  failures90d: number;
}

export interface Category {
  code: CategoryCode;
  name: string;
  team: string;
  defaultPriority: Priority;
  keywords: string[];
}

export interface AiAnalysis {
  category: CategoryCode;
  priority: Priority;
  confidence: number;
  note: string;
  /** LLM · luật từ khoá dự phòng · quản lý sửa tay (FR-AI-04) */
  source: "LLM" | "RULE_FALLBACK" | "MANUAL";
  /** Gợi ý xử lý cho kỹ thuật viên */
  hint?: string;
}

export interface StatusEvent {
  status: IncidentStatus;
  at: string; // "14:06"
  /** Chế độ API: thời điểm ISO (tính thời gian làm từ lúc quét QR) */
  atIso?: string;
  by: string;
  note?: string;
  /** KTV quét QR xác nhận có mặt (FR-LIFE-07): QR phòng (slug) hoặc QR thiết bị (mã) */
  presence?: { via: "room" | "equipment"; code: string };
}

/** Kết quả KTV báo: đã khắc phục · tạm hoãn · trả việc về điều phối (FR-LIFE-08) */
export type WorkOutcome = "FIXED" | "ON_HOLD" | "RETURNED";

export interface Material {
  name: string;
  qty: number;
}

export interface WorkReport {
  id: string;
  outcome: WorkOutcome;
  note: string;
  materials: Material[];
  photos: number;
  photoUrls?: string[];
  workMin?: number;
  by: string;
  at: string;
}

export interface ChatMessage {
  id: string;
  kind: "user" | "system" | "suggestion";
  authorId?: string;
  authorLabel?: string;
  text: string;
  at: string;
  photo?: boolean;
}

export interface Incident {
  id: string; // "SC-0128"
  title: string;
  description: string;
  roomCode: string;
  equipmentCode?: string;
  reporterId: string;
  assigneeId?: string;
  /** Chế độ API: tên từ máy chủ; demo: tra USERS theo id */
  reporterName?: string;
  assigneeName?: string;
  priority: Priority;
  status: IncidentStatus;
  category: CategoryCode;
  ai?: AiAnalysis;
  createdAt: string;
  slaDeadline: string; // "15:06"
  slaRemainingMin: number; // phút còn lại tại thời điểm demo
  duplicates: number;
  /** Người báo trùng đã gộp vào sự cố này (FR-REP-07): xem, nhận cập nhật, trao đổi */
  followerIds?: string[];
  photos: number;
  photoUrls?: string[];
  history: StatusEvent[];
  messages: ChatMessage[];
  /** Báo cáo kết quả của KTV, cũ trước mới sau */
  reports?: WorkReport[];
  rating?: number;
  /** Chế độ API: hạn SLA dạng ISO để tính lại số phút còn lại theo thời gian thực */
  slaDeadlineAt?: string;
  /** Chế độ API: đồng hồ SLA đang dừng (tạm hoãn) – không đếm ngược */
  slaPaused?: boolean;
  /** Quản lý đã duyệt phân loại (chấp nhận hoặc sửa tay) – AI không ghi đè nữa */
  classificationReviewed?: { by: string; at: string };
  /** Bậc chuyển cấp: 0 chưa, 1 trưởng tổ, 2 Phòng Quản trị (SLA engine hoặc quản lý chuyển thủ công) */
  escalationLevel?: number;
  /** Chế độ API: phiên bản bản ghi – gửi kèm khi đổi trạng thái (optimistic locking) */
  version?: number;
}

export type NotificationScope = "Cá nhân" | "Lớp" | "Khoa" | "Khu vực" | "Toàn trường";

export interface AppNotification {
  id: string;
  scope: NotificationScope;
  title: string;
  day: "Hôm nay" | "Hôm qua";
  time: string;
  href: string;
  unread: boolean;
}

export interface EmergencyAlert {
  id: string;
  /** Nhãn ngắn trên thẻ thông báo, ví dụ "KHU XƯỞNG" */
  tag: string;
  /** Tiêu đề ngắn trên thẻ thông báo */
  headline: string;
  zone: string;
  title: string;
  steps: string[];
  confirmedBy: string;
  at: string;
}

export interface QueuedReport {
  idempotencyKey: string;
  title: string;
  roomCode: string;
  photos: number;
  sizeMb: number;
  createdAt: string;
  sentAs?: string;
  /** Server từ chối hẳn (4xx không phải 401/408/429): lý do từ server, không gửi lại nữa (D33) */
  failed?: string;
  /** Payload đầy đủ để gửi lại lên server */
  description?: string;
  equipmentCode?: string;
}
