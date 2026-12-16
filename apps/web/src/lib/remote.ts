/**
 * Chế độ API: các thao tác của store gọi REST thật, rồi tải lại sự cố bị ảnh hưởng.
 * Store vẫn là bộ nhớ đệm duy nhất phía client nên các màn hình không phải đổi cách đọc dữ liệu.
 */
import type { StoreApi } from "zustand";
import { alertNotification, api, ApiError, clockOf, isEmergencyAlert, remainingMin, toEmergency, toIncident, whenLabel, type ApiAlert, type ApiIncident, type ApiIncidentDetail, type RealtimeEvent } from "./api";
import { PRIORITY, STATUS } from "./labels";
import { invalidateForEvents } from "./query-bridge";
import type { AppNotification, CategoryCode, ChatMessage, Incident, IncidentStatus, Priority, Role } from "./types";
import type { AppState, AppToast, NewReport } from "./store";
import { OUTCOME_TO, type WorkSubmission } from "./work";

type App = Pick<StoreApi<AppState>, "getState" | "setState">;

function upsert(app: App, inc: Incident) {
  app.setState((s) => {
    const has = s.incidents.some((i) => i.id === inc.id);
    return { incidents: has ? s.incidents.map((i) => (i.id === inc.id ? inc : i)) : [inc, ...s.incidents] };
  });
}

/**
 * GET /incidents?detail=true – một yêu cầu trả cả danh sách kèm lịch sử, tin nhắn, báo cáo (trước đây 1 + N yêu cầu).
 * API cũ chưa hỗ trợ detail (bỏ qua tham số, không có `history`) → quay về GET /incidents/:id cho từng sự cố.
 */
export async function loadIncidents(app: App) {
  const rows = await api<(ApiIncident | ApiIncidentDetail)[]>("/incidents?detail=true");
  const batched = rows.length === 0 || "history" in rows[0];
  const details = batched ? rows : await Promise.all(rows.map((r) => api<ApiIncidentDetail>(`/incidents/${r.id}`).catch(() => r)));
  const now = Date.now();
  app.setState({ incidents: details.map((d) => toIncident(d, undefined, now)), loaded: true });
}

/** Tải lại một sự cố; không còn quyền xem (ví dụ bị phân công lại cho người khác) thì bỏ khỏi danh sách */
export async function refresh(app: App, id: string) {
  try {
    const d = await api<ApiIncidentDetail>(`/incidents/${id}`);
    upsert(app, toIncident(d, app.getState().incidents.find((i) => i.id === id)));
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) app.setState((s) => ({ incidents: s.incidents.filter((i) => i.id !== id) }));
    else throw e;
  }
}

/** POST /incidents với Idempotency-Key → incident.created */
export async function submit(app: App, r: NewReport, key: string) {
  const res = await api<{ id: string; duplicate: boolean; merged: boolean }>("/incidents", {
    body: { title: r.title, description: r.description, roomCode: r.roomCode, equipmentCode: r.equipmentCode, categoryHint: r.categoryHint, photos: r.photos, photoUrls: r.photoUrls ?? [] },
    headers: { "Idempotency-Key": key },
  });
  await refresh(app, res.id);
  return { id: res.id, merged: res.merged };
}

/** PATCH /incidents/:id/status kèm version → incident.status_changed. Xung đột 409 → tải lại để thấy trạng thái thật */
export async function transition(app: App, id: string, to: IncidentStatus, note?: string) {
  const cur = app.getState().incidents.find((i) => i.id === id);
  try {
    await api(`/incidents/${id}/status`, { method: "PATCH", body: { to, note, version: cur?.version } });
  } finally {
    await refresh(app, id);
  }
}

/** PATCH /incidents/:id/status { to: IN_PROGRESS, presence.qr } → incident.status_changed (FR-LIFE-07) */
export async function checkIn(app: App, id: string, qr: string) {
  const cur = app.getState().incidents.find((i) => i.id === id);
  try {
    await api(`/incidents/${id}/status`, { method: "PATCH", body: { to: "IN_PROGRESS", presence: { qr }, version: cur?.version } });
  } finally {
    await refresh(app, id).catch(() => {});
  }
}

