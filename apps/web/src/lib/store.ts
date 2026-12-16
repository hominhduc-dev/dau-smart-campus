"use client";

import { create, type StoreApi, type UseBoundStore } from "zustand";
import { classifyByRules } from "./ai";
import { API_URL, ApiError, apiMode, clockOf, DEMO_ACCOUNTS, DEMO_PASSWORD, homeOf, login, loadSession, registerAccount, saveSession, setUnauthorizedHandler, type ApiAlert, type Session } from "./api";
import { connectRealtime, disconnectRealtime } from "./realtime";
import * as remote from "./remote";
import { discard, enqueue, markFailed, markSent, postReport, QueueRejected, requestBackgroundSync, saveSwConfig, type QueueFailure, type SendResult } from "./offline-queue";
import { categoryByCode, EMERGENCY, equipmentByCode, INCIDENTS, NOTIFICATIONS, roomBySlug, SEED_QUEUE, SLA_HOURS, userById } from "./mock-data";
import { parseQr } from "./qr";
import { OUTCOME_TO, workError, workingStatus, type WorkSubmission } from "./work";
import { ESCALATION_TARGET, escalationLevelOf, PRIORITY } from "./labels";
import type {
  AppNotification,
  CategoryCode,
  ChatMessage,
  EmergencyAlert,
  Incident,
  IncidentStatus,
  NotificationScope,
  Priority,
  QueuedReport,
  Role,
} from "./types";

/**
 * Store phía client – bộ nhớ đệm duy nhất mà các màn hình đọc.
 * Hai chế độ (lib/api.ts):
 * - demo (không đặt NEXT_PUBLIC_API_URL): action tự cập nhật dữ liệu giả lập;
 * - API: action gọi REST của apps/api (lib/remote.ts), Socket.IO đẩy thay đổi của người khác về.
 * Mỗi action tương ứng một API/domain event (ghi chú bên cạnh).
 */

const ROLE_USER: Record<Role, string> = {
  STUDENT: "u-sv1",
  LECTURER: "u-gv1",
  TECHNICIAN: "u-ktv1",
  MANAGER: "u-ql1",
};

let seq = 129;
let msgSeq = 100;
let flushing = false;
const nextMsgId = () => `m${++msgSeq}`;
const DEMO_TIME = "14:24";
/** Trạng thái mà đồng hồ SLA đang chạy (khớp apps/api/src/domain/sla.ts#SLA_RUNNING) */
const SLA_RUNNING_DEMO: IncidentStatus[] = ["NEW", "ASSIGNED", "ACCEPTED", "IN_PROGRESS"];

export interface NewReport {
  title: string;
  description: string;
  roomCode: string;
  equipmentCode?: string;
  categoryHint?: CategoryCode;
  photos: number;
  photoUrls?: string[];
}

export type RealtimeState = "connected" | "reconnecting" | "offline";

export interface AppToast {
  id: string;
  title: string;
  body?: string;
  scope: NotificationScope;
  time: string;
  href: string;
  tone?: "brand" | "accent" | "danger" | "success" | "violet";
}

export interface AppState {
  role: Role;
  userId: string;
  /** Chế độ API: phiên đăng nhập (JWT) */
  session: Session | null;
  /** Chế độ API: đã tải xong danh sách sự cố lần đầu */
  loaded: boolean;
  incidents: Incident[];
  notifications: AppNotification[];
  dismissedNotificationIds: string[];
  toasts: AppToast[];
  queue: QueuedReport[];
  online: boolean;
  realtime: RealtimeState;
  emergencyActive: boolean;
  emergencyAck: "none" | "safe" | "help";
  /** Cảnh báo khẩn đang hiển thị (demo: dữ liệu giả lập; API: cảnh báo chưa kết thúc mới nhất) */
  emergency: EmergencyAlert;
  /** Chế độ API: thông báo gần đây từ GET /alerts */
  alerts: ApiAlert[];
  roomChange: Record<string, string>; // incidentId -> phòng mới
  techOnShift: boolean;
  /** Tăng mỗi khi đăng nhập/đăng ký thành công để kiểm tra và nhắc bật thông báo */
  notifyPromptNonce: number;

