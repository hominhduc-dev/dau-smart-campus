/**
 * Lớp gọi API NestJS (apps/api).
 * Có NEXT_PUBLIC_API_URL → chế độ API thật (đăng nhập JWT, REST, Socket.IO).
 * Không đặt → chế độ demo: dữ liệu giả lập trong lib/mock-data.ts như trước.
 */
import type { AiAnalysis, AppNotification, CategoryCode, ChatMessage, EmergencyAlert, Equipment, Incident, IncidentStatus, NotificationScope, Priority, Role, StatusEvent, WorkReport } from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
export const apiMode = API_URL !== "";

/** Tài khoản demo do apps/api/src/db/seed.ts tạo – dùng cho các nút "Đăng nhập nhanh khi demo" */
export const DEMO_ACCOUNTS: Record<Role, string> = {
  STUDENT: "minhanh@st.dau.edu.vn",
  LECTURER: "tung.dt@dau.edu.vn",
  TECHNICIAN: "b.tv@dau.edu.vn",
  MANAGER: "quantri@dau.edu.vn",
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
}

const KIND_SCOPE: Record<AlertKind, NotificationScope> = {
  CAMPUS: "Toàn trường",
  FACULTY: "Khoa",
  CLASS: "Lớp",
  AREA: "Khu vực",
  PERSONAL: "Cá nhân",
  EMERGENCY: "Khu vực",
};

/** Thông báo từ API → mục trong màn Thông báo (id "a-ALERT-0043") */
export function alertNotification(a: ApiAlert, now = Date.now()): AppNotification {
  const day = whenLabel(a.createdAt, now);
  return {
    id: `a-${a.id}`,
    scope: KIND_SCOPE[a.kind],
    title: a.title,
    day: day === "Hôm qua" ? "Hôm qua" : "Hôm nay",
    time: clockOf(a.createdAt),
    href: a.kind === "EMERGENCY" && !a.resolvedAt ? "/emergency" : a.incidentId ? `/incidents/${a.incidentId}` : "/notifications",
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
