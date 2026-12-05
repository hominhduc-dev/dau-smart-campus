/**
 * Hai đội KTV cho mô phỏng.
 * - seed: đúng 5 KTV đang trong ca của dữ liệu demo (apps/api/src/db/seed.ts) – không ai có kỹ năng SAFETY,
 *   FACILITY chỉ có KTV xưởng (ngoài ca).
 * - mở rộng: 10 KTV, đủ 7 danh mục – dữ liệu dựng cho thí nghiệm, không nạp vào DB.
 */
import type { Candidate } from "../../apps/api/src/domain/dispatch.js";

export type Tech = Omit<Candidate, "openTasks">;

const t = (userId: string, name: string, team: string, skills: Tech["skills"], floor: number, speed: number): Tech => ({
  userId,
  name,
  team,
  skills,
  floor,
  speed,
  capacity: 4,
});

export const SEED_ROSTER: Tech[] = [
  t("u-ktv1", "Trần Văn B", "KTV âm thanh – hình ảnh", { AV: 1, IT: 0.5, ELECTRIC: 0.3 }, 3, 0.75),
  t("u-ktv2", "Hoàng Văn F", "Tổ điện nước", { WATER: 1, ELECTRIC: 0.6 }, 2, 0.8),
  t("s-d", "Lê Văn D", "Tổ điện", { ELECTRIC: 1, WATER: 0.3 }, 3, 0.9),
  t("s-c", "Ngô Văn C", "Tổ điện lạnh", { HVAC: 1, ELECTRIC: 0.5 }, 5, 0.7),
  t("s-g", "Võ Văn G", "Tổ CNTT", { IT: 1, AV: 0.4 }, 2, 0.85),
];

export const EXTENDED_ROSTER: Tech[] = [
  ...SEED_ROSTER,
  t("s-e", "Phạm Văn E", "KTV xưởng", { FACILITY: 0.9, ELECTRIC: 0.2 }, 1, 0.6),
  t("x-pccc", "KTV PCCC", "Đội PCCC", { SAFETY: 1, ELECTRIC: 0.4 }, 1, 0.8),
  t("x-hc", "KTV hậu cần", "Tổ hậu cần", { FACILITY: 1, WATER: 0.3 }, 4, 0.7),
  t("x-av2", "KTV AV 2", "KTV âm thanh – hình ảnh", { AV: 0.9, IT: 0.6 }, 6, 0.7),
  t("x-hvac2", "KTV điện lạnh 2", "Tổ điện lạnh", { HVAC: 0.9, ELECTRIC: 0.4 }, 7, 0.75),
];

export const ROSTERS = { seed: SEED_ROSTER, "mở rộng": EXTENDED_ROSTER } as const;
export type RosterName = keyof typeof ROSTERS;