/** PATCH /incidents/:id/status { to, note, report } → incident.status_changed + work_reports (FR-LIFE-08) */
export async function submitWork(app: App, id: string, w: WorkSubmission) {
  const cur = app.getState().incidents.find((i) => i.id === id);
  try {
    await api(`/incidents/${id}/status`, {
      method: "PATCH",
      body: { to: OUTCOME_TO[w.outcome], note: w.note, version: cur?.version, report: { materials: w.materials, photos: w.photos, photoUrls: w.photoUrls ?? [], workMin: w.workMin } },
    });
  } finally {
    // Trả việc: KTV không còn quyền xem → refresh bỏ sự cố khỏi danh sách
    await refresh(app, id).catch(() => {});
  }
}

/** POST /incidents/:id/assign → incident.assigned */
export async function assign(app: App, id: string, staffId: string) {
  try {
    await api(`/incidents/${id}/assign`, { body: { staffId } });
  } finally {
    await refresh(app, id);
  }
}

/** Phân loại mà quản lý đang thấy – server so khớp để không duyệt nhầm kết quả AI vừa đổi */
const expectedOf = (i: Incident | undefined) => (i?.ai ? { category: i.category, priority: i.priority, aiSource: i.ai.source } : undefined);

/** POST /incidents/:id/classification/confirm → incident.classification_confirmed */
export async function confirmClassification(app: App, id: string) {
  try {
    await api(`/incidents/${id}/classification/confirm`, { body: { expected: expectedOf(app.getState().incidents.find((i) => i.id === id)) } });
  } finally {
    await refresh(app, id);
  }
}

/** PATCH /incidents/:id/classification → incident.reclassified (đổi mức thì hạn SLA dời theo) */
export async function reclassify(app: App, id: string, category: CategoryCode, priority: Priority, acknowledgePastDeadline?: boolean) {
  const expected = expectedOf(app.getState().incidents.find((i) => i.id === id));
  try {
    const r = await api<{ reassignSuggested: boolean }>(`/incidents/${id}/classification`, {
      method: "PATCH",
      body: { category, priority, expected, ...(acknowledgePastDeadline ? { acknowledgePastDeadline: true } : {}) },
    });
    return { reassignSuggested: r.reassignSuggested };
  } finally {
    await refresh(app, id);
  }
}

/** POST /incidents/:id/escalate → incident.escalated (FR-SLA-08) */
export async function escalate(app: App, id: string, reason: string, expectedLevel: number) {
  try {
    await api(`/incidents/${id}/escalate`, { body: { reason, expectedLevel } });
  } finally {
    await refresh(app, id);
  }
}

function appendMessage(app: App, incidentId: string, msg: ChatMessage): boolean {
  const existing = app.getState().incidents.find((i) => i.id === incidentId);
  if (!existing) return false;
  app.setState((s) => ({
    incidents: s.incidents.map((i) => {
      if (i.id !== incidentId || i.messages.some((m) => m.id === msg.id)) return i;
      return { ...i, messages: [...i.messages, msg] };
    }),
  }));
  return true;
}

/** POST /incidents/:id/messages → chat.message_sent */
export async function sendMessage(app: App, id: string, text: string) {
  const saved = await api<{
    id: number;
    kind: "USER" | "SYSTEM" | "SUGGESTION";
    authorId: string | null;
    authorName?: string | null;
    text: string;
    at: string;
  }>(`/incidents/${id}/messages`, { body: { text } });
  const added = appendMessage(app, id, {
    id: `m${saved.id}`,
    kind: saved.kind === "USER" ? "user" : saved.kind === "SYSTEM" ? "system" : "suggestion",
    authorId: saved.authorId ?? undefined,
    authorLabel: saved.authorName ?? undefined,
    text: saved.text,
    at: whenLabel(saved.at),
  });
  if (!added) await refresh(app, id).catch(() => {});
}

