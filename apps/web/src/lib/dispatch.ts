import type { CategoryCode } from "./types";

/**
 * Thuật toán điều phối: chấm điểm có trọng số (Weighted Scoring).
 *   Điểm = 0,35·Chuyên môn + 0,25·(1 − Tải việc) + 0,20·Khoảng cách + 0,20·Tốc độ xử lý
 * Mỗi thành phần đã chuẩn hoá về [0, 1]. Đây là phần nghiên cứu RQ3 – so sánh với phân công tuần tự.
 */
export const WEIGHTS = { skill: 0.35, load: 0.25, distance: 0.2, speed: 0.2 } as const;

export interface Staff {
  id: string;
  name: string;
  team: string;
  skills: Partial<Record<CategoryCode, number>>;
  load: number; // 0..1, số việc đang mở / sức chứa
  floor: number; // vị trí hiện tại (tầng)
  speed: number; // 0..1, từ thời gian xử lý TB lịch sử
  onShift: boolean;
}

export const STAFF: Staff[] = [
  { id: "u-ktv2", name: "Hoàng Văn F", team: "Tổ điện nước", skills: { WATER: 1, ELECTRIC: 0.6 }, load: 0.25, floor: 2, speed: 0.8, onShift: true },
  { id: "s-d", name: "Lê Văn D", team: "Tổ điện", skills: { ELECTRIC: 1, WATER: 0.3 }, load: 0.75, floor: 3, speed: 0.9, onShift: true },
  { id: "s-c", name: "Ngô Văn C", team: "Tổ điện lạnh", skills: { HVAC: 1, ELECTRIC: 0.5 }, load: 0.4, floor: 5, speed: 0.7, onShift: true },
  { id: "s-g", name: "Võ Văn G", team: "Tổ CNTT", skills: { IT: 1, AV: 0.4 }, load: 0.2, floor: 2, speed: 0.85, onShift: true },
  { id: "u-ktv1", name: "Trần Văn B", team: "KTV âm thanh – hình ảnh", skills: { AV: 1, IT: 0.5, ELECTRIC: 0.3 }, load: 0.5, floor: 3, speed: 0.75, onShift: true },
  { id: "s-e", name: "Phạm Văn E", team: "KTV xưởng", skills: { FACILITY: 0.9, ELECTRIC: 0.2 }, load: 0.5, floor: 1, speed: 0.6, onShift: false },
  { id: "s-lc1", name: "Nguyễn Thị Lan", team: "Tổ vệ sinh – hậu cần", skills: { FACILITY: 1 }, load: 0.15, floor: 1, speed: 0.85, onShift: true },
  { id: "s-lc2", name: "Trần Thị Mai", team: "Tổ vệ sinh – hậu cần", skills: { FACILITY: 1 }, load: 0.25, floor: 4, speed: 0.8, onShift: true },
  { id: "s-lc3", name: "Lê Thị Hoa", team: "Tổ vệ sinh – hậu cần", skills: { FACILITY: 0.95 }, load: 0.2, floor: 7, speed: 0.78, onShift: true },
];

export interface ScoreRow {
  staff: Staff;
  skill: number;
  load: number;
  distance: number;
  speed: number;
  score: number;
}

export function scoreCandidates(category: CategoryCode, floor: number, staff = STAFF): ScoreRow[] {
  return staff
    .filter((s) => s.onShift)
    .map((s) => {
      const skill = s.skills[category] ?? 0.1;
      const distance = 1 - Math.min(Math.abs(s.floor - floor), 7) / 7;
      const score = WEIGHTS.skill * skill + WEIGHTS.load * (1 - s.load) + WEIGHTS.distance * distance + WEIGHTS.speed * s.speed;
      return { staff: s, skill, load: s.load, distance, speed: s.speed, score };
    })
    .sort((a, b) => b.score - a.score);
}

export const vn = (n: number, d = 2) => n.toFixed(d).replace(".", ",");
