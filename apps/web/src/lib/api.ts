/**
 * Lớp gọi API NestJS (apps/api).
 * Có NEXT_PUBLIC_API_URL → chế độ API thật (đăng nhập JWT, REST, Socket.IO).
 * Không đặt → chế độ demo: dữ liệu giả lập trong lib/mock-data.ts như trước.
 */
import type { AiAnalysis, AppNotification, CategoryCode, ChatMessage, EmergencyAlert, Equipment, Incident, IncidentStatus, NotificationScope, Priority, Role, StatusEvent, WorkReport } from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
export const apiMode = API_URL !== "";
export const resolveMediaUrl = (url: string) =>
  /^https?:\/\//i.test(url) || /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(url)
    ? url
    : `${API_URL}${url.startsWith("/") && !url.startsWith("//") ? url : `/${url.replace(/^\/+/, "")}`}`;

/** Tài khoản demo do apps/api/src/db/seed.ts tạo – dùng cho các nút "Đăng nhập nhanh khi demo" */
export const DEMO_ACCOUNTS: Record<Role, string> = {
  STUDENT: "sv1@dau.edu.vn",
  LECTURER: "gv@dau.edu.vn",
  TECHNICIAN: "ktv1@dau.edu.vn",
  MANAGER: "ql1@dau.edu.vn",
};
export const DEMO_PASSWORD = process.env.NEXT_PUBLIC_DEMO_PASSWORD ?? "demo1234";

/* ---------- Phiên đăng nhập ---------- */
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  unit: string;
}
export interface Session {
  token: string;
  user: SessionUser;
}

const SESSION_KEY = "dau.session";

export function loadSession(): Session | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function saveSession(s: Session | null) {
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // Chế độ riêng tư chặn localStorage – phiên chỉ sống trong bộ nhớ
  }
}

/** Trang chủ theo vai trò sau khi đăng nhập */
export const homeOf = (role: Role) => (role === "TECHNICIAN" ? "/tech" : role === "MANAGER" ? "/admin" : "/home");

/* ---------- Gọi REST ---------- */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** Mã lỗi nghiệp vụ trong body (ví dụ CLASSIFICATION_CHANGED, SLA_DEADLINE_PAST) */
    readonly code?: string,
  ) {
    super(message);
  }
}

let onUnauthorized: (() => void) | undefined;
/** Store đăng ký: token hết hạn → xoá phiên, về màn đăng nhập */
export const setUnauthorizedHandler = (fn: () => void) => {
  onUnauthorized = fn;
};

