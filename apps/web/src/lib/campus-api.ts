import { api, apiMode } from "./api";
import type { CampusEvent, EventState, LostState } from "./future-data";

export interface ApiCampusEvent {
  slug: string;
  type: "Workshop" | "Triển lãm" | "Hội thảo" | "Cuộc thi";
  org: string;
  day: string;
  date: string;
  dateLong: string;
  time: string;
  title: string;
  place: string;
  placeNote: string | null;
  registered: number;
  capacity: number;
  state: EventState;
  adminState: "Đang diễn ra" | "Mở đăng ký" | "Hết chỗ" | "Đã kết thúc";
  checkedIn: number;
  feedbackCount: number;
  aiSummary: string;
  desc: string;
  scope: string;
}

export interface ApiRoomBooking {
  id: string;
  resourceName: string;
  resourceMeta: string;
  resourceKind: string;
  day: number;
  slot: string;
  timeRange: string;
  requesterName: string;
  purpose: string;
  people: number;
  via: string;
  status: "pending" | "approved" | "rejected";
  checkNote: string;
  ok: boolean;
}

export interface ApiLostFoundItem {
  id: string;
  title: string;
  place: string;
  dateLabel: string;
  poster: string;
  kind: "found" | "lost";
  status: LostState;
}

export interface ApiMaintenanceResponse {
  plans: {
    id: number;
    equipmentGroup: string;
    quantity: number;
    cycle: string;
    nextDate: string;
    team: string;
    progressPct: number;
  }[];
  tasks: {
    id: string;
    dayLabel: string;
    title: string;
    assigneeLabel: string;
    kind: "dien" | "lanh" | "av" | "pccc" | "it";
    roomCode: string;
    deviceName: string;
    status: "pending" | "in_progress" | "done";
    steps: { id: string; label: string; done: boolean }[];
    note: string;
  }[];
}

export interface ApiAttendanceResponse {
  records: {
    id: number;
    subject: string;
    timeRange: string;
    roomCode: string;
    attended: number;
    total: number;
    todayState: "present" | "open" | null;
    checkedAt: string | null;
  }[];
  classStats: {
    id: number;
    className: string;
    lecturer: string;
    rate: number;
    absentOver20: number;
    suspectCount: number;
  }[];
}

export const toCampusEvent = (e: ApiCampusEvent): CampusEvent => ({
  slug: e.slug,
  type: e.type,
  org: e.org,
  day: e.day,
  date: e.date,
  dateLong: e.dateLong,
  time: e.time,
  title: e.title,
  place: e.place,
  placeNote: e.placeNote ?? undefined,
  registered: e.registered,
  capacity: e.capacity,
  state: e.state,
  desc: e.desc,
});

export const campusApi = {
  enabled: () => apiMode,
  events: () => api<ApiCampusEvent[]>("/campus/events"),
  createEvent: (body: { title: string; dateLong: string; time: string; place: string; desc: string; scope: string }) =>
    api<ApiCampusEvent>("/campus/events", { method: "POST", body }),
  toggleEvent: (slug: string) => api<ApiCampusEvent>(`/campus/events/${encodeURIComponent(slug)}/toggle`, { method: "POST" }),
  bookings: () => api<ApiRoomBooking[]>("/campus/bookings"),
  createBooking: (body: { resourceName: string; day: number; slot: string; timeRange: string; purpose: string; people: number; via?: string }) =>
    api<ApiRoomBooking>("/campus/bookings", { method: "POST", body }),
  patchBooking: (id: string, status: "approved" | "rejected") =>
    api<ApiRoomBooking>(`/campus/bookings/${encodeURIComponent(id)}`, { method: "PATCH", body: { status } }),
  lostFound: () => api<ApiLostFoundItem[]>("/campus/lost-found"),
  patchLostFound: (id: string, status: LostState) =>
    api<ApiLostFoundItem>(`/campus/lost-found/${encodeURIComponent(id)}`, { method: "PATCH", body: { status } }),
  maintenance: () => api<ApiMaintenanceResponse>("/campus/maintenance"),
  patchMaintenance: (id: string, body: { steps?: { id: string; label: string; done: boolean }[]; note?: string; status?: "pending" | "in_progress" | "done" }) =>
    api(`/campus/maintenance/${encodeURIComponent(id)}`, { method: "PATCH", body }),
  attendance: () => api<ApiAttendanceResponse>("/campus/attendance"),
  createLoan: (body: { room: string; receiveAt: string; returnAt: string; items: { name: string; qty: number }[] }) =>
    api("/campus/loans", { method: "POST", body }),
};