/** POST /incidents/:id/rating → incident.rated */
export async function rate(app: App, id: string, stars: number) {
  await api(`/incidents/${id}/rating`, { body: { stars } });
  await refresh(app, id);
}

/** Thông báo cá nhân sinh từ sự kiện realtime */
function notificationOf(e: RealtimeEvent, me: string, role: Role): AppNotification | null {
  const manager = role === "MANAGER";
  const p = e.payload as {
    reporterId?: string;
    assigneeId?: string;
    authorId?: string;
    userId?: string;
    userName?: string;
    room?: string;
    subject?: string;
    kind?: string;
    action?: string;
    status?: string;
    slug?: string;
    title?: string;
    to?: IncidentStatus;
    outcome?: "FIXED" | "ON_HOLD" | "RETURNED";
    escalationLevel?: number;
    manual?: boolean;
    by?: string;
    priority?: Priority;
    previous?: { priority?: Priority };
  };
  const base = { id: `e${e.id}`, scope: "Cá nhân" as const, day: "Hôm nay" as const, time: clockOf(e.createdAt), href: `/incidents/${e.incidentId}`, unread: true };
  switch (e.type) {
    case "incident.created":
      return p.reporterId === me ? { ...base, title: `Đã tiếp nhận sự cố #${e.incidentId}` } : { ...base, scope: "Khu vực", title: `Sự cố mới #${e.incidentId} cần điều phối` };
    case "incident.assigned":
      if (p.assigneeId === me) return { ...base, href: `/tech/${e.incidentId}`, title: `Bạn được giao sự cố #${e.incidentId}` };
      return p.reporterId === me ? { ...base, title: `Sự cố #${e.incidentId} đã được phân công kỹ thuật viên` } : null;
    case "incident.status_changed":
      // SLA engine đặt quá hạn: báo KTV và điều phối, kèm bậc chuyển cấp
      if (p.to === "OVERDUE" && (p.assigneeId === me || manager))
        return { ...base, scope: manager ? "Khu vực" : "Cá nhân", href: manager ? "/admin/incidents" : `/tech/${e.incidentId}`, title: `Sự cố #${e.incidentId} quá hạn SLA – chuyển cấp bậc ${p.escalationLevel ?? 1}` };
      // KTV trả việc → điều phối phân công lại
      if (p.outcome === "RETURNED") {
        if (manager) return { ...base, scope: "Khu vực", href: "/admin/dispatch", title: `KTV trả việc #${e.incidentId} – cần phân công lại` };
        return p.reporterId === me ? { ...base, title: `Sự cố #${e.incidentId} đang được phân công lại` } : null;
      }
      return p.reporterId === me && p.to ? { ...base, title: `Sự cố #${e.incidentId}: ${STATUS[p.to].label.toLowerCase()}` } : null;
    case "incident.sla_warning":
      return p.assigneeId === me || manager
        ? { ...base, href: manager ? "/admin/incidents" : `/tech/${e.incidentId}`, title: `Sự cố #${e.incidentId} đã dùng 75% thời hạn SLA` }
        : null;
    case "incident.escalated":
      if (p.manual) {
        // Quản lý chuyển cấp thủ công: báo các quản lý khác và KTV đang giữ việc
        if (manager) return { ...base, scope: "Khu vực", href: "/admin/incidents", title: `${p.by ?? "Quản lý"} chuyển cấp sự cố #${e.incidentId} lên bậc ${p.escalationLevel ?? 1}` };
        return p.assigneeId === me ? { ...base, href: `/tech/${e.incidentId}`, title: `Sự cố #${e.incidentId} đã được chuyển cấp – ưu tiên xử lý` } : null;
      }
      return manager ? { ...base, scope: "Khu vực", href: "/admin/incidents", title: `Sự cố #${e.incidentId} quá hạn 2 giờ – chuyển cấp bậc 2` } : null;
    case "incident.duplicate_merged": {
      // Báo cáo trùng được gộp (FR-REP-07): người báo trước biết có thêm người gặp cùng sự cố
      const d = e.payload as { followerId?: string; duplicates?: number };
      if (d.followerId === me) return { ...base, title: `Báo cáo của bạn đã gộp vào sự cố #${e.incidentId} đang được xử lý` };
      return p.reporterId === me ? { ...base, title: `Thêm ${d.duplicates ?? 1} người báo cùng sự cố #${e.incidentId}` } : null;
    }
    case "incident.classified":
      // AI đổi mức ưu tiên → báo điều phối (hạn SLA đã tính lại theo mức mới)
      return manager && p.priority && p.previous?.priority && p.priority !== p.previous.priority
        ? { ...base, scope: "Khu vực", href: "/admin/incidents", title: `AI đổi mức sự cố #${e.incidentId}: ${PRIORITY[p.previous.priority].label} → ${PRIORITY[p.priority].label}` }
        : null;
    case "incident.reclassified":
      // Quản lý đổi mức ưu tiên → báo KTV được giao và người báo
      return !manager && (p.assigneeId === me || p.reporterId === me) && p.priority && p.previous?.priority && p.priority !== p.previous.priority
        ? {
            ...base,
            href: p.assigneeId === me ? `/tech/${e.incidentId}` : `/incidents/${e.incidentId}`,
            title: `Sự cố #${e.incidentId} đổi mức ưu tiên: ${PRIORITY[p.previous.priority].label} → ${PRIORITY[p.priority].label}`,
          }
        : null;
    case "chat.message_sent":
      return p.authorId !== me ? { ...base, title: `Tin nhắn mới ở sự cố #${e.incidentId}` } : null;
    case "booking.created":
      return manager ? { ...base, scope: "Khu vực", href: "/admin/bookings", title: `Yêu cầu đặt phòng mới #${e.incidentId}` } : null;
    case "booking.approved":
      return p.userId === me ? { ...base, href: "/booking", title: `Yêu cầu đặt phòng #${e.incidentId} đã được duyệt` } : null;
    case "booking.rejected":
      return p.userId === me ? { ...base, href: "/booking", title: `Yêu cầu đặt phòng #${e.incidentId} không được duyệt` } : null;
    case "event.waitlist_promoted":
      return p.userId === me
        ? { ...base, href: p.slug ? `/events/${p.slug}` : "/events", title: "Bạn đã được chuyển từ danh sách chờ sang đăng ký chính thức" }
        : null;
    case "maintenance.scheduled":
      return role === "TECHNICIAN"
        ? { ...base, href: "/tech/maintenance", title: `Lịch bảo trì mới${p.title ? `: ${p.title}` : ""}` }
        : null;
    case "alert.ack":
      return manager && p.status === "HELP"
        ? { ...base, scope: "Khu vực", href: "/admin/alerts", title: `${p.userName ?? "Một người dùng"} báo cần hỗ trợ khẩn (#${e.incidentId})` }
        : null;
    case "booking.cancelled":
      return manager ? { ...base, scope: "Khu vực", href: "/admin/bookings", title: `Huỷ yêu cầu đặt phòng #${e.incidentId}` } : null;
    case "campus.loan_created":
      return manager ? { ...base, scope: "Khu vực", href: "/admin/bookings", title: `Phiếu mượn thiết bị mới${p.room ? ` tại ${p.room}` : ""}` } : null;
    case "lost_found.created":
      return {
        ...base,
        scope: "Toàn trường",
        href: "/lost-found",
        title: `${p.kind === "FOUND" ? "Nhặt được đồ" : "Tìm đồ thất lạc"}: ${p.title ?? e.incidentId}`,
      };
    case "event.created":
      return {
        ...base,
        scope: "Toàn trường",
        href: p.slug ? `/events/${p.slug}` : "/events",
        title: `Sự kiện mới: ${p.title ?? e.incidentId}`,
      };
    case "attendance.session_updated":
      return role === "STUDENT" && p.action === "created"
        ? { ...base, scope: "Lớp", href: "/attendance", title: `Mở phiên điểm danh QR: ${p.subject ?? "Lớp học"}` }
        : null;
    default:
      return null;
  }
}

