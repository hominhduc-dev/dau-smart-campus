"use client";

import { create } from "zustand";
import { classifyByRules } from "./ai";
import { enqueue, markSent, postReport, requestBackgroundSync, type SendResult } from "./offline-queue";
import { EMERGENCY, INCIDENTS, NOTIFICATIONS, SEED_QUEUE, SLA_HOURS } from "./mock-data";
import type {
  AppNotification,
  CategoryCode,
  ChatMessage,
  Incident,
  IncidentStatus,
  QueuedReport,
  Role,
} from "./types";

/**
 * Store phía client cho bản demo không có backend.
 * Mỗi action tương ứng một API/domain event của NestJS sau này (ghi chú bên cạnh).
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

export interface NewReport {
  title: string;
  description: string;
  roomCode: string;
  equipmentCode?: string;
  categoryHint?: CategoryCode;
  photos: number;
}

export type RealtimeState = "connected" | "reconnecting" | "offline";

interface AppState {
  role: Role;
  userId: string;
  incidents: Incident[];
  notifications: AppNotification[];
  queue: QueuedReport[];
  online: boolean;
  realtime: RealtimeState;
  emergencyActive: boolean;
  emergencyAck: "none" | "safe" | "help";
  roomChange: Record<string, string>; // incidentId -> phòng mới

  setRole: (r: Role) => void;
  /** POST /incidents (Idempotency-Key) → incident.created */
  submitReport: (r: NewReport) => { queued: boolean; id?: string };
  /** Mạng đổi trạng thái (sự kiện online/offline hoặc nút mô phỏng) – có mạng thì gửi lại hàng đợi */
  setOnline: (v: boolean) => void;
  /** POST /incidents cho từng báo cáo chờ, header Idempotency-Key → incident.created (bản trùng bị server bỏ qua) */
  flushQueue: () => Promise<void>;
  /** Kết quả gửi từ Service Worker (Background Sync) hoặc từ vòng gửi của client */
  applySent: (results: SendResult[]) => void;
  /** Nạp hàng đợi còn lưu trong IndexedDB khi mở lại ứng dụng */
  hydrateQueue: (pending: QueuedReport[], sent: QueuedReport[]) => void;
  setRealtime: (s: RealtimeState) => void;
  /** POST /incidents/:id/messages → chat.message.sent */
  sendMessage: (id: string, text: string) => void;
  /** PATCH /incidents/:id/status → incident.status_changed */
  transition: (id: string, to: IncidentStatus, note?: string) => void;
  confirmRoomChange: (id: string, room: string) => void;
  /** POST /incidents/:id/assignments → incident.assigned */
  assign: (id: string, staffId: string, staffName: string, score: string) => void;
  rate: (id: string, stars: number) => void;
  markAllRead: () => void;
  ackEmergency: (v: "safe" | "help") => void;
  triggerEmergency: () => void;
}

export const useApp = create<AppState>((set, get) => ({
  role: "STUDENT",
  userId: ROLE_USER.STUDENT,
  incidents: INCIDENTS,
  notifications: NOTIFICATIONS,
  queue: SEED_QUEUE,
  online: true,
  realtime: "connected",
  emergencyActive: true,
  emergencyAck: "none",
  roomChange: {},

  setRole: (r) => set({ role: r, userId: ROLE_USER[r] }),

  submitReport: (r) => {
    if (!get().online) {
      // Khoá idempotency sinh một lần khi tạo báo cáo, đi theo báo cáo qua mọi lần gửi lại
      const rec: QueuedReport = {
        idempotencyKey: crypto.randomUUID(),
        title: r.title,
        description: r.description,
        roomCode: r.roomCode,
        equipmentCode: r.equipmentCode,
        photos: r.photos,
        sizeMb: +(r.photos * 1.6).toFixed(1),
        createdAt: DEMO_TIME,
      };
      set((s) => ({ queue: [...s.queue, rec] }));
      void enqueue(rec).then(requestBackgroundSync);
      return { queued: true };
    }
    const id = createIncident(set, get, r);
    return { queued: false, id };
  },

  setOnline: (v) => {
    if (get().online === v) return;
    set({ online: v, realtime: v ? "reconnecting" : "offline" });
    if (v) {
      void get().flushQueue();
      // Socket.IO kết nối lại và đồng bộ sự kiện bị lỡ
      setTimeout(() => set({ realtime: "connected" }), 1500);
    }
  },

  flushQueue: async () => {
    if (flushing) return;
    flushing = true;
    try {
      for (const q of get().queue.filter((x) => !x.sentAs)) {
        if (!get().online) break;
        let res: SendResult;
        try {
          res = await postReport(q);
        } catch {
          break; // vẫn mất mạng – giữ nguyên hàng đợi, lần sau gửi tiếp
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
      // Idempotent cả ở client: chỉ tạo sự cố nếu id này chưa có
      if (!get().incidents.some((i) => i.id === r.id)) {
        createIncident(set, get, { title: q.title, description: q.description ?? q.title, roomCode: q.roomCode, equipmentCode: q.equipmentCode, photos: q.photos }, r.id);
      }
      set((s) => ({ queue: s.queue.map((x) => (x.idempotencyKey === r.idempotencyKey ? { ...x, sentAs: r.id } : x)) }));
    }
  },

  hydrateQueue: (pending, sent) =>
    set((s) => {
      const known = new Set(s.queue.map((q) => q.idempotencyKey));
      return { queue: [...s.queue, ...[...sent, ...pending].filter((q) => !known.has(q.idempotencyKey))] };
    }),

  setRealtime: (s) => set({ realtime: s }),

  sendMessage: (id, text) =>
    set((s) => ({
      incidents: s.incidents.map((i) =>
        i.id === id
          ? { ...i, messages: [...i.messages, { id: nextMsgId(), kind: "user", authorId: s.userId, text, at: DEMO_TIME }] }
          : i,
      ),
    })),

  transition: (id, to, note) =>
    set((s) => {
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
    set((s) => ({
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

  rate: (id, stars) => set((s) => ({ incidents: s.incidents.map((i) => (i.id === id ? { ...i, rating: stars } : i)) })),

  markAllRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, unread: false })) })),

  ackEmergency: (v) => set({ emergencyAck: v }),
  triggerEmergency: () => set({ emergencyActive: true, emergencyAck: "none" }),
}));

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
  }));
  return id;
}

export const EMERGENCY_ALERT = EMERGENCY;