export async function api<T>(path: string, init: { method?: string; body?: unknown; headers?: Record<string, string>; token?: string | null } = {}): Promise<T> {
  const token = init.token === undefined ? loadSession()?.token : init.token;
  const res = await fetch(`${API_URL}${path}`, {
    method: init.method ?? (init.body === undefined ? "GET" : "POST"),
    headers: {
      ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { message?: string | string[]; code?: string } | null;
    const msg = Array.isArray(data?.message) ? data.message.join(", ") : (data?.message ?? `HTTP ${res.status}`);
    if (res.status === 401 && token) onUnauthorized?.();
    throw new ApiError(res.status, msg, data?.code);
  }
  return (await res.json()) as T;
}

export const login = (email: string, password: string) =>
  api<{ accessToken: string; user: SessionUser }>("/auth/login", { body: { email, password }, token: null }).then(
    (r): Session => ({ token: r.accessToken, user: r.user }),
  );

export const requestRegisterOtp = (email: string) =>
  api<{ sent: boolean; expiresIn: number; resendAfter: number }>("/auth/register/otp", {
    body: { email },
    token: null,
  });

export const registerAccount = (
  input: { name: string; email: string; unit: string; password: string; otp: string },
  idemKey: string,
) =>
  api<{ accessToken: string; user: SessionUser; duplicate: boolean }>("/auth/register", {
    body: input,
    headers: { "Idempotency-Key": idemKey },
    token: null,
  }).then((r): Session => ({ token: r.accessToken, user: r.user }));

/* ---------- Dữ liệu từ API ---------- */
export interface ApiIncident {
  id: string;
  title: string;
  description: string;
  roomCode: string;
  equipmentCode: string | null;
  reporterId: string;
  assigneeId: string | null;
  /** Chỉ GET /incidents và GET /incidents/:id trả kèm tên; route ghi trả bản ghi gốc */
  reporterName?: string | null;
  assigneeName?: string | null;
  category: CategoryCode;
  priority: Priority;
  status: IncidentStatus;
  aiSource: AiAnalysis["source"];
  aiConfidence: number;
  aiNote: string;
  aiHint: string | null;
  classificationReviewedAt: string | null;
  classificationReviewedBy: string | null;
  duplicates: number;
  followerIds: string[];
  photos: number;
  photoUrls?: string[];
  slaDeadline: string;
  /** Đang tạm hoãn (ON_HOLD): đồng hồ SLA dừng từ thời điểm này (FR-SLA-04) */
  slaPausedAt?: string | null;
  rating: number | null;
  createdAt: string;
  version: number;
  escalationLevel: number;
}

export interface ApiIncidentDetail extends ApiIncident {
  history: {
    to: IncidentStatus;
    actorLabel: string;
    note: string | null;
    at: string;
    meta: { presence?: StatusEvent["presence"] } | null;
  }[];
  messages: { id: number; kind: "USER" | "SYSTEM" | "SUGGESTION"; text: string; at: string; authorId: string | null; authorName: string | null }[];
  reports: {
    id: number;
    outcome: WorkReport["outcome"];
    note: string;
    materials: WorkReport["materials"];
    photos: number;
    photoUrls?: string[];
    workMin: number | null;
    technicianName: string;
    createdAt: string;
  }[];
}

/** Sự kiện realtime (outbox → Socket.IO) */
export interface RealtimeEvent {
  id: number;
  type: string;
  incidentId: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface ApiCandidate {
  userId: string;
  name: string;
  team: string;
  skill: number;
  load: number;
  distance: number;
  speed: number;
  score: number;
}

/* ---------- Hiển thị thời gian theo giờ Việt Nam ---------- */
const TZ = "Asia/Ho_Chi_Minh";
const clock = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ });
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }); // 2026-12-05
const dayMonth = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", timeZone: TZ });

const dayDiff = (d: Date, now: number) => (Date.parse(dayKey.format(d)) - Date.parse(dayKey.format(now))) / 86_400_000;

export const clockOf = (at: string | number | Date) => clock.format(new Date(at));

/** "14:06" hôm nay · "Hôm qua" · "03/12" */
export function whenLabel(iso: string, now = Date.now()) {
  const d = new Date(iso);
  const diff = dayDiff(d, now);
  if (diff === 0) return clock.format(d);
  if (diff === -1) return "Hôm qua";
  return dayMonth.format(d);
}

/** Hạn SLA: "15:06" · "Ngày mai 08:30" · "07/12 09:00" */
function deadlineLabel(iso: string, now: number) {
  const d = new Date(iso);
  const diff = dayDiff(d, now);
  if (diff === 0) return clock.format(d);
  if (diff === 1) return `Ngày mai ${clock.format(d)}`;
  return `${dayMonth.format(d)} ${clock.format(d)}`;
}

export const remainingMin = (deadline: string, now = Date.now()) => Math.round((Date.parse(deadline) - now) / 60_000);