  setRole: (r: Role) => void;
  setTechOnShift: (on: boolean) => void;
  requestNotifyPrompt: () => void;
  clearNotifyPrompt: () => void;
  /** POST /auth/login → bắt đầu phiên: tải sự cố, mở Socket.IO. Trả về trang chủ theo vai trò */
  signIn: (email: string, password: string) => Promise<string>;
  /** POST /auth/register (Idempotency-Key + OTP) → user.created; bắt đầu phiên Sinh viên ngay sau khi đăng ký */
  signUp: (input: { name: string; email: string; unit: string; password: string; otp: string }, idemKey: string) => Promise<string>;
  /** Đăng nhập nhanh bằng tài khoản demo của vai trò (chế độ API) */
  signInAs: (r: Role) => Promise<string>;
  /** Mở lại ứng dụng khi còn phiên đã lưu */
  startSession: (s: Session) => void;
  signOut: () => void;
  /** POST /incidents (Idempotency-Key) → incident.created */
  /** merged: báo cáo được gộp vào sự cố trùng đang mở (FR-REP-07), id là sự cố đó */
  submitReport: (r: NewReport) => Promise<{ queued: boolean; id?: string; merged?: boolean }>;
  /** Mạng đổi trạng thái (sự kiện online/offline hoặc nút mô phỏng) – có mạng thì gửi lại hàng đợi */
  setOnline: (v: boolean) => void;
  /**
   * POST /incidents cho từng báo cáo chờ, header Idempotency-Key → incident.created (bản trùng bị server bỏ qua).
   * Server từ chối hẳn (4xx, D33) → đánh dấu failed, gửi tiếp bản sau; lỗi mạng/tạm thời → dừng, thử lại sau.
   */
  flushQueue: () => Promise<void>;
  /** Kết quả gửi từ Service Worker (Background Sync) hoặc từ vòng gửi của client */
  applySent: (results: SendResult[]) => void;
  /** POST /incidents bị từ chối hẳn (4xx, D33) – từ Service Worker hoặc vòng gửi của client; không phát event */
  applyFailed: (failed: QueueFailure[]) => void;
  /** Chỉ trên máy: người dùng xoá báo cáo không gửi được khỏi hàng đợi; không gọi API */
  discardQueued: (key: string) => void;
  /** Nạp hàng đợi còn lưu trong IndexedDB khi mở lại ứng dụng */
  hydrateQueue: (pending: QueuedReport[], sent: QueuedReport[]) => void;
  setRealtime: (s: RealtimeState) => void;
  /** POST /incidents/:id/messages → chat.message.sent. Chế độ API: lỗi ném ra để màn chat báo và giữ lại chữ */
  sendMessage: (id: string, text: string) => Promise<void>;
  /** PATCH /incidents/:id/status → incident.status_changed */
  transition: (id: string, to: IncidentStatus, note?: string) => void;
  /**
   * PATCH /incidents/:id/status { to: IN_PROGRESS, presence.qr } → incident.status_changed (FR-LIFE-07).
   * QR sai phòng / không hợp lệ → ApiError 422 (WRONG_ROOM, QR_INVALID), không đổi gì.
   */
  checkIn: (id: string, qr: string) => Promise<void>;
  /** PATCH /incidents/:id/status { to, note, report } → incident.status_changed + work_reports (FR-LIFE-08) */
  submitWork: (id: string, w: WorkSubmission) => Promise<void>;
  /** Chỉ chế độ demo – đổi phòng thuộc đặt phòng, ngoài phạm vi (D07, D23); không gọi API */
  confirmRoomChange: (id: string, room: string) => void;
  /** POST /incidents/:id/assignments → incident.assigned */
  assign: (id: string, staffId: string, staffName: string, score: string) => void;
  /** POST /incidents/:id/rating → incident.rated */
  rate: (id: string, stars: number) => void;
  /** POST /incidents/:id/classification/confirm → incident.classification_confirmed */
  confirmClassification: (id: string) => Promise<void>;
  /**
   * PATCH /incidents/:id/classification → incident.reclassified.
   * Hạn SLA mới đã qua mà chưa đồng ý → ApiError code SLA_DEADLINE_PAST (không lưu gì).
   */
  reclassify: (id: string, category: CategoryCode, priority: Priority, acknowledgePastDeadline?: boolean) => Promise<{ reassignSuggested: boolean }>;
  /**
   * POST /incidents/:id/escalate → incident.escalated (FR-SLA-08).
   * Bậc vừa đổi bởi người khác → ApiError code ESCALATION_CHANGED; đã bậc 2 → MAX_ESCALATION.
   */
  escalate: (id: string, reason: string) => Promise<void>;
  /** Chế độ API: POST /alerts/:id/ack { SEEN } cho từng thông báo chưa xem → alert.ack */
  markAllRead: () => void;
  /** Đánh dấu 1 thông báo đã đọc */
  markNotificationRead: (id: string) => void;
  /** Xoá 1 thông báo khỏi danh sách (và lưu danh sách đã xoá để không nạp lại) */
  deleteNotification: (id: string) => void;
  /** Xoá toàn bộ thông báo đang hiển thị */
  clearNotifications: () => void;
  /** Hiện pop-up thông báo mới trong ứng dụng */
  pushToast: (t: AppToast) => void;
  /** Đóng pop-up thông báo */
  dismissToast: (id: string) => void;
  /** Chế độ API: tải lại danh sách thông báo từ GET /alerts */
  reloadAlerts: () => Promise<void>;
  /** POST /alerts/:id/ack { SEEN } → alert.ack – đánh dấu đã xem và ẩn banner thông báo */
  dismissAlert: (alertId: string) => void;
  /** POST /alerts/:id/ack { SAFE | HELP } → alert.ack */
  ackEmergency: (v: "safe" | "help") => Promise<void>;
  /** Mở màn cảnh báo khẩn → POST /alerts/:id/ack { SEEN } */
  seenEmergency: () => void;
  /** Đếm ngược SLA theo đồng hồ thật (chế độ API) */
  tickSla: () => void;
}

