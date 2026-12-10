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
    photoUrls: jsonb("photo_urls").$type<string[]>().notNull().default([]),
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
    photoUrls: jsonb("photo_urls").$type<string[]>().notNull().default([]),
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

/* ---------- Đặt phòng & tài nguyên (bookings) ---------- */
export const bookingStatusEnum = pgEnum("booking_status", ["PENDING", "APPROVED", "REJECTED", "CANCELLED"]);
export const bookingTargetTypeEnum = pgEnum("booking_target_type", ["ROOM", "EQUIPMENT"]);

export const bookings = pgTable(
  "bookings",
  {
    id: text("id").primaryKey(),
    seq: serial("seq").notNull().unique(),
    targetType: bookingTargetTypeEnum("target_type").notNull(),
    roomCode: text("room_code").references(() => rooms.code),
    equipmentCode: text("equipment_code").references(() => equipment.code),
    requesterId: text("requester_id")
      .notNull()
      .references(() => users.id),
    date: text("date").notNull(),
    startMin: integer("start_min").notNull(),
    endMin: integer("end_min").notNull(),
    purpose: text("purpose").notNull(),
    attendees: integer("attendees").notNull().default(1),
    via: text("via").notNull().default("Web"),
    status: bookingStatusEnum("status").notNull().default("PENDING"),
    reviewedBy: text("reviewed_by").references(() => users.id),
    rejectReason: text("reject_reason"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("bookings_date_status_idx").on(t.date, t.status), index("bookings_requester_idx").on(t.requesterId)],
);

/* ---------- Bảo trì định kỳ (maintenance) ---------- */
export const maintKindEnum = pgEnum("maint_kind", ["dien", "lanh", "av", "pccc", "it"]);
export const maintTaskStatusEnum = pgEnum("maint_task_status", ["SCHEDULED", "IN_PROGRESS", "DONE", "SKIPPED"]);

export const maintenancePlans = pgTable("maintenance_plans", {
  id: text("id").primaryKey(),
  groupName: text("group_name").notNull(),
  kind: maintKindEnum("kind").notNull(),
  deviceCount: integer("device_count").notNull().default(1),
  cycleDays: integer("cycle_days").notNull(),
  cycleLabel: text("cycle_label").notNull(),
  nextDate: text("next_date").notNull(),
  assigneeTeam: text("assignee_team").notNull(),
  progressPct: integer("progress_pct").notNull().default(0),
  createdAt: createdAt(),
});

export const maintenanceTasks = pgTable(
  "maintenance_tasks",
  {
    id: text("id").primaryKey(),
    seq: serial("seq").notNull().unique(),
    planId: text("plan_id").references(() => maintenancePlans.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    kind: maintKindEnum("kind").notNull(),
    scheduledDate: text("scheduled_date").notNull(),
    scheduledTime: text("scheduled_time").notNull().default("08:00"),
    assigneeTeam: text("assignee_team").notNull(),
    roomCode: text("room_code").references(() => rooms.code),
    equipmentCode: text("equipment_code").references(() => equipment.code),
    status: maintTaskStatusEnum("status").notNull().default("SCHEDULED"),
    source: text("source").notNull().default("MANUAL"),
    notes: text("notes"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("maint_tasks_date_idx").on(t.scheduledDate), index("maint_tasks_plan_idx").on(t.planId)],
);

/* ---------- Sự kiện & vé QR (events) ---------- */
export const eventTypeEnum = pgEnum("event_type", ["Workshop", "Triển lãm", "Hội thảo", "Cuộc thi"]);
export const eventRegStatusEnum = pgEnum("event_reg_status", ["REGISTERED", "WAITLIST", "CHECKED_IN", "CANCELLED"]);

export const events = pgTable("events", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  type: eventTypeEnum("type").notNull(),
  org: text("org").notNull(),
  title: text("title").notNull(),
  eventDate: text("event_date").notNull(),
  timeLabel: text("time_label").notNull(),
  place: text("place").notNull(),
  placeNote: text("place_note"),
  capacity: integer("capacity").notNull(),
  description: text("description").notNull(),
  status: text("status").notNull().default("OPEN"),
  aiSummary: text("ai_summary"),
  createdBy: text("created_by").references(() => users.id),
  createdAt: createdAt(),
});

export const eventRegistrations = pgTable(
  "event_registrations",
  {
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: eventRegStatusEnum("status").notNull().default("REGISTERED"),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
    rating: integer("rating"),
    feedback: text("feedback"),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.eventId, t.userId] })],
);

/* ---------- Điểm danh QR (attendance) ---------- */
export const attendanceRecordStatusEnum = pgEnum("attendance_record_status", ["PRESENT", "LATE", "ABSENT", "EXCUSED"]);

export const attendanceSessions = pgTable("attendance_sessions", {
  id: text("id").primaryKey(),
  seq: serial("seq").notNull().unique(),
  subject: text("subject").notNull(),
  roomCode: text("room_code")
    .notNull()
    .references(() => rooms.code),
  lecturerId: text("lecturer_id")
    .notNull()
    .references(() => users.id),
  sessionDate: text("session_date").notNull(),
  timeLabel: text("time_label").notNull(),
  totalStudents: integer("total_students").notNull().default(60),
  requireGps: boolean("require_gps").notNull().default(true),
  anchorLat: doublePrecision("anchor_lat"),
  anchorLng: doublePrecision("anchor_lng"),
  radiusM: integer("radius_m").notNull().default(50),
  secret: text("secret").notNull(),
  active: boolean("active").notNull().default(true),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const attendanceRecords = pgTable(
  "attendance_records",
  {
    sessionId: text("session_id")
      .notNull()
      .references(() => attendanceSessions.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: attendanceRecordStatusEnum("status").notNull().default("PRESENT"),
    via: text("via").notNull().default("QR"),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    distanceM: integer("distance_m"),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.studentId] })],
);

/* ---------- Đồ thất lạc (lost_found) ---------- */
export const lostFoundKindEnum = pgEnum("lost_found_kind", ["FOUND", "SEEKING"]);
export const lostFoundStatusEnum = pgEnum("lost_found_status", ["KEEPING", "SEEKING", "RETURNED"]);

export const lostFoundItems = pgTable(
  "lost_found_items",
  {
    id: text("id").primaryKey(),
    seq: serial("seq").notNull().unique(),
    kind: lostFoundKindEnum("kind").notNull(),
    title: text("title").notNull(),
    place: text("place").notNull(),
    description: text("description"),
    photoUrls: jsonb("photo_urls").$type<string[]>().notNull().default([]),
    status: lostFoundStatusEnum("status").notNull(),
    reporterId: text("reporter_id")
      .notNull()
      .references(() => users.id),
    resolvedBy: text("resolved_by").references(() => users.id),
    createdAt: createdAt(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [index("lost_found_kind_idx").on(t.kind, t.status)],
);

/* ---------- Mượn thiết bị giảng dạy ---------- */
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

/* ---------- Web Push Subscriptions (FR-ALERT-07) ---------- */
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
  (t) => [index("push_subs_user_idx").on(t.userId)],
);

/* ---------- Cuộc trò chuyện sự cố đã ẩn/xoá khỏi danh sách theo từng người dùng ---------- */
export const hiddenChats = pgTable(
  "hidden_chats",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    incidentId: text("incident_id")
      .notNull()
      .references(() => incidents.id, { onDelete: "cascade" }),
    hiddenAt: timestamp("hidden_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.incidentId] }), index("hidden_chats_user_idx").on(t.userId)],
);