/** Chuyển bản ghi API sang kiểu Incident mà giao diện đang dùng */
export function toIncident(r: ApiIncident | ApiIncidentDetail, prev?: Incident, now = Date.now()): Incident {
  const done = r.status === "RESOLVED";
  const ai: AiAnalysis | undefined = r.aiNote
    ? { category: r.category, priority: r.priority, confidence: r.aiConfidence, note: r.aiNote, source: r.aiSource, hint: r.aiHint ?? undefined }
    : undefined;
  const detail = "history" in r ? r : undefined;
  const history: StatusEvent[] = detail
    ? detail.history.map((h) => ({
        status: h.to,
        at: whenLabel(h.at, now),
        atIso: h.at,
        by: h.actorLabel,
        note: h.note ?? undefined,
        presence: h.meta?.presence,
      }))
    : (prev?.history ?? []);
  const reports: WorkReport[] | undefined = detail
    ? (detail.reports ?? []).map((w) => ({
        id: `w${w.id}`,
        outcome: w.outcome,
        note: w.note,
        materials: w.materials,
        photos: w.photos,
        photoUrls: w.photoUrls,
        workMin: w.workMin ?? undefined,
        by: w.technicianName,
        at: whenLabel(w.createdAt, now),
      }))
    : prev?.reports;
  const messages: ChatMessage[] = detail
    ? detail.messages.map((m) => ({ id: `m${m.id}`, kind: m.kind === "USER" ? "user" : m.kind === "SYSTEM" ? "system" : "suggestion", authorId: m.authorId ?? undefined, authorLabel: m.authorName ?? undefined, text: m.text, at: whenLabel(m.at, now) }))
    : (prev?.messages ?? []);
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    roomCode: r.roomCode,
    equipmentCode: r.equipmentCode ?? undefined,
    reporterId: r.reporterId,
    assigneeId: r.assigneeId ?? undefined,
    reporterName: r.reporterName ?? (prev?.reporterId === r.reporterId ? prev.reporterName : undefined),
    assigneeName: r.assigneeName ?? (prev?.assigneeId === r.assigneeId ? prev.assigneeName : undefined),
    priority: r.priority,
    status: r.status,
    category: r.category,
    ai,
    classificationReviewed: r.classificationReviewedAt ? { by: r.classificationReviewedBy ?? "", at: whenLabel(r.classificationReviewedAt, now) } : undefined,
    createdAt: whenLabel(r.createdAt, now),
    slaDeadline: done ? "—" : deadlineLabel(r.slaDeadline, now),
    // Tạm hoãn: số phút còn lại đóng băng tại lúc dừng
    slaRemainingMin: done ? 0 : remainingMin(r.slaDeadline, r.slaPausedAt ? Date.parse(r.slaPausedAt) : now),
    slaDeadlineAt: r.slaDeadline,
    slaPaused: !!r.slaPausedAt,
    duplicates: r.duplicates,
    followerIds: r.followerIds,
    photos: r.photos,
    photoUrls: r.photoUrls,
    history,
    messages,
    reports,
    rating: r.rating ?? undefined,
    version: r.version,
    escalationLevel: r.escalationLevel,
  };
}

/* ---------- Thông báo & cảnh báo khẩn ---------- */
export type AlertKind = "CAMPUS" | "FACULTY" | "CLASS" | "AREA" | "PERSONAL" | "EMERGENCY";
export type AlertLevel = "CRITICAL" | "WARNING" | "INFO";

export interface ApiAlert {
  id: string;
  kind: AlertKind;
  level: AlertLevel;
  area: string;
  title: string;
  body: string;
  incidentId: string | null;
  requireAck: boolean;
  recipients: number;
  createdAt: string;
  resolvedAt: string | null;
  confirmedByName: string | null;
  myAck: "SEEN" | "SAFE" | "HELP" | null;
}

export interface AlertStats {
  id: string;
  recipients: number;
  seen: number;
  safe: number;
  help: number;
  resolvedAt: string | null;
  helpUsers?: { id: string; name: string; unit: string; at: string }[];
}

const KIND_SCOPE: Record<AlertKind, NotificationScope> = {
  CAMPUS: "Toàn trường",
  FACULTY: "Khoa",
  CLASS: "Lớp",
  AREA: "Khu vực",
  PERSONAL: "Cá nhân",
  EMERGENCY: "Khu vực",
};

/**
 * Cảnh báo khẩn = loại EMERGENCY hoặc mức CRITICAL ("Nghiêm trọng – sơ tán") đã được người có thẩm quyền xác nhận (D43).
 * Thông báo CRITICAL phát trước D43 không có người xác nhận → giữ là thông báo thường, không bật lại toàn màn hình.
 */
export function isEmergencyAlert(a: Pick<ApiAlert, "kind" | "level" | "confirmedByName">): boolean {
  return a.kind === "EMERGENCY" || (a.level === "CRITICAL" && a.confirmedByName !== null);
}

/** Thông báo từ API → mục trong màn Thông báo (id "a-ALERT-0043") */
export function alertNotification(a: ApiAlert, now = Date.now()): AppNotification {
  const label = whenLabel(a.createdAt, now);
  return {
    id: `a-${a.id}`,
    scope: KIND_SCOPE[a.kind],
    title: a.title,
    day: /^\d{2}:\d{2}$/.test(label) ? "Hôm nay" : label,
    time: clockOf(a.createdAt),
    href: isEmergencyAlert(a) && !a.resolvedAt ? "/emergency" : a.incidentId ? `/incidents/${a.incidentId}` : "/notifications",
    unread: a.myAck === null,
  };
}