function toastToneOf(e: RealtimeEvent): AppToast["tone"] {
  const p = e.payload as { to?: IncidentStatus; outcome?: string; priority?: Priority; status?: string; level?: string };
  if (
    (e.type === "alert.ack" && p.status === "HELP") ||
    e.type === "incident.escalated" ||
    (e.type === "incident.status_changed" && p.to === "OVERDUE") ||
    (e.type === "incident.created" && p.priority === "EMERGENCY")
  ) {
    return "danger";
  }
  if (
    e.type === "incident.created" ||
    e.type === "incident.sla_warning" ||
    (e.type === "incident.status_changed" && (p.outcome === "RETURNED" || p.to === "ON_HOLD"))
  ) {
    return "accent";
  }
  if (
    e.type === "incident.assigned" ||
    (e.type === "incident.status_changed" && p.to === "RESOLVED") ||
    e.type === "booking.approved" ||
    e.type === "event.waitlist_promoted"
  ) {
    return "success";
  }
  if (e.type === "incident.classified" || e.type === "incident.reclassified") {
    return "violet";
  }
  if ((e.type === "alert.sent" || e.type === "alert.created") && p.level === "WARNING") {
    return "accent";
  }
  return "brand";
}

/** Thứ tự hiển thị: hôm nay trước hôm qua, rồi các ngày cũ hơn (dd/MM), mới trước cũ */
const dayKeyOf = (d: string) => {
  if (d === "Hôm nay") return "9999-99-99";
  if (d === "Hôm qua") return "9999-99-98";
  const m = d.match(/^(\d{2})\/(\d{2})$/);
  return m ? `0000-${m[2]}-${m[1]}` : d;
};
const byTime = (a: AppNotification, b: AppNotification) =>
  a.day === b.day ? b.time.localeCompare(a.time) : dayKeyOf(b.day).localeCompare(dayKeyOf(a.day));

