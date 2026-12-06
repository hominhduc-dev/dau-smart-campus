/**
 * Mô hình dữ liệu DAU Smart Campus – phạm vi đồ án: sự cố, điều phối, SLA, outbox, audit.
 * Sinh migration: `pnpm --filter api db:generate` → thư mục drizzle/.
 */
import {
  bigserial,
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const roleEnum = pgEnum("role", ["STUDENT", "LECTURER", "TECHNICIAN", "MANAGER"]);
export const priorityEnum = pgEnum("priority", ["EMERGENCY", "HIGH", "MEDIUM", "LOW"]);
export const statusEnum = pgEnum("incident_status", [
  "NEW",
  "ASSIGNED",
  "ACCEPTED",
  "IN_PROGRESS",
  "ON_HOLD",
  "AWAITING_CONFIRMATION",
  "RESOLVED",
  "OVERDUE",
]);
export const categoryEnum = pgEnum("category_code", ["ELECTRIC", "WATER", "AV", "HVAC", "IT", "SAFETY", "FACILITY"]);
export const equipmentStatusEnum = pgEnum("equipment_status", ["OK", "BROKEN", "MAINTENANCE"]);
/** Nguồn phân loại: LLM, luật từ khoá dự phòng, hoặc quản lý sửa tay (FR-AI-04) */
export const aiSourceEnum = pgEnum("ai_source", ["LLM", "RULE_FALLBACK", "MANUAL"]);
export const messageKindEnum = pgEnum("message_kind", ["USER", "SYSTEM", "SUGGESTION"]);
export const alertKindEnum = pgEnum("alert_kind", ["CAMPUS", "FACULTY", "CLASS", "AREA", "PERSONAL", "EMERGENCY"]);
export const alertLevelEnum = pgEnum("alert_level", ["CRITICAL", "WARNING", "INFO"]);
/** Kết quả KTV báo (FR-LIFE-08): đã khắc phục · tạm hoãn · trả việc về điều phối */
export const workOutcomeEnum = pgEnum("work_outcome", ["FIXED", "ON_HOLD", "RETURNED"]);
export const ackStatusEnum = pgEnum("ack_status", ["SEEN", "SAFE", "HELP"]);

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: roleEnum("role").notNull(),
  unit: text("unit").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

/** Hồ sơ kỹ thuật viên cho thuật toán điều phối (RQ3) */
export const staff = pgTable("staff", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id),
  team: text("team").notNull(),
  /** { "AV": 1, "IT": 0.5 } – mức thành thạo 0..1 theo danh mục */
  skills: jsonb("skills").$type<Partial<Record<(typeof categoryEnum.enumValues)[number], number>>>().notNull(),
  capacity: integer("capacity").notNull().default(4),
  floor: integer("floor").notNull().default(1),
  /** 0..1, từ thời gian xử lý trung bình lịch sử */
  speed: doublePrecision("speed").notNull().default(0.7),
  onShift: boolean("on_shift").notNull().default(true),
});

export const rooms = pgTable("rooms", {
  code: text("code").primaryKey(),
  slug: text("slug").notNull().unique(),
  floor: integer("floor").notNull(),
  block: text("block").notNull(),
  side: text("side").notNull(),
  kind: text("kind").notNull(),
  capacity: integer("capacity"),
});

export const equipment = pgTable(
  "equipment",
  {
    code: text("code").primaryKey(),
    name: text("name").notNull(),
    roomCode: text("room_code")
      .notNull()
      .references(() => rooms.code),
    status: equipmentStatusEnum("status").notNull().default("OK"),
  },
  (t) => [index("equipment_room_idx").on(t.roomCode)],
);

export const categories = pgTable("categories", {
  code: categoryEnum("code").primaryKey(),
  name: text("name").notNull(),
  team: text("team").notNull(),
  defaultPriority: priorityEnum("default_priority").notNull(),
  keywords: text("keywords").array().notNull(),
});

export const slaPolicies = pgTable("sla_policies", {
  priority: priorityEnum("priority").primaryKey(),
  minutes: integer("minutes").notNull(),
});