/** Cảnh báo khẩn từ API → dữ liệu màn Cảnh báo khẩn. Nội dung tách thành các bước theo câu. */
export function toEmergency(a: ApiAlert): EmergencyAlert {
  return {
    id: a.id,
    tag: a.area.split("·")[0].trim().toUpperCase(),
    headline: a.title,
    zone: a.area,
    title: a.title,
    steps: a.body
      .split(/(?<=[.!?])\s+|\n+/)
      .map((x) => x.trim())
      .filter(Boolean),
    confirmedBy: a.confirmedByName ?? "Phòng Quản trị",
    at: clockOf(a.createdAt),
  };
}

/* ---------- Quản trị ---------- */
export interface ApiStats {
  range: "7d" | "30d" | "semester";
  total: number;
  closed: number;
  avgHours: number | null;
  onTime: number;
  rating: number | null;
  votes: number;
  prev: { total: number; avgHours: number | null };
  areas: Record<string, number>;
  slaHighHours: number;
  resourceUtilization?: { pct: number; approvedHours: number; approvedCount: number; pendingCount: number };
  resourceUsage?: { label: string; pct: number }[];
}

/** GET /stats/operations – chỉ số hiệu quả vận hành (FR-ADM-07), tính ở apps/api/src/domain/kpi.ts */
export type OpsStage = "DISPATCH" | "ACCEPT" | "TRAVEL" | "REPAIR" | "HOLD" | "CONFIRM";
export type OpsSpread = { median: number | null; p90: number | null; mean: number | null };
export type OpsRatio = { n: number; total: number; rate: number | null };
export interface ApiOperations {
  range: ApiStats["range"];
  created: number;
  resolved: number;
  /** giờ */
  resolveHours: OpsSpread;
  /** phút */
  assignMinutes: OpsSpread;
  /** phút ở từng giai đoạn; share = tỷ trọng trên tổng thời gian trung bình */
  stages: (OpsSpread & { stage: OpsStage; share: number | null })[];
  bottleneck: OpsStage | null;
  sla: OpsRatio & { byPriority: Record<Priority, OpsRatio> };
  firstTimeFix: OpsRatio;
  returned: OpsRatio;
  load: { cv: number | null; technicians: { id: string; name: string; incidents: number }[] };
  equipment: { code: string; name: string; roomCode: string | null; failures: number; mtbfDays: number | null }[];
  repeat: OpsRatio;
  prev: {
    created: number;
    resolved: number;
    resolveHoursMedian: number | null;
    assignMinutesMedian: number | null;
    slaRate: number | null;
    firstTimeFixRate: number | null;
    loadCv: number | null;
    repeatRate: number | null;
  };
}

/** GET /ai/insights – đề xuất từ thống kê + phân tích báo cáo khẩn mới nhất (T14) */
export interface ApiInsights {
  suggestions: { kind: "equipment" | "sla" | "area"; text: string }[];
  emergency: {
    id: string;
    title: string;
    roomCode: string;
    floor: number;
    category: CategoryCode;
    confidence: number;
    source: AiAnalysis["source"];
    note: string;
    /** Báo cáo khác cùng tầng, cùng khối trong ±windowMin phút + báo cáo trùng đã gộp */
    related: number;
    windowMin: number;
    createdAt: string;
  } | null;
}

export interface ApiAuditRow {
  id: number;
  actorId: string | null;
  actorLabel: string;
  action: string;
  objectType: string;
  objectId: string;
  diff: Record<string, unknown> | null;
  at: string;
}

export interface ApiDomainEvent {
  id: number;
  type: string;
  createdAt: string;
  publishedAt: string | null;
}

export interface ApiSlaPolicy {
  priority: Priority;
  minutes: number;
}

export interface ApiCategory {
  code: CategoryCode;
  name: string;
  team: string;
  defaultPriority: Priority;
  keywords: string[];
  count30d: number;
}

export interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  unit: string;
  active: boolean;
  team: string | null;
  openTasks: number;
}

export type EquipmentStatus = Equipment["status"];