/** GET /alerts → thông báo khu vực/toàn trường + cảnh báo khẩn đang hiệu lực */
export async function loadAlerts(app: App) {
  const rows = await api<ApiAlert[]>("/alerts");
  const now = Date.now();
  const active = rows.find((a) => isEmergencyAlert(a) && !a.resolvedAt);
  app.setState((s) => {
    const dismissed = new Set(s.dismissedNotificationIds);
    const alertNotifs = rows.map((a) => alertNotification(a, now)).filter((n) => !dismissed.has(n.id));
    return {
      alerts: rows,
      notifications: [...s.notifications.filter((n) => !n.id.startsWith("a-") && !dismissed.has(n.id)), ...alertNotifs].sort(byTime),
      emergencyActive: !!active,
      ...(active
        ? { emergency: toEmergency(active), emergencyAck: active.myAck === "SAFE" ? "safe" : active.myAck === "HELP" ? "help" : "none" }
        : {}),
    };
  });
}

/** POST /alerts/:id/ack → alert.ack (chỉ điều phối nhận) */
export async function ackAlert(app: App, id: string, status: "SEEN" | "SAFE" | "HELP") {
  await api(`/alerts/${id}/ack`, { body: { status } });
  await loadAlerts(app);
}

/** Đánh dấu đã đọc: thông báo từ API ghi "đã xem" lên server để Phòng Quản trị thống kê */
export async function markAlertsSeen(app: App) {
  const unread = app.getState().alerts.filter((a) => a.myAck === null);
  await Promise.all(unread.map((a) => api(`/alerts/${a.id}/ack`, { body: { status: "SEEN" } }).catch(() => {})));
  if (unread.length) await loadAlerts(app);
}