/** Cấu hình dạng khoá–giá trị, ví dụ `sla.business_hours` = true (FR-SLA-07) */
export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const incidents = pgTable(
  "incidents",
  {
    id: text("id").primaryKey(),
    /** Số thứ tự sinh mã SC-xxxx */
    seq: serial("seq").notNull().unique(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    roomCode: text("room_code")
      .notNull()
      .references(() => rooms.code),
    equipmentCode: text("equipment_code").references(() => equipment.code),
    reporterId: text("reporter_id")
      .notNull()
      .references(() => users.id),
    assigneeId: text("assignee_id").references(() => users.id),
    category: categoryEnum("category").notNull(),
    priority: priorityEnum("priority").notNull(),
    status: statusEnum("status").notNull().default("NEW"),
    aiSource: aiSourceEnum("ai_source").notNull(),
    aiConfidence: doublePrecision("ai_confidence").notNull(),
    aiNote: text("ai_note").notNull(),
    /** Gợi ý xử lý cho kỹ thuật viên (có thể trống) */
    aiHint: text("ai_hint"),
    /** Quản lý đã duyệt phân loại (chấp nhận hoặc sửa tay) – AI không ghi đè nữa */
    classificationReviewedAt: timestamp("classification_reviewed_at", { withTimezone: true }),
    /** Tên người duyệt phân loại */
    classificationReviewedBy: text("classification_reviewed_by"),
    /** Số báo cáo trùng đã gộp vào sự cố này */
    duplicates: integer("duplicates").notNull().default(0),
    /** Người báo trùng đã gộp vào sự cố này (FR-REP-07): xem, nhận realtime, trao đổi – không xác nhận/đánh giá */
    followerIds: text("follower_ids").array().notNull().default(sql`'{}'::text[]`),
    photos: integer("photos").notNull().default(0),
    slaDeadline: timestamp("sla_deadline", { withTimezone: true }).notNull(),
    rating: integer("rating"),
    /** SLA tạm dừng từ lúc này (ON_HOLD); tiếp tục thì cộng phần đã dừng vào hạn */
    slaPausedAt: timestamp("sla_paused_at", { withTimezone: true }),
    /** Đã nhắc mốc 75% thời hạn */
    slaWarnedAt: timestamp("sla_warned_at", { withTimezone: true }),
    /** Bậc chuyển cấp: 0 chưa, 1 quá hạn → trưởng tổ, 2 quá hạn 2 giờ → Phòng Quản trị */
    escalationLevel: integer("escalation_level").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    /** Tăng mỗi lần đổi trạng thái – chống ghi đè đồng thời (optimistic locking) */
    version: integer("version").notNull().default(0),
  },
  (t) => [
    index("incidents_status_priority_idx").on(t.status, t.priority),
    index("incidents_reporter_idx").on(t.reporterId),
    index("incidents_assignee_idx").on(t.assigneeId),
    index("incidents_sla_idx").on(t.slaDeadline),
  ],
);

export const incidentStatusEvents = pgTable(
  "incident_status_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    incidentId: text("incident_id")
      .notNull()
      .references(() => incidents.id, { onDelete: "cascade" }),
    from: statusEnum("from"),
    to: statusEnum("to").notNull(),
    actorId: text("actor_id"),
    actorLabel: text("actor_label").notNull(),
    note: text("note"),
    /** Thông tin kèm theo, ví dụ { presence: { via: "room", code: "p302" } } khi quét QR có mặt (FR-LIFE-07) */
    meta: jsonb("meta").$type<StatusEventMeta>(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("status_events_incident_idx").on(t.incidentId, t.at)],
);

export type StatusEventMeta = { presence?: { via: "room" | "equipment"; code: string } };
export type Material = { name: string; qty: number };

/** Báo cáo kết quả của KTV – mỗi lần báo một dòng (bị trả lại rồi sửa tiếp thì có báo cáo mới) – FR-LIFE-08 */
export const workReports = pgTable(
  "work_reports",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    incidentId: text("incident_id")
      .notNull()
      .references(() => incidents.id, { onDelete: "cascade" }),
    technicianId: text("technician_id")
      .notNull()
      .references(() => users.id),
    outcome: workOutcomeEnum("outcome").notNull(),
    note: text("note").notNull(),
    materials: jsonb("materials").$type<Material[]>().notNull().default([]),
    /** Số ảnh đính kèm (tải ảnh thật lên lưu trữ là FR-REP-08) */
    photos: integer("photos").notNull().default(0),
    /** Thời gian làm (phút) do KTV khai */
    workMin: integer("work_min"),
    createdAt: createdAt(),
  },
  (t) => [index("work_reports_incident_idx").on(t.incidentId, t.createdAt)],
);

