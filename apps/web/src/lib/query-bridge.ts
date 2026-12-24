/**
 * Cầu nối giữa sự kiện realtime (Socket.IO / outbox) và bộ nhớ đệm TanStack Query.
 * Khi có sự kiện mới hoặc sự kiện đồng bộ bù (`sync`), làm mới ngay các query đang hiển thị
 * cho 6 phân hệ mở rộng (Đặt phòng, Sự kiện, Điểm danh, Đồ thất lạc, Bảo trì, Mượn thiết bị)
 * cùng các màn quản trị liên quan mà không cần tải lại trang.
 */
import type { QueryClient } from "@tanstack/react-query";
import type { RealtimeEvent } from "./api";

let activeClient: QueryClient | null = null;

export function registerQueryClient(client: QueryClient): () => void {
  activeClient = client;
  return () => {
    if (activeClient === client) activeClient = null;
  };
}

const PREFIX_KEYS: Record<string, readonly string[]> = {
  "booking.": ["admin-bookings", "admin-booking-resources", "bookings-mine", "my-bookings", "booking-resources", "stats", "audit"],
  "event.": ["events", "event", "audit"],
  "attendance.": ["attendance-active-session", "active-attendance", "attendance-summary", "audit"],
  "lost_found.": ["lost-found", "audit"],
  "maintenance.": ["maintenance", "maintenance-overview", "admin-booking-resources", "booking-resources", "audit"],
  "campus.": ["campus-loans", "audit"],
  "alert.": ["alert-stats", "audit"],
  "sla.": ["sla-policies", "sla-settings", "audit"],
  "category.": ["categories", "categories-public", "audit"],
  "user.": ["users", "audit"],
  "equipment.": ["equipment", "equipment-public", "room", "audit"],
  "incident.": [
    "stats",
    "stats-operations",
    "ai-insights",
    "candidates",
    "audit",
    "domain-events",
    "room-status",
    "room",
    "equipment",
    "admin-booking-resources",
    "booking-resources",
  ],
};

export function queryKeysForEvents(events: RealtimeEvent[]): string[] {
  const keys = new Set<string>();
  for (const e of events) {
    for (const [prefix, list] of Object.entries(PREFIX_KEYS)) {
      if (e.type.startsWith(prefix)) {
        for (const k of list) keys.add(k);
        break;
      }
    }
  }
  return [...keys];
}

export function invalidateForEvents(events: RealtimeEvent[]): void {
  if (!activeClient || !events.length) return;
  for (const key of queryKeysForEvents(events)) {
    void activeClient.invalidateQueries({ queryKey: [key] });
  }
}