export const useApp: UseBoundStore<StoreApi<AppState>> = create<AppState>((set, get) => ({
  role: "STUDENT",
  userId: ROLE_USER.STUDENT,
  session: null,
  loaded: !apiMode,
  incidents: apiMode ? [] : INCIDENTS,
  notifications: NOTIFICATIONS,
  dismissedNotificationIds: [],
  toasts: [],
  queue: apiMode ? [] : SEED_QUEUE,
  online: true,
  realtime: "connected",
  emergencyActive: !apiMode,
  emergencyAck: "none",
  emergency: EMERGENCY,
  alerts: [],
  roomChange: {},
  techOnShift: true,
  notifyPromptNonce: 0,

  setRole: (r) => set({ role: r, userId: ROLE_USER[r] }),
  setTechOnShift: (on) => set({ techOnShift: on }),
  requestNotifyPrompt: () => set((s) => ({ notifyPromptNonce: s.notifyPromptNonce + 1 })),
  clearNotifyPrompt: () => set({ notifyPromptNonce: 0 }),

  signIn: async (email, password) => {
    const s = await login(email, password);
    saveSession(s);
    // Lượt đăng nhập mới: bỏ dữ liệu của phiên trước
    set({ incidents: [], loaded: false, queue: [] });
    get().startSession(s);
    return homeOf(s.user.role);
  },

  signUp: async (input, idemKey) => {
    const s = await registerAccount(input, idemKey);
    saveSession(s);
    set({ incidents: [], loaded: false, queue: [] });
    get().startSession(s);
    return homeOf(s.user.role);
  },

  signInAs: (r) => get().signIn(DEMO_ACCOUNTS[r], DEMO_PASSWORD),

  startSession: (session) => {
    const dismissed = loadDismissedNotifications(session.user.id);
    const dismissedSet = new Set(dismissed);
    set({
      session,
      role: session.user.role,
      userId: session.user.id,
      dismissedNotificationIds: dismissed,
      notifications: loadNotifications(session.user.id).filter((n) => !dismissedSet.has(n.id)),
      toasts: [],
    });
    void saveSwConfig({ apiUrl: API_URL, token: session.token }).catch(() => {});
    void remote.loadIncidents(useApp).catch(() => set({ loaded: true }));
    void remote.loadAlerts(useApp).catch(() => {});
    connectRealtime(session.token, session.user.id, {
      onEvents: (events, silent) => void remote.applyEvents(useApp, events, silent),
      onStatus: (st) => set({ realtime: st }),
      onAuthError: () => expireSession(),
    });
  },

  signOut: () => {
    if (!apiMode) {
      set({ notifyPromptNonce: 0 });
      return; // demo: không có phiên, giữ nguyên dữ liệu giả lập
    }
    disconnectRealtime();
    saveSession(null);
    void saveSwConfig(null).catch(() => {});
    set({
      session: null,
      incidents: [],
      loaded: false,
      queue: [],
      alerts: [],
      notifications: [],
      dismissedNotificationIds: [],
      toasts: [],
      emergencyActive: false,
      notifyPromptNonce: 0,
    });
  },

  submitReport: async (r) => {
    const queueIt = () => {
      // Khoá idempotency sinh một lần khi tạo báo cáo, đi theo báo cáo qua mọi lần gửi lại
      const rec: QueuedReport = {
        idempotencyKey: crypto.randomUUID(),
        title: r.title,
        description: r.description,
        roomCode: r.roomCode,
        equipmentCode: r.equipmentCode,
        photos: r.photos,
        sizeMb: +(r.photos * 1.6).toFixed(1),
        createdAt: apiMode ? clockOf(Date.now()) : DEMO_TIME,
      };
      set((s) => ({ queue: [...s.queue, rec] }));
      void enqueue(rec).then(requestBackgroundSync);
      return { queued: true };
    };
    if (!get().online) return queueIt();
    if (!apiMode) {
      const dup = mergeDemo(set, get, r);
      return dup ? { queued: false, id: dup, merged: true } : { queued: false, id: createIncident(set, get, r) };
    }
    try {
      return { queued: false, ...(await remote.submit(useApp, r, crypto.randomUUID())) };
    } catch (e) {
      // Mất mạng giữa chừng (fetch ném TypeError) → vào hàng đợi, gửi lại sau với khoá mới của hàng đợi
      if (e instanceof TypeError) return queueIt();
      throw e;
    }
  },

  setOnline: (v) => {
    if (get().online === v) return;
    set({ online: v, realtime: v ? "reconnecting" : "offline" });
    if (v) {
      void get().flushQueue();
      // Chế độ API: Socket.IO tự kết nối lại, báo "connected" sau khi đồng bộ bù sự kiện bị lỡ
      if (!apiMode) setTimeout(() => set({ realtime: "connected" }), 1500);
    }
  },

  flushQueue: async () => {
    if (flushing) return;
    flushing = true;
    try {
      for (const q of get().queue.filter((x) => !x.sentAs && !x.failed)) {
        if (!get().online) break;
        let res: SendResult;
        try {
          res = await postReport(q);
        } catch (e) {
          if (e instanceof QueueRejected) {
            // Server từ chối hẳn – giữ lại kèm lý do cho người dùng xem, không chặn các bản phía sau
            get().applyFailed([{ idempotencyKey: q.idempotencyKey, message: e.message }]);
            await markFailed(q.idempotencyKey, e.message).catch(() => {});
            continue;
          }
          break; // mất mạng / lỗi tạm thời – giữ nguyên hàng đợi, lần sau gửi tiếp
        }
        get().applySent([res]);
        await markSent(q.idempotencyKey, res.id).catch(() => {});
      }
    } finally {
      flushing = false;
    }
  },

  applySent: (results) => {
    for (const r of results) {
      const q = get().queue.find((x) => x.idempotencyKey === r.idempotencyKey);
      if (!q || q.sentAs) continue;
      // Chế độ API: lấy bản ghi thật từ server
      if (apiMode) void remote.refresh(useApp, r.id).catch(() => {});
      // Idempotent cả ở client: chỉ tạo sự cố nếu id này chưa có
      else if (!get().incidents.some((i) => i.id === r.id)) {
        createIncident(set, get, { title: q.title, description: q.description ?? q.title, roomCode: q.roomCode, equipmentCode: q.equipmentCode, photos: q.photos }, r.id);
      }
      set((s) => ({ queue: s.queue.map((x) => (x.idempotencyKey === r.idempotencyKey ? { ...x, sentAs: r.id } : x)) }));
    }
  },

  applyFailed: (failed) => {
    const reason = new Map(failed.map((f) => [f.idempotencyKey, f.message]));
    set((s) => ({ queue: s.queue.map((x) => (!x.sentAs && reason.has(x.idempotencyKey) ? { ...x, failed: reason.get(x.idempotencyKey) } : x)) }));
  },

  discardQueued: (key) => {
    set((s) => ({ queue: s.queue.filter((x) => x.idempotencyKey !== key) }));
    void discard(key).catch(() => {});
  },

  hydrateQueue: (pending, sent) =>
    set((s) => {
      const known = new Set(s.queue.map((q) => q.idempotencyKey));
      return { queue: [...s.queue, ...[...sent, ...pending].filter((q) => !known.has(q.idempotencyKey))] };
    }),

  setRealtime: (s) => set({ realtime: s }),

  sendMessage: async (id, text) => {
    if (apiMode) return remote.sendMessage(useApp, id, text);
    set((s) => ({
      incidents: s.incidents.map((i) =>
        i.id === id
          ? { ...i, messages: [...i.messages, { id: nextMsgId(), kind: "user", authorId: s.userId, text, at: DEMO_TIME }] }
          : i,
      ),
    }));
  },

  transition: (id, to, note) =>
    apiMode
      ? void remote.transition(useApp, id, to, note).catch(() => {})
      : set((s) => {
      const actor = s.role === "TECHNICIAN" ? "Trần Văn B" : s.role === "MANAGER" ? "Phòng Quản trị" : "Nguyễn Minh Anh";
      const sysText: Partial<Record<IncidentStatus, string>> = {
        ACCEPTED: "KTV Trần Văn B đã nhận việc",
        IN_PROGRESS: "KTV đã quét QR xác nhận có mặt tại phòng",
        AWAITING_CONFIRMATION: "KTV báo đã xử lý xong – chờ người báo xác nhận",
        ON_HOLD: "Tạm hoãn chờ linh kiện – SLA tạm dừng",
        RESOLVED: "Người báo đã xác nhận – sự cố hoàn thành",
      };
      return {
        incidents: s.incidents.map((i) => {
          if (i.id !== id) return i;
          const msgs: ChatMessage[] = sysText[to]
            ? [...i.messages, { id: nextMsgId(), kind: "system", text: sysText[to]!, at: DEMO_TIME }]
            : i.messages;
          return { ...i, status: to, history: [...i.history, { status: to, at: DEMO_TIME, by: actor, note }], messages: msgs };
        }),
      };
    }),

  // Chế độ demo áp cùng luật với API (domain/presence.ts)
  checkIn: async (id, qr) => {
    if (apiMode) return remote.checkIn(useApp, id, qr);
    const cur = get().incidents.find((i) => i.id === id);
    if (!cur) throw new ApiError(404, `Không có sự cố ${id}`);
    const from = workingStatus(cur);
    if (!(from === "ACCEPTED" || from === "ON_HOLD")) throw new ApiError(409, `Không thể bắt đầu xử lý khi sự cố ở trạng thái ${cur.status}`);
    const target = parseQr(qr);
    const room = target?.kind === "room" ? roomBySlug(target.slug)?.code : target ? equipmentByCode(target.code)?.roomCode : undefined;
    if (!target || !room) throw new ApiError(422, "Mã QR không phải của hệ thống – quét QR dán ở cửa phòng hoặc trên thiết bị", "QR_INVALID");
    if (room !== cur.roomCode) throw new ApiError(422, `Mã QR thuộc ${room}, sự cố ở ${cur.roomCode} – tới đúng phòng rồi quét lại`, "WRONG_ROOM");
    const presence = target.kind === "room" ? { via: "room" as const, code: target.slug } : { via: "equipment" as const, code: target.code };
    const text = `Kỹ thuật viên đã quét QR ${presence.via === "room" ? "phòng" : `thiết bị ${presence.code}`} – có mặt tại ${cur.roomCode}, bắt đầu xử lý`;
    set((s) => ({
      incidents: s.incidents.map((i) =>
        i.id === id
          ? {
              ...i,
              status: "IN_PROGRESS",
              history: [...i.history, { status: "IN_PROGRESS", at: DEMO_TIME, by: userById(s.userId)?.name ?? "Kỹ thuật viên", presence }],
              messages: [...i.messages, { id: nextMsgId(), kind: "system", text, at: DEMO_TIME }],
            }
          : i,
      ),
    }));
  },

  submitWork: async (id, w) => {
    if (apiMode) return remote.submitWork(useApp, id, w);
    const err = workError(w.outcome, w.note, w.photos);
    if (err) throw new ApiError(422, err, "REPORT_INCOMPLETE");
    const to = OUTCOME_TO[w.outcome];
    const text: Record<typeof w.outcome, string> = {
      FIXED: "Kỹ thuật viên báo đã xử lý xong – chờ người báo xác nhận",
      ON_HOLD: "Tạm hoãn chờ linh kiện – SLA tạm dừng",
      RETURNED: "Kỹ thuật viên trả việc – chờ điều phối phân công lại",
    };
    set((s) => {
      const by = userById(s.userId)?.name ?? "Kỹ thuật viên";
      return {
        incidents: s.incidents.map((i) =>
          i.id === id
            ? {
                ...i,
                status: to,
                assigneeId: w.outcome === "RETURNED" ? undefined : i.assigneeId,
                history: [...i.history, { status: to, at: DEMO_TIME, by, note: w.note }],
                messages: [...i.messages, { id: nextMsgId(), kind: "system", text: `${text[w.outcome]}: ${w.note}`, at: DEMO_TIME }],
                reports: [...(i.reports ?? []), { id: `w${nextMsgId()}`, ...w, by, at: DEMO_TIME }],
              }
            : i,
        ),
      };
    });
  },

  confirmRoomChange: (id, room) =>
    set((s) => ({
      roomChange: { ...s.roomChange, [id]: room },
      incidents: s.incidents.map((i) =>
        i.id === id
          ? { ...i, messages: [...i.messages, { id: nextMsgId(), kind: "system", text: `Đã đổi buổi học sang ${room} · gửi thông báo đến 42 người`, at: DEMO_TIME }] }
          : i,
      ),
    })),

  assign: (id, staffId, staffName, score) =>
    apiMode
      ? void remote.assign(useApp, id, staffId).catch(() => {})
      : set((s) => ({
      incidents: s.incidents.map((i) =>
        i.id === id
          ? {
              ...i,
              assigneeId: staffId,
              status: "ASSIGNED",
              history: [...i.history, { status: "ASSIGNED", at: DEMO_TIME, by: "Phòng Quản trị", note: `${staffName} · điểm ${score}` }],
              messages: [...i.messages, { id: nextMsgId(), kind: "system", text: `Đã phân công ${staffName} (điểm ${score})`, at: DEMO_TIME }],
            }
          : i,
      ),
    })),

  confirmClassification: async (id) => {
    if (apiMode) return remote.confirmClassification(useApp, id);
    set((s) => ({
      incidents: s.incidents.map((i) => (i.id === id && !i.classificationReviewed ? { ...i, classificationReviewed: { by: "Phòng Quản trị", at: DEMO_TIME } } : i)),
    }));
  },

  // Chế độ demo áp cùng luật với API (incidents.service.ts#escalate)
  escalate: async (id, reason) => {
    const cur = get().incidents.find((i) => i.id === id);
    if (!cur) return;
    const level = escalationLevelOf(cur);
    if (apiMode) return remote.escalate(useApp, id, reason, level);
    if (cur.status === "RESOLVED") throw new ApiError(409, "Sự cố đã hoàn thành – không chuyển cấp");
    if (level >= 2) throw new ApiError(409, "Sự cố đã ở bậc chuyển cấp cao nhất", "MAX_ESCALATION");
    const next = (level + 1) as 1 | 2;
    set((s) => ({
      incidents: s.incidents.map((i) =>
        i.id === id
          ? {
              ...i,
              escalationLevel: next,
              messages: [...i.messages, { id: nextMsgId(), kind: "system", text: `Phòng Quản trị chuyển cấp bậc ${next} (${ESCALATION_TARGET[next]}): ${reason}`, at: DEMO_TIME }],
            }
          : i,
      ),
    }));
  },

  // Chế độ demo áp cùng luật với API (incidents.service.ts#reclassify) trên số phút SLA còn lại
  reclassify: async (id, category, priority, acknowledgePastDeadline) => {
    if (apiMode) return remote.reclassify(useApp, id, category, priority, acknowledgePastDeadline);
    const cur = get().incidents.find((i) => i.id === id);
    if (!cur) return { reassignSuggested: false };
    const running = SLA_RUNNING_DEMO.includes(cur.status);
    const remaining = cur.slaRemainingMin + Math.round((SLA_HOURS[priority] - SLA_HOURS[cur.priority]) * 60);
    if (running && remaining <= 0 && !acknowledgePastDeadline) {
      throw new ApiError(409, `Hạn SLA mới đã qua ${-remaining} phút – sự cố sẽ chuyển Quá hạn ngay khi lưu`, "SLA_DEADLINE_PAST");
    }
    // Đang quá hạn mà hạn mới còn ở tương lai → quay về trạng thái ngay trước OVERDUE
    let status = cur.status;
    if (cur.status === "OVERDUE" && remaining > 0) {
      const at = cur.history.findLastIndex((h) => h.status === "OVERDUE");
      const prev = at > 0 ? cur.history[at - 1].status : undefined;
      if (!prev || !SLA_RUNNING_DEMO.includes(prev)) throw new ApiError(409, "Phân công lại trước khi hạ mức ưu tiên của sự cố quá hạn", "REASSIGN_FIRST");
      status = prev;
    } else if (running && remaining <= 0) status = "OVERDUE";
    const name = (c: CategoryCode) => categoryByCode(c)?.name ?? c;
    set((s) => ({
      incidents: s.incidents.map((i) =>
        i.id !== id
          ? i
          : {
              ...i,
              category,
              priority,
              status,
              slaRemainingMin: remaining,
              ai: {
                category,
                priority,
                confidence: 1,
                source: "MANUAL",
                note: `Sửa tay bởi Phòng Quản trị. Trước đó: ${name(i.category)} · ${PRIORITY[i.priority].label}.`,
                hint: i.ai?.hint,
              },
              classificationReviewed: { by: "Phòng Quản trị", at: DEMO_TIME },
              history: status !== i.status ? [...i.history, { status, at: DEMO_TIME, by: "Phòng Quản trị", note: "Đổi mức ưu tiên" }] : i.history,
              messages: [...i.messages, { id: nextMsgId(), kind: "system", text: `Phòng Quản trị sửa phân loại: ${name(category)} · mức ${PRIORITY[priority].label}`, at: DEMO_TIME }],
            },
      ),
    }));
    return { reassignSuggested: !!cur.assigneeId && category !== cur.category };
  },

  rate: (id, stars) =>
    apiMode ? void remote.rate(useApp, id, stars).catch(() => {}) : set((s) => ({ incidents: s.incidents.map((i) => (i.id === id ? { ...i, rating: stars } : i)) })),

  markAllRead: () => {
    set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, unread: false })) }));
    if (apiMode) void remote.markAlertsSeen(useApp);
  },
  markNotificationRead: (id) => {
    set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, unread: false } : n)) }));
    if (apiMode && id.startsWith("a-")) {
      const alertId = id.slice(2);
      const hit = get().alerts.find((a) => a.id === alertId);
      if (hit && hit.myAck === null) void remote.ackAlert(useApp, alertId, "SEEN").catch(() => {});
    }
  },
  deleteNotification: (id) => {
    set((s) => ({
      notifications: s.notifications.filter((n) => n.id !== id),
      dismissedNotificationIds: s.dismissedNotificationIds.includes(id) ? s.dismissedNotificationIds : [id, ...s.dismissedNotificationIds].slice(0, 200),
    }));
    if (apiMode && id.startsWith("a-")) {
      const alertId = id.slice(2);
      const hit = get().alerts.find((a) => a.id === alertId);
      if (hit && hit.myAck === null) void remote.ackAlert(useApp, alertId, "SEEN").catch(() => {});
    }
  },
  clearNotifications: () => {
    set((s) => {
      const ids = s.notifications.map((n) => n.id);
      const merged = [...new Set([...ids, ...s.dismissedNotificationIds])].slice(0, 200);
      return { notifications: [], dismissedNotificationIds: merged };
    });
    if (apiMode) void remote.markAlertsSeen(useApp);
  },
  pushToast: (t) =>
    set((s) => {
      if (s.toasts.some((x) => x.id === t.id)) return {};
      return { toasts: [t, ...s.toasts].slice(0, 4) };
    }),
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  reloadAlerts: async () => {
    if (apiMode) await remote.loadAlerts(useApp).catch(() => {});
  },
  dismissAlert: (alertId) => {
    set((s) => ({
      alerts: s.alerts.map((a) => (a.id === alertId ? { ...a, myAck: a.myAck ?? "SEEN" } : a)),
      notifications: s.notifications.map((n) => (n.id === `a-${alertId}` ? { ...n, unread: false } : n)),
    }));
    if (apiMode) void remote.ackAlert(useApp, alertId, "SEEN").catch(() => {});
  },

  ackEmergency: async (v) => {
    set({ emergencyAck: v });
    if (apiMode) {
      await remote.ackAlert(useApp, get().emergency.id, v === "safe" ? "SAFE" : "HELP").catch(() => {});
    }
  },
  seenEmergency: () => {
    const { emergency, alerts } = get();
    if (apiMode && alerts.some((a) => a.id === emergency.id && a.myAck === null)) void remote.ackAlert(useApp, emergency.id, "SEEN").catch(() => {});
  },
  tickSla: () => remote.tickSla(useApp),
}));