export const messages = pgTable(
  "messages",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    incidentId: text("incident_id")
      .notNull()
      .references(() => incidents.id, { onDelete: "cascade" }),
    kind: messageKindEnum("kind").notNull().default("USER"),
    authorId: text("author_id").references(() => users.id),
    text: text("text").notNull(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("messages_incident_idx").on(t.incidentId, t.at)],
);

/** Khoá idempotency của request ghi (RQ1): cùng khoá → trả kết quả cũ, không tạo lại */
export const idempotencyKeys = pgTable("idempotency_keys", {
  key: text("key").primaryKey(),
  userId: text("user_id").notNull(),
  scope: text("scope").notNull(),
  resourceId: text("resource_id").notNull(),
  createdAt: createdAt(),
});

/** Transactional outbox: ghi cùng transaction với dữ liệu nghiệp vụ, relay đọc và phát đi (RQ1) */
export const outboxEvents = pgTable(
  "outbox_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    type: text("type").notNull(),
    aggregateId: text("aggregate_id").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    createdAt: createdAt(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
  },
  (t) => [index("outbox_unpublished_idx").on(t.publishedAt, t.id)],
);

/** Thông báo theo đối tượng/khu vực và cảnh báo khẩn (EMERGENCY luôn có người có thẩm quyền xác nhận) */
export const alerts = pgTable(
  "alerts",
  {
    id: text("id").primaryKey(), // ALERT-0043
    seq: serial("seq").notNull().unique(),
    kind: alertKindEnum("kind").notNull(),
    level: alertLevelEnum("level").notNull(),
    area: text("area").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    /** Báo cáo sự cố là nguồn của cảnh báo (nếu có) */
    incidentId: text("incident_id").references(() => incidents.id),
    requireAck: boolean("require_ack").notNull().default(false),
    recipients: integer("recipients").notNull(),
    /** Người nhận (FR-ALERT-06); null = mọi người. Quản lý luôn nhận nên có thể không nằm trong danh sách */
    audienceIds: text("audience_ids").array(),
    /** Tiêu chí chọn người nhận: khu vực / đơn vị / người */
    target: jsonb("target").$type<{ zone?: string; unit?: string; userId?: string }>(),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id),
    /** Người có thẩm quyền xác nhận phát (bắt buộc với EMERGENCY) */
    confirmedBy: text("confirmed_by").references(() => users.id),
    createdAt: createdAt(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [index("alerts_created_idx").on(t.createdAt)],
);

/** Người nhận đã xem / báo an toàn / cần hỗ trợ – mỗi người một dòng, ghi đè trạng thái mới nhất */
export const alertAcks = pgTable(
  "alert_acks",
  {
    alertId: text("alert_id")
      .notNull()
      .references(() => alerts.id),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    status: ackStatusEnum("status").notNull(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.alertId, t.userId] })],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    actorId: text("actor_id"),
    actorLabel: text("actor_label").notNull(),
    action: text("action").notNull(),
    objectType: text("object_type").notNull(),
    objectId: text("object_id").notNull(),
    diff: jsonb("diff").$type<Record<string, unknown>>(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_object_idx").on(t.objectType, t.objectId), index("audit_at_idx").on(t.at)],
);

export type Role = (typeof roleEnum.enumValues)[number];
export type Priority = (typeof priorityEnum.enumValues)[number];
export type IncidentStatus = (typeof statusEnum.enumValues)[number];
export type CategoryCode = (typeof categoryEnum.enumValues)[number];

/* ---------- Mở rộng khuôn viên (Sự kiện, Đặt phòng, Đồ thất lạc, Bảo trì, Điểm danh, Mượn thiết bị) ---------- */

