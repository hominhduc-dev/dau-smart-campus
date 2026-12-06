/**
 * Đối tượng nhận thông báo (FR-ALERT-06, D25) – hàm thuần, có unit test.
 * Chưa có thời khoá biểu / Wi-Fi nên "người trong khu vực" = người có hoạt động ở phòng thuộc khu vực
 * trong `PRESENCE_HOURS` giờ qua (báo sự cố, theo dõi, được giao việc) + KTV đang trong ca phụ trách tầng đó.
 */
export type ZoneCode = "MAIN" | "WORKSHOP" | "BLOCK_1" | "BLOCK_2" | "BLOCK_3";
export type AlertKindCode = "CAMPUS" | "FACULTY" | "CLASS" | "AREA" | "PERSONAL" | "EMERGENCY";

export const PRESENCE_HOURS = 12;

interface RoomLike {
  floor: number;
  block: string;
  side: string;
}

export const ZONES: Record<ZoneCode, { label: string; has: (r: RoomLike) => boolean }> = {
  MAIN: { label: "Toà nhà chính · toàn bộ 8 tầng", has: () => true },
  WORKSHOP: { label: "Xưởng điêu khắc 1 & 2 · Tầng 1", has: (r) => r.side === "khu xưởng phía sau" },
  BLOCK_1: { label: "Khối nhà số 1 · toàn bộ", has: (r) => r.block === "Khối nhà số 1" },
  BLOCK_2: { label: "Khối nhà số 2 · toàn bộ", has: (r) => r.block === "Khối nhà số 2" },
  BLOCK_3: { label: "Khối nhà số 3 · toàn bộ", has: (r) => r.block === "Khối nhà số 3" },
};

export interface AudienceUser {
  id: string;
  role: "STUDENT" | "LECTURER" | "TECHNICIAN" | "MANAGER";
  unit: string;
  /** Có hoạt động ở phòng thuộc khu vực đang xét (service tính sẵn) */
  present?: boolean;
}

export interface Target {
  zone?: ZoneCode;
  unit?: string;
  userId?: string;
}

/**
 * Danh sách người nhận; null = mọi người (phát broadcast).
 * - CAMPUS, hoặc khu vực MAIN → mọi người.
 * - AREA → người trong khu vực + quản lý.
 * - EMERGENCY theo khu vực → người trong khu vực + mọi KTV (phải ứng phó) + quản lý.
 * - FACULTY / CLASS → người có đơn vị chứa tên khoa / mã lớp + quản lý.
 * - PERSONAL → đúng một người + quản lý.
 */
export function selectAudience(kind: AlertKindCode, t: Target, users: AudienceUser[]): string[] | null {
  const zone = t.zone ?? "MAIN";
  if (kind === "CAMPUS" || ((kind === "AREA" || kind === "EMERGENCY") && zone === "MAIN")) return null;
  const pick = (f: (u: AudienceUser) => boolean) => users.filter((u) => u.role === "MANAGER" || f(u)).map((u) => u.id);
  switch (kind) {
    case "AREA":
      return pick((u) => !!u.present);
    case "EMERGENCY":
      return pick((u) => !!u.present || u.role === "TECHNICIAN");
    case "FACULTY":
    case "CLASS": {
      const q = (t.unit ?? "").trim().toLowerCase();
      return pick((u) => q.length > 0 && u.unit.toLowerCase().includes(q));
    }
    case "PERSONAL":
      return pick((u) => u.id === t.userId);
  }
}