/** Sự kiện realtime (hoặc bù khi kết nối lại) → thông báo + tải lại sự cố & query các phân hệ liên quan */
export async function applyEvents(app: App, events: RealtimeEvent[], silent: boolean) {
  if (events.some((e) => e.type.startsWith("alert.") && e.type !== "alert.ack")) await loadAlerts(app).catch(() => {});
  if (silent) return; // lần đầu thiết bị này kết nối: dữ liệu vừa tải đủ, chỉ ghi mốc sự kiện
  invalidateForEvents(events);
  const { userId: me, role } = app.getState();
  const pairs = events
    .map((e) => ({ event: e, notif: notificationOf(e, me, role) }))
    .filter((x): x is { event: RealtimeEvent; notif: AppNotification } => x.notif !== null);

  const dismissed = new Set(app.getState().dismissedNotificationIds);
  const existingIds = new Set(app.getState().notifications.map((n) => n.id));
  const addedPairs = pairs.filter((x) => !existingIds.has(x.notif.id) && !dismissed.has(x.notif.id));

  if (addedPairs.length) {
    app.setState((s) => {
      const known = new Set(s.notifications.map((n) => n.id));
      const dis = new Set(s.dismissedNotificationIds);
      const nextNotifs = addedPairs.map((x) => x.notif).filter((n) => !known.has(n.id) && !dis.has(n.id));
      return nextNotifs.length ? { notifications: [...nextNotifs.reverse(), ...s.notifications].sort(byTime) } : {};
    });
  }

  // Tạo pop-up (toast) cho thông báo mới từ sự kiện realtime (tối đa 3 pop-up/lô)
  const nextToasts: AppToast[] = [];
  for (const { event: e, notif } of addedPairs) {
    nextToasts.push({
      id: notif.id,
      title: notif.title,
      scope: notif.scope,
      time: notif.time,
      href: notif.href,
      tone: toastToneOf(e),
    });
  }
  for (const e of events) {
    if (e.type !== "alert.sent" && e.type !== "alert.created") continue;
    const ap = e.payload as { kind?: string; level?: string; title?: string; body?: string; area?: string };
    if (ap.kind === "EMERGENCY" || ap.level === "CRITICAL") continue;
    const toastId = `a-${e.incidentId}`;
    if (dismissed.has(toastId)) continue;
    nextToasts.push({
      id: toastId,
      title: ap.title ?? "Thông báo mới",
      body: ap.body ?? (ap.area ? `Khu vực: ${ap.area}` : undefined),
      scope: "Khu vực",
      time: clockOf(e.createdAt),
      href: "/notifications",
      tone: toastToneOf(e),
    });
  }
  for (const t of nextToasts.slice(-3)) {
    app.getState().pushToast(t);
  }
  const incidentIds = new Set(events.filter((e) => e.type.startsWith("incident.")).map((e) => e.incidentId));
  for (const e of events) {
    if (!e.type.startsWith("chat.")) continue;
    const cp = e.payload as { messageId?: number | string; authorId?: string; authorName?: string; text?: string };
    const appended =
      e.type === "chat.message_sent" && cp.messageId !== undefined && typeof cp.text === "string"
        ? appendMessage(app, e.incidentId, {
            id: `m${cp.messageId}`,
            kind: "user",
            authorId: typeof cp.authorId === "string" ? cp.authorId : undefined,
            authorLabel: typeof cp.authorName === "string" ? cp.authorName : undefined,
            text: cp.text,
            at: whenLabel(e.createdAt),
          })
        : false;
    if (!appended) incidentIds.add(e.incidentId);
  }
  await Promise.all([...incidentIds].map((id) => refresh(app, id).catch(() => {})));
}

/** Đếm ngược SLA theo đồng hồ thật (gọi định kỳ trong useEffect, không gọi khi render) */
export function tickSla(app: App) {
  const now = Date.now();
  app.setState((s) => ({
    incidents: s.incidents.map((i) => (i.slaDeadlineAt && i.status !== "RESOLVED" && !i.slaPaused ? { ...i, slaRemainingMin: remainingMin(i.slaDeadlineAt, now) } : i)),
  }));
}