export const campusEvents = pgTable("campus_events", {
  slug: text("slug").primaryKey(),
  type: text("type").notNull(),
  org: text("org").notNull(),
  day: text("day").notNull(),
  date: text("date").notNull(),
  dateLong: text("date_long").notNull(),
  time: text("time").notNull(),
  title: text("title").notNull(),
  place: text("place").notNull(),
  placeNote: text("place_note"),
  registered: integer("registered").notNull().default(0),
  capacity: integer("capacity").notNull().default(60),
  state: text("state").notNull().default("open"),
  adminState: text("admin_state").notNull().default("Mở đăng ký"),
  checkedIn: integer("checked_in").notNull().default(0),
  feedbackCount: integer("feedback_count").notNull().default(0),
  aiSummary: text("ai_summary").notNull().default(""),
  desc: text("desc").notNull().default(""),
  scope: text("scope").notNull().default("Khoa Kiến trúc"),
  createdAt: createdAt(),
});

export const roomBookings = pgTable("room_bookings", {
  id: text("id").primaryKey(),
  resourceName: text("resource_name").notNull(),
  resourceMeta: text("resource_meta").notNull(),
  resourceKind: text("resource_kind").notNull(),
  day: integer("day").notNull(),
  slot: text("slot").notNull(),
  timeRange: text("time_range").notNull(),
  requesterName: text("requester_name").notNull(),
  purpose: text("purpose").notNull(),
  people: integer("people").notNull().default(1),
  via: text("via").notNull().default("Web"),
  status: text("status").notNull().default("pending"),
  checkNote: text("check_note").notNull().default("Không trùng lịch"),
  ok: boolean("ok").notNull().default(true),
  createdAt: createdAt(),
});

export const lostFoundItems = pgTable("lost_found_items", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  place: text("place").notNull(),
  dateLabel: text("date_label").notNull(),
  poster: text("poster").notNull(),
  kind: text("kind").notNull(), // "found" | "lost"
  status: text("status").notNull(), // "keep" | "back" | "lost"
  createdAt: createdAt(),
});

export const maintenancePlans = pgTable("maintenance_plans", {
  id: serial("id").primaryKey(),
  equipmentGroup: text("equipment_group").notNull(),
  quantity: integer("quantity").notNull(),
  cycle: text("cycle").notNull(),
  nextDate: text("next_date").notNull(),
  team: text("team").notNull(),
  progressPct: integer("progress_pct").notNull().default(0),
});

export type MaintStep = { id: string; label: string; done: boolean };

export const maintenanceTasks = pgTable("maintenance_tasks", {
  id: text("id").primaryKey(),
  dayLabel: text("day_label").notNull(),
  title: text("title").notNull(),
  assigneeLabel: text("assignee_label").notNull(),
  kind: text("kind").notNull(),
  roomCode: text("room_code").notNull(),
  deviceName: text("device_name").notNull(),
  status: text("status").notNull().default("in_progress"),
  steps: jsonb("steps").$type<MaintStep[]>().notNull().default([]),
  note: text("note").notNull().default(""),
});

export const attendanceRecords = pgTable("attendance_records", {
  id: serial("id").primaryKey(),
  subject: text("subject").notNull(),
  timeRange: text("time_range").notNull(),
  roomCode: text("room_code").notNull(),
  attended: integer("attended").notNull(),
  total: integer("total").notNull(),
  todayState: text("today_state"), // "present" | "open" | null
  checkedAt: text("checked_at"),
});

export const attendanceClassStats = pgTable("attendance_class_stats", {
  id: serial("id").primaryKey(),
  className: text("class_name").notNull(),
  lecturer: text("lecturer").notNull(),
  rate: integer("rate").notNull(),
  absentOver20: integer("absent_over_20").notNull(),
  suspectCount: integer("suspect_count").notNull(),
});

export const deviceLoans = pgTable("device_loans", {
  id: serial("id").primaryKey(),
  room: text("room").notNull(),
  receiveAt: text("receive_at").notNull(),
  returnAt: text("return_at").notNull(),
  items: jsonb("items").$type<{ name: string; qty: number }[]>().notNull().default([]),
  requesterName: text("requester_name").notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: createdAt(),
});

/** Đăng ký Web Push (PWA) – mỗi thiết bị/trình duyệt một dòng */
export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent").notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [index("push_subscriptions_user_idx").on(t.userId)],
);
