"use client";

import { create } from "zustand";
import { classifyByRules } from "./ai";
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
  /** Service Worker Background Sync → gửi lại hàng đợi */
  setOnline: (v: boolean) => void;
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
    const key = `${r.roomCode}-${r.title}`.toLowerCase().replace(/\s+/g, "-").slice(0, 24);
    if (!get().online) {
      set((s) => ({
        queue: [
          ...s.queue,
          { idempotencyKey: key, title: r.title, roomCode: r.roomCode, photos: r.photos, sizeMb: +(r.photos * 1.6).toFixed(1), createdAt: DEMO_TIME },
        ],
      }));
      return { queued: true };
    }
    const id = createIncident(set, get, r);
    return { queued: false, id };
  },

  setOnline: (v) => {
    set({ online: v, realtime: v ? "reconnecting" : "offline" });
    if (v) {
      // Gửi lại hàng đợi, server dùng idempotencyKey để bỏ bản trùng
      const pending = get().queue.filter((q) => !q.sentAs);
      for (const q of pending) {
        const id = createIncident(set, get, { title: q.title, description: q.title, roomCode: q.roomCode, photos: q.photos });
        set((s) => ({ queue: s.queue.map((x) => (x.idempotencyKey === q.idempotencyKey ? { ...x, sentAs: id } : x)) }));
      }
      // Socket.IO kết nối lại và đồng bộ sự kiện bị lỡ
      setTimeout(() => set({ realtime: "connected" }), 1500);
    }
  },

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
): string {
  const id = `SC-0${seq++}`;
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