/** GET /rooms/:slug – công khai (trang phòng sau khi quét QR) */
export interface ApiRoomDetail {
  code: string;
  slug: string;
  floor: number;
  block: string;
  side: string;
  kind: string;
  capacity: number | null;
  equipment: { code: string; name: string; roomCode: string; status: EquipmentStatus }[];
  openIncidents: { id: string; title: string; status: IncidentStatus; equipmentCode: string | null }[];
}

/** GET /equipment?roomCode= – quản lý; số liệu tính từ sự cố thật */
export interface ApiEquipment {
  code: string;
  name: string;
  roomCode: string;
  status: EquipmentStatus;
  failures90d: number;
  openIncidents: number;
  lastIncidentAt: string | null;
  replaceSuggested: boolean;
}

/** GET /equipment/:code – công khai (trang báo sự cố mở từ QR thiết bị) */
export interface ApiEquipmentPublic {
  code: string;
  name: string;
  roomCode: string;
  roomSlug: string;
  status: EquipmentStatus;
  failures90d: number;
}

/** Giờ:phút:giây theo giờ Việt Nam (nhật ký) */
export const clockSec = (at: string) =>
  new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: TZ }).format(new Date(at));

/* ---------- Đặt phòng & tài nguyên ---------- */
export interface ApiBookingResource {
  targetType: "ROOM" | "EQUIPMENT";
  code: string;
  name: string;
  kind: "Studio" | "Phòng máy" | "Phòng học" | "Thiết bị";
  meta: string;
  state: "free" | "busy" | "fix";
  lockReason: string | null;
  takenSlots: string[];
}

export interface ApiBooking {
  id: string;
  targetType: "ROOM" | "EQUIPMENT";
  roomCode: string | null;
  equipmentCode: string | null;
  resourceLabel: string;
  requesterId: string;
  requesterName: string;
  date: string;
  startMin: number;
  endMin: number;
  startTime: string;
  endTime: string;
  purpose: string;
  attendees: number;
  via: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
  rejectReason: string | null;
  createdAt: string;
}

export const fetchBookingResources = (date: string) => api<ApiBookingResource[]>(`/bookings/resources?date=${encodeURIComponent(date)}`);
export const fetchBookings = (params?: { date?: string; mine?: "0" | "1" }) => {
  const qs = new URLSearchParams();
  if (params?.date) qs.set("date", params.date);
  if (params?.mine) qs.set("mine", params.mine);
  const q = qs.toString();
  return api<ApiBooking[]>(`/bookings${q ? `?${q}` : ""}`);
};
export const createBooking = (
  body: {
    targetType: "ROOM" | "EQUIPMENT";
    roomCode?: string;
    equipmentCode?: string;
    date: string;
    startTime: string;
    endTime: string;
    purpose: string;
    attendees?: number;
    via?: "Web" | "PWA" | "Trợ lý AI";
  },
  idemKey: string,
) => api<{ booking: ApiBooking; duplicate: boolean }>("/bookings", { body, headers: { "Idempotency-Key": idemKey } });
export const approveBooking = (id: string) => api<ApiBooking>(`/bookings/${encodeURIComponent(id)}/approve`, { method: "POST" });
export const rejectBooking = (id: string, reason?: string) =>
  api<ApiBooking>(`/bookings/${encodeURIComponent(id)}/reject`, { method: "POST", body: { reason } });
export const cancelBooking = (id: string) => api<ApiBooking>(`/bookings/${encodeURIComponent(id)}/cancel`, { method: "POST" });

/* ---------- Bảo trì định kỳ ---------- */
export type MaintKind = "dien" | "lanh" | "av" | "pccc" | "it";
export interface ApiMaintenancePlan {
  id: string;
  groupName: string;
  kind: MaintKind;
  deviceCount: number;
  cycleDays: number;
  cycleLabel: string;
  nextDate: string;
  assigneeTeam: string;
  progressPct: number;
}
export interface ApiMaintenanceTask {
  id: string;
  planId: string | null;
  title: string;
  kind: MaintKind;
  scheduledDate: string;
  scheduledTime: string;
  assigneeTeam: string;
  roomCode: string | null;
  equipmentCode: string | null;
  status: "SCHEDULED" | "IN_PROGRESS" | "DONE" | "SKIPPED";
  source: string;
  notes: string | null;
}
export interface ApiMaintenanceSuggestion {
  key: string;
  title: string;
  why: string;
  kind: MaintKind;
  roomCode?: string;
  equipmentCode?: string;
  assigneeTeam: string;
  added: boolean;
}
export interface ApiMaintenanceOverview {
  weekStart: string;
  weekEnd: string;
  weekTasks: ApiMaintenanceTask[];
  tasks: ApiMaintenanceTask[];
  plans: ApiMaintenancePlan[];
  suggestions: ApiMaintenanceSuggestion[];
}

