/**
 * Tham số mô phỏng RQ3 – CHỐT TRƯỚC KHI CHẠY (D21). Không chỉnh sau khi đã xem kết quả.
 * Đơn vị thời gian: phút làm việc (bỏ qua giờ nghỉ đêm; đồng hồ SLA cũng tính theo phút làm việc).
 * Mọi con số là giả định có lý do, chưa có số liệu thật của Phòng Quản trị – xem README.md.
 */
import type { CategoryCode } from "../../apps/api/src/db/schema.js";
import { ROOMS } from "../../apps/api/src/db/rooms.data.js";

export type Priority = "EMERGENCY" | "HIGH" | "MEDIUM" | "LOW";

/** 5 ngày × 14 giờ làm việc (07:00–21:00) */
export const HORIZON_MIN = 5 * 14 * 60;

/** Số lần chạy cho mỗi cấu hình – seed 101..130 (seed 1 chỉ dùng chạy thử kiểm tra mô hình) */
export const RUNS = 30;
export const FIRST_SEED = 101;

/** Mức tải = hệ số sử dụng danh nghĩa ρ của đội (xem arrivalRate) */
export const LOADS = { "thấp": 0.5, "vừa": 0.7, "cao": 0.85 } as const;
export type LoadName = keyof typeof LOADS;

/** Tỷ lệ danh mục sự cố (AV, điện, điện lạnh, CNTT nhiều nhất ở trường học) */
export const CATEGORY_MIX: [CategoryCode, number][] = [
  ["AV", 0.25],
  ["ELECTRIC", 0.18],
  ["HVAC", 0.15],
  ["IT", 0.15],
  ["WATER", 0.12],
  ["FACILITY", 0.12],
  ["SAFETY", 0.03],
];

/** Tỷ lệ mức ưu tiên; danh mục SAFETY luôn là EMERGENCY */
export const PRIORITY_MIX: [Priority, number][] = [
  ["EMERGENCY", 0.05],
  ["HIGH", 0.25],
  ["MEDIUM", 0.45],
  ["LOW", 0.25],
];

/** Thời hạn SLA mặc định của hệ thống (phút) – AGENTS.md §7 */
export const SLA_MIN: Record<Priority, number> = { EMERGENCY: 30, HIGH: 240, MEDIUM: 1440, LOW: 4320 };

/** Thứ tự xử lý trong hàng đợi của một KTV: khẩn trước, cùng mức thì đến trước làm trước */
export const PRIORITY_RANK: Record<Priority, number> = { EMERGENCY: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

/** Thời gian sửa chuẩn (phút) khi đúng chuyên môn (skill 1) và tốc độ chuẩn (0,75) */
export const BASE_WORK_MIN: Record<CategoryCode, number> = {
  AV: 35,
  ELECTRIC: 50,
  HVAC: 60,
  IT: 40,
  WATER: 45,
  FACILITY: 30,
  SAFETY: 20,
};

/** Di chuyển: 3 phút cố định + 2 phút mỗi tầng chênh lệch (cầu thang/thang máy) */
export const travelMin = (from: number, to: number) => 3 + 2 * Math.abs(from - to);

/**
 * Ảnh hưởng của tay nghề lên thời gian sửa – hai mô hình:
 * - "chính": skill 1 → ×1; 0,5 → ×1,6; 0,1 (không có kỹ năng, như dispatch.ts) → ×3,08
 * - "độ nhạy" (tay nghề ảnh hưởng ít): skill 0,5 → ×1,25; 0,1 → ×1,56 – kiểm tra kết luận có phụ thuộc giả định này không
 */
export const SKILL_MODELS = {
  "chính": (skill: number) => 1 / (0.25 + 0.75 * skill),
  "độ nhạy": (skill: number) => 1 / (0.6 + 0.4 * skill),
} as const;
export type SkillModel = keyof typeof SKILL_MODELS;
export const skillFactor = SKILL_MODELS["chính"];

/**
 * Sự cố khẩn: KTV khống chế/cách ly trước (ngắt aptomat, khoá van, sơ tán) – thời gian chỉ bằng 40 % sửa chuẩn,
 * và được làm NGAY: KTV tạm dừng việc thường đang làm (làm tiếp phần còn lại sau).
 */
export const EMERGENCY_WORK_FACTOR = 0.4;

/** Tốc độ (0..1, cột staff.speed): 0,75 → ×1; 0,9 → ×0,88; 0,6 → ×1,12 */
export const speedFactor = (speed: number) => 1.6 - 0.8 * speed;

/** Nhiễu thời gian sửa: log-normal, trung bình 1, σ = 0,35 */
export const NOISE_SIGMA = 0.35;

/** Ngưỡng "đúng chuyên môn" (cũng là ngưỡng tổ phụ trách của chiến lược team-rr) */
export const SPECIALIST_SKILL = 0.8;

/** Tầng phát sinh sự cố: tỷ lệ theo số phòng mỗi tầng trong danh sách phòng cố định (D20) */
export const FLOOR_MIX: [number, number][] = (() => {
  const count = new Map<number, number>();
  for (const r of ROOMS) count.set(r.floor, (count.get(r.floor) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => a[0] - b[0]).map(([f, n]) => [f, n / ROOMS.length]);
})();

/**
 * Thời gian phục vụ danh nghĩa của một sự cố khi giao đúng chuyên môn:
 * Σ tỷ lệ danh mục × thời gian sửa chuẩn + di chuyển trung bình giữa hai tầng ngẫu nhiên.
 */
export function nominalServiceMin(): number {
  const work = CATEGORY_MIX.reduce((s, [c, w]) => s + w * BASE_WORK_MIN[c], 0);
  let travel = 0;
  for (const [a, pa] of FLOOR_MIX) for (const [b, pb] of FLOOR_MIX) travel += pa * pb * travelMin(a, b);
  return work + travel;
}

/** Số sự cố mỗi phút: λ = ρ × số KTV trong ca / thời gian phục vụ danh nghĩa */
export const arrivalRate = (rho: number, staffOnShift: number) => (rho * staffOnShift) / nominalServiceMin();
