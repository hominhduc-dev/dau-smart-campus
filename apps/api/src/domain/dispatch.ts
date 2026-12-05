/**
 * Điều phối chấm điểm có trọng số (RQ3) – cùng công thức với apps/web/src/lib/dispatch.ts:
 *   Điểm = 0,35·Chuyên môn + 0,25·(1 − Tải) + 0,20·Khoảng cách + 0,20·Tốc độ
 * Tải = số việc đang mở / sức chứa; Khoảng cách theo số tầng (tối đa 7).
 */
import type { CategoryCode } from "../db/schema.js";

export const WEIGHTS = { skill: 0.35, load: 0.25, distance: 0.2, speed: 0.2 } as const;

export interface Candidate {
  userId: string;
  name: string;
  team: string;
  skills: Partial<Record<CategoryCode, number>>;
  openTasks: number;
  capacity: number;
  floor: number;
  speed: number;
}

export interface Score {
  userId: string;
  name: string;
  team: string;
  skill: number;
  load: number;
  distance: number;
  speed: number;
  score: number;
}

export function scoreCandidates(category: CategoryCode, floor: number, staff: Candidate[]): Score[] {
  return staff
    .map((s) => {
      const skill = s.skills[category] ?? 0.1;
      const load = Math.min(s.openTasks / Math.max(s.capacity, 1), 1);
      const distance = 1 - Math.min(Math.abs(s.floor - floor), 7) / 7;
      const score = WEIGHTS.skill * skill + WEIGHTS.load * (1 - load) + WEIGHTS.distance * distance + WEIGHTS.speed * s.speed;
      return { userId: s.userId, name: s.name, team: s.team, skill, load, distance, speed: s.speed, score: Math.round(score * 1000) / 1000 };
    })
    .sort((a, b) => b.score - a.score);
}