export const fetchMaintenance = (weekStart?: string) =>
  api<ApiMaintenanceOverview>(`/maintenance${weekStart ? `?weekStart=${encodeURIComponent(weekStart)}` : ""}`);
export const createMaintenanceTask = (
  body: {
    planId?: string;
    title: string;
    kind: MaintKind;
    scheduledDate: string;
    scheduledTime?: string;
    assigneeTeam: string;
    roomCode?: string;
    equipmentCode?: string;
    source?: "MANUAL" | "PLAN" | "AI_SUGGESTION";
    notes?: string;
  },
  idemKey: string,
) => api<{ task: ApiMaintenanceTask; duplicate: boolean }>("/maintenance/tasks", { body, headers: { "Idempotency-Key": idemKey } });
export const updateMaintenanceTask = (id: string, status: ApiMaintenanceTask["status"]) =>
  api<ApiMaintenanceTask>(`/maintenance/tasks/${encodeURIComponent(id)}`, { method: "PATCH", body: { status } });

/* ---------- Sự kiện & vé QR ---------- */
export interface ApiEvent {
  id: string;
  slug: string;
  type: "Workshop" | "Triển lãm" | "Hội thảo" | "Cuộc thi";
  org: string;
  title: string;
  eventDate: string;
  timeLabel: string;
  place: string;
  placeNote: string | null;
  capacity: number;
  description: string;
  status: string;
  aiSummary: string | null;
  registered: number;
  checkedIn: number;
  feedbackCount: number;
  avgRating: number | null;
  myStatus: "REGISTERED" | "WAITLIST" | "CHECKED_IN" | "CANCELLED" | null;
  state: "reg" | "open" | "wait";
}

export const fetchEvents = () => api<ApiEvent[]>("/events");
export const fetchEventDetail = (slug: string) => api<ApiEvent>(`/events/${encodeURIComponent(slug)}`);
export const createEvent = (
  body: {
    type: ApiEvent["type"];
    org: string;
    title: string;
    eventDate: string;
    timeLabel: string;
    place: string;
    capacity: number;
    description: string;
  },
  idemKey: string,
) => api<{ event: ApiEvent; duplicate: boolean }>("/events", { body, headers: { "Idempotency-Key": idemKey } });
export const registerEvent = (slug: string) => api<{ status: string; duplicate: boolean }>(`/events/${encodeURIComponent(slug)}/register`, { method: "POST" });
export const unregisterEvent = (slug: string) => api<{ status: string }>(`/events/${encodeURIComponent(slug)}/register`, { method: "DELETE" });

/* ---------- Điểm danh QR ---------- */
export interface ApiAttendanceSummary {
  attended: number;
  total: number;
  pct: number;
  late: number;
  absent: number;
  excused: number;
  today: { id: string; subject: string; time: string; room: string; active: boolean; state: "present" | "open" | "closed"; at: string | null }[];
  subjects: { name: string; attended: number; total: number }[];
}
export interface ApiAttendanceSession {
  id: string;
  subject: string;
  roomCode: string;
  sessionDate: string;
  timeLabel: string;
  totalStudents: number;
  requireGps: boolean;
  anchorLat?: number;
  anchorLng?: number;
  radiusM?: number;
  active: boolean;
  qrToken: string;
  ttlSeconds: number;
  present: number;
  late: number;
  absent: number;
  recent: { studentId: string; name: string; unit: string; status: string; via: string; distanceM?: number | null; checkedInAt: string }[];
}

export const fetchAttendanceSummary = () => api<ApiAttendanceSummary>("/attendance/summary");
export const fetchActiveAttendanceSession = () => api<ApiAttendanceSession | null>("/attendance/sessions/active");
export const toggleAttendanceGps = (id: string, body: { requireGps: boolean; anchorLat?: number; anchorLng?: number; radiusM?: number }) =>
  api(`/attendance/sessions/${encodeURIComponent(id)}/gps`, { method: "PATCH", body });