/** Token hết hạn, bị thu hồi hoặc tài khoản bị khoá (REST 401 hay server ngắt socket) → xoá phiên, về màn đăng nhập */
function expireSession() {
  useApp.getState().signOut();
  if (typeof window !== "undefined" && window.location.pathname !== "/") window.location.replace("/");
}
setUnauthorizedHandler(expireSession);

/** Chế độ API: thông báo sinh từ sự kiện realtime và danh sách ID đã xoá được giữ qua lần tải lại trang */
const notifKey = (userId: string) => `dau.notifications.${userId}`;
const dismissedNotifKey = (userId: string) => `dau.dismissedNotifs.${userId}`;
function loadNotifications(userId: string): AppNotification[] {
  try {
    const raw = localStorage.getItem(notifKey(userId));
    return raw ? (JSON.parse(raw) as AppNotification[]) : [];
  } catch {
    return [];
  }
}
function loadDismissedNotifications(userId: string): string[] {
  try {
    const raw = localStorage.getItem(dismissedNotifKey(userId));
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}
if (apiMode && typeof window !== "undefined") {
  useApp.subscribe((s, prev) => {
    if (!s.session) return;
    try {
      if (s.notifications !== prev.notifications) {
        localStorage.setItem(notifKey(s.session.user.id), JSON.stringify(s.notifications.filter((n) => !n.id.startsWith("a-")).slice(0, 50)));
      }
      if (s.dismissedNotificationIds !== prev.dismissedNotificationIds) {
        localStorage.setItem(dismissedNotifKey(s.session.user.id), JSON.stringify(s.dismissedNotificationIds.slice(0, 200)));
      }
    } catch {
      // hết dung lượng / chế độ riêng tư – chỉ mất lịch sử thông báo cũ
    }
  });
}

export const restoreSession = () => (apiMode ? loadSession() : null);

/** Trạng thái sự cố còn nhận gộp báo cáo trùng (khớp apps/api/src/domain/dedupe.ts#MERGEABLE) */
const MERGEABLE_DEMO: IncidentStatus[] = ["NEW", "ASSIGNED", "ACCEPTED", "IN_PROGRESS", "ON_HOLD", "OVERDUE"];

/**
 * Chế độ demo: cùng luật gộp với API (domain/dedupe.ts) – cùng phòng, cùng thiết bị (hoặc cùng danh mục),
 * sự cố còn mở. Dữ liệu giả lập không có giờ tạo thật nên bỏ qua cửa sổ 2 giờ. Trả id sự cố được gộp vào.
 */
function mergeDemo(set: (fn: (s: AppState) => Partial<AppState>) => void, get: () => AppState, r: NewReport): string | null {
  const category = classifyByRules(`${r.title} ${r.description}`, r.categoryHint).category;
  const hit = get()
    .incidents.filter(
      (i) =>
        i.roomCode === r.roomCode &&
        MERGEABLE_DEMO.includes(i.status) &&
        (r.equipmentCode && i.equipmentCode ? r.equipmentCode === i.equipmentCode : i.category === category),
    )
    .at(-1); // danh sách mới trước cũ sau → phần tử cuối là bản tạo sớm nhất
  if (!hit) return null;
  const me = get().userId;
  const name = userById(me)?.name ?? "Bạn";
  set((s) => ({
    incidents: s.incidents.map((i) =>
      i.id === hit.id
        ? {
            ...i,
            duplicates: i.duplicates + 1,
            photos: i.photos + r.photos,
            followerIds: i.reporterId === me || i.followerIds?.includes(me) ? i.followerIds : [...(i.followerIds ?? []), me],
            messages: [
              ...i.messages,
              { id: nextMsgId(), kind: "system", text: `Gộp báo cáo trùng của ${name}: “${r.title}” – sự cố này đã có ${i.duplicates + 2} báo cáo`, at: DEMO_TIME },
            ],
          }
        : i,
    ),
  }));
  return hit.id;
}

function createIncident(
  set: (fn: (s: AppState) => Partial<AppState>) => void,
  get: () => AppState,
  r: NewReport,
  serverId?: string,
): string {
  const id = serverId ?? `SC-0${seq++}`;
  const ai = classifyByRules(`${r.title} ${r.description}`, r.categoryHint);
  const slaMin = Math.round(SLA_HOURS[ai.priority] * 60);
  const incident: Incident = {
    id,
    title: r.title,
    description: r.description,
    roomCode: r.roomCode,
    equipmentCode: r.equipmentCode,
    reporterId: get().userId,
    priority: ai.priority,
    status: "NEW",
    category: ai.category,
    ai,
    createdAt: DEMO_TIME,
    slaDeadline: `+${SLA_HOURS[ai.priority]} giờ`,
    slaRemainingMin: slaMin,
    duplicates: 0,
    photos: r.photos,
    history: [{ status: "NEW", at: DEMO_TIME, by: "Bạn" }],
    messages: [{ id: nextMsgId(), kind: "system", text: `Hệ thống đã tạo luồng trao đổi cho sự cố #${id}`, at: DEMO_TIME }],
  };
  set((s) => ({
    incidents: [incident, ...s.incidents],
    notifications: [
      { id: `n-${id}`, scope: "Cá nhân", title: `Đã tiếp nhận sự cố #${id}`, day: "Hôm nay", time: DEMO_TIME, href: `/incidents/${id}`, unread: true },
      ...s.notifications,
    ],
    toasts: [
      { id: `n-${id}`, scope: "Cá nhân" as const, title: `Đã tiếp nhận sự cố #${id}`, body: r.title, time: DEMO_TIME, href: `/incidents/${id}`, tone: "accent" as const },
      ...s.toasts.filter((t) => t.id !== `n-${id}`),
    ].slice(0, 4),
  }));
  return id;
}