export const endAttendanceSession = (id: string) => api(`/attendance/sessions/${encodeURIComponent(id)}/end`, { method: "POST" });
export const checkInAttendance = (id: string, body: { token?: string; studentId?: string; status?: "PRESENT" | "LATE" | "EXCUSED"; lat?: number; lng?: number }) =>
  api<{ duplicate: boolean }>(`/attendance/sessions/${encodeURIComponent(id)}/check-in`, { method: "POST", body });

export function getCurrentGps(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      reject(new Error("Trình duyệt không hỗ trợ định vị GPS"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) reject(new Error("Bạn đã từ chối quyền truy cập vị trí GPS"));
        else if (err.code === err.TIMEOUT) reject(new Error("Quá thời gian lấy tín hiệu GPS, hãy thử lại"));
        else reject(new Error("Không lấy được vị trí GPS hiện tại"));
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 10_000 },
    );
  });
}

/* ---------- Đồ thất lạc ---------- */
export interface ApiLostFoundItem {
  id: string;
  kind: "FOUND" | "SEEKING";
  title: string;
  place: string;
  description: string | null;
  photoUrls?: string[];
  status: "KEEPING" | "SEEKING" | "RETURNED";
  reporterId: string;
  reporterName: string;
  createdAt: string;
}

export const fetchLostFound = (params?: { kind?: "FOUND" | "SEEKING"; q?: string }) => {
  const qs = new URLSearchParams();
  if (params?.kind) qs.set("kind", params.kind);
  if (params?.q) qs.set("q", params.q);
  const q = qs.toString();
  return api<ApiLostFoundItem[]>(`/lost-found${q ? `?${q}` : ""}`);
};
export const createLostFound = (
  body: { kind: "FOUND" | "SEEKING"; title: string; place: string; description?: string; photoUrls?: string[] },
  idemKey: string,
) =>
  api<{ item: ApiLostFoundItem; duplicate: boolean }>("/lost-found", { body, headers: { "Idempotency-Key": idemKey } });
export const resolveLostFound = (id: string) => api<ApiLostFoundItem>(`/lost-found/${encodeURIComponent(id)}/resolve`, { method: "PATCH" });

/* ---------- Trợ lý AI ---------- */
export interface ApiAssistantReply {
  reply: string;
  source: "GEMINI" | "RULE_DB" | "ACTION";
  links?: { label: string; href: string }[];
  booking?: { id: string; resource: string; time: string; status: string };
}

export const askAssistant = (message: string) => api<ApiAssistantReply>("/assistant/chat", { method: "POST", body: { message } });

/* ---------- Upload ảnh & Web Push ---------- */
export function uploadImage(file: File): Promise<{ url: string; size: number; mime: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được tệp ảnh"));
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      api<{ url: string; size: number; mime: string }>("/uploads", { body: { dataUrl } }).then(resolve, reject);
    };
    reader.readAsDataURL(file);
  });
}

export const fetchVapidPublicKey = () => api<{ publicKey: string }>("/push/vapid-public-key", { token: null });
export const subscribeWebPush = (sub: { endpoint: string; keys: { p256dh: string; auth: string } }) =>
  api<{ ok: boolean }>("/push/subscribe", { body: sub });
export const unsubscribeWebPush = (endpoint: string) =>
  api<{ ok: boolean }>("/push/subscribe", { method: "DELETE", body: { endpoint } });

/* ---------- Ẩn/hiện cuộc trò chuyện theo từng người dùng ---------- */
export const fetchHiddenChats = () => api<{ incidentIds: string[] }>("/incidents/hidden-chats");
export const hideChatRemote = (incidentId: string) =>
  api<{ ok: boolean; hidden: boolean; incidentId: string }>(`/incidents/${encodeURIComponent(incidentId)}/hide-chat`, { method: "PUT" });
export const unhideChatRemote = (incidentId: string) =>
  api<{ ok: boolean; hidden: boolean; incidentId: string }>(`/incidents/${encodeURIComponent(incidentId)}/hide-chat`, { method: "DELETE" });
