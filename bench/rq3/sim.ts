/**
 * Mô phỏng sự kiện rời rạc cho RQ3: cùng một luồng sự cố, so 4 cách phân công.
 * - Sự cố đến theo Poisson; quản lý phân công ngay khi sự cố đến (như màn Điều phối).
 * - Mỗi KTV làm từng việc một, hàng đợi riêng xếp theo mức ưu tiên rồi thời điểm đến.
 *   Sự cố khẩn được làm ngay: KTV tạm dừng việc thường đang làm, làm tiếp phần còn lại sau.
 * - Thời gian việc = di chuyển từ vị trí hiện tại + sửa (chuẩn × tay nghề × tốc độ × nhiễu; khẩn × 0,4).
 * - Nhiễu của cặp (sự cố, KTV) sinh từ seed của cặp đó → mọi chiến lược gặp cùng "độ khó",
 *   chênh lệch kết quả chỉ do cách phân công (common random numbers).
 */
import type { CategoryCode } from "../../apps/api/src/db/schema.js";
import { scoreCandidates } from "../../apps/api/src/domain/dispatch.js";
import {
  BASE_WORK_MIN,
  CATEGORY_MIX,
  EMERGENCY_WORK_FACTOR,
  FLOOR_MIX,
  NOISE_SIGMA,
  PRIORITY_MIX,
  PRIORITY_RANK,
  SKILL_MODELS,
  SLA_MIN,
  SPECIALIST_SKILL,
  type Priority,
  type SkillModel,
  speedFactor,
  travelMin,
} from "./params.js";
import { exponential, hashSeed, lognormalMean1, mulberry32, normal, pick } from "./rng.js";
import type { Tech } from "./staff.js";
import { mean, percentile, std } from "./stats.js";

export interface Incident {
  id: number;
  at: number;
  category: CategoryCode;
  priority: Priority;
  floor: number;
}

export const STRATEGIES = ["scored", "rr", "least", "team-rr"] as const;
export type StrategyName = (typeof STRATEGIES)[number];
export const STRATEGY_LABEL: Record<StrategyName, string> = {
  scored: "Chấm điểm (hệ thống)",
  rr: "Round-robin",
  least: "Người rảnh nhất",
  "team-rr": "Round-robin theo tổ",
};

/** Luồng sự cố Poisson trong [0, horizon) – chỉ phụ thuộc seed và cường độ */
export function generateIncidents(seed: number, ratePerMin: number, horizon: number): Incident[] {
  const rnd = mulberry32(hashSeed(seed, 0x51));
  const out: Incident[] = [];
  for (let at = exponential(rnd(), ratePerMin); at < horizon; at += exponential(rnd(), ratePerMin)) {
    const category = pick(rnd(), CATEGORY_MIX);
    const p = pick(rnd(), PRIORITY_MIX);
    out.push({ id: out.length, at, category, priority: category === "SAFETY" ? "EMERGENCY" : p, floor: pick(rnd(), FLOOR_MIX) });
  }
  return out;
}

interface Running {
  inc: Incident;
  start: number;
  travel: number;
  work: number;
}

interface TechState {
  index: number;
  tech: Tech;
  queue: Incident[];
  current: Running | null;
  busyUntil: number;
  /** Tầng đang đứng (tầng của việc vừa xong) */
  location: number;
  /** Tầng dự kiến khi làm xong hàng đợi – dùng cho điểm khoảng cách */
  projected: number;
  busyMin: number;
  assigned: number;
}

const openOf = (s: TechState) => s.queue.length + (s.current ? 1 : 0);
const skillOf = (t: Tech, c: CategoryCode) => t.skills[c] ?? 0.1;

/** Mỗi chiến lược trả về chỉ số KTV được giao; có trạng thái riêng (con trỏ vòng) nên tạo mới mỗi lần chạy */
export function makeStrategy(name: StrategyName): (inc: Incident, staff: TechState[]) => number {
  switch (name) {
    case "scored":
      // Đúng hàm của API; openTasks = việc đang mở, floor = vị trí dự kiến
      return (inc, staff) => {
        const ranked = scoreCandidates(
          inc.category,
          inc.floor,
          staff.map((s) => ({ ...s.tech, floor: s.projected, openTasks: openOf(s) })),
        );
        return staff.findIndex((s) => s.tech.userId === ranked[0].userId);
      };
    case "rr": {
      let next = 0;
      return (_inc, staff) => next++ % staff.length;
    }
    case "least":
      // Ít việc đang mở nhất; hoà thì ai được giao ít hơn từ đầu, rồi theo thứ tự danh sách
      return (_inc, staff) =>
        staff.reduce((best, s) =>
          openOf(s) < openOf(best) || (openOf(s) === openOf(best) && s.assigned < best.assigned) ? s : best,
        ).index;
    case "team-rr": {
      // Xoay vòng trong tổ phụ trách (skill ≥ 0,8); danh mục không có tổ → xoay vòng cả đội
      const next = new Map<CategoryCode, number>();
      return (inc, staff) => {
        const team = staff.filter((s) => skillOf(s.tech, inc.category) >= SPECIALIST_SKILL);
        const pool = team.length ? team : staff;
        const k = next.get(inc.category) ?? 0;
        next.set(inc.category, k + 1);
        return pool[k % pool.length].index;
      };
    }
  }
}

export interface JobResult {
  id: number;
  priority: Priority;
  tech: number;
  specialist: boolean;
  wait: number;
  completion: number;
  slaMet: boolean;
}

export interface RunMetrics {
  incidents: number;
  meanCompletion: number;
  p90Completion: number;
  meanWait: number;
  slaPct: number;
  /** NaN khi lượt chạy không có sự cố khẩn */
  emergencySlaPct: number;
  specialistPct: number;
  /** Hệ số biến thiên tổng phút làm việc giữa các KTV (0 = đều tuyệt đối) */
  loadCv: number;
  maxOpen: number;
  /** Số lần KTV dừng việc thường để xử lý khẩn */
  preemptions: number;
}

/** Phút sửa (chưa tính di chuyển) của sự cố `inc` khi KTV `s` làm – tất định theo (seed, sự cố, KTV) */
export function workMin(seed: number, inc: Incident, s: { index: number; tech: Tech }, model: SkillModel = "chính"): number {
  const r = mulberry32(hashSeed(seed, inc.id, s.index, 0xd1));
  const noise = lognormalMean1(normal(r(), r()), NOISE_SIGMA);
  const urgent = inc.priority === "EMERGENCY" ? EMERGENCY_WORK_FACTOR : 1;
  return BASE_WORK_MIN[inc.category] * SKILL_MODELS[model](skillOf(s.tech, inc.category)) * speedFactor(s.tech.speed) * noise * urgent;
}

export function simulate(
  incidents: Incident[],
  roster: Tech[],
  strategy: StrategyName,
  seed: number,
  model: SkillModel = "chính",
): { jobs: JobResult[]; metrics: RunMetrics } {
  const choose = makeStrategy(strategy);
  const staff: TechState[] = roster.map((tech, index) => ({
    index,
    tech,
    queue: [],
    current: null,
    busyUntil: Infinity,
    location: tech.floor,
    projected: tech.floor,
    busyMin: 0,
    assigned: 0,
  }));
  const jobs: JobResult[] = [];
  const startedAt = new Map<number, number>();
  /** Phần việc còn lại của việc bị tạm dừng vì sự cố khẩn */
  const remaining = new Map<number, number>();
  let maxOpen = 0;
  let preemptions = 0;

  const startNext = (s: TechState, now: number) => {
    if (s.queue.length === 0) {
      s.current = null;
      s.busyUntil = Infinity;
      s.projected = s.location;
      return;
    }
    s.queue.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.at - b.at);
    const inc = s.queue.shift()!;
    const work = remaining.get(inc.id) ?? workMin(seed, inc, s, model);
    const travel = travelMin(s.location, inc.floor);
    s.current = { inc, start: now, travel, work };
    s.busyUntil = now + travel + work;
    s.busyMin += travel + work;
    if (!startedAt.has(inc.id)) startedAt.set(inc.id, now);
  };

  /** Sự cố khẩn đến khi KTV đang làm việc thường: dừng việc đó, giữ phần còn lại, quay lại hàng đợi */
  const preempt = (s: TechState, now: number) => {
    const cur = s.current!;
    const elapsed = now - cur.start;
    s.busyMin -= s.busyUntil - now;
    if (elapsed >= cur.travel) s.location = cur.inc.floor;
    remaining.set(cur.inc.id, cur.work - Math.max(0, elapsed - cur.travel));
    s.queue.push(cur.inc);
    s.current = null;
    preemptions++;
  };

  let a = 0;
  for (;;) {
    const finishing = staff.reduce((m, s) => (s.busyUntil < m.busyUntil ? s : m), staff[0]);
    const nextArrival = a < incidents.length ? incidents[a].at : Infinity;
    if (finishing.busyUntil === Infinity && nextArrival === Infinity) break;

    // Cùng thời điểm: xử lý việc xong trước, để số việc đang mở lúc phân công là chính xác
    if (finishing.busyUntil <= nextArrival) {
      const now = finishing.busyUntil;
      const inc = finishing.current!.inc;
      const start = startedAt.get(inc.id)!;
      const completion = now - inc.at;
      jobs.push({
        id: inc.id,
        priority: inc.priority,
        tech: finishing.index,
        specialist: skillOf(finishing.tech, inc.category) >= SPECIALIST_SKILL,
        wait: start - inc.at,
        completion,
        slaMet: completion <= SLA_MIN[inc.priority],
      });
      finishing.location = inc.floor;
      startNext(finishing, now);
    } else {
      const inc = incidents[a++];
      const s = staff[choose(inc, staff)];
      s.queue.push(inc);
      s.assigned++;
      s.projected = inc.floor;
      maxOpen = Math.max(maxOpen, openOf(s));
      if (s.current && inc.priority === "EMERGENCY" && s.current.inc.priority !== "EMERGENCY") preempt(s, inc.at);
      if (!s.current) startNext(s, inc.at);
    }
  }

  const completions = jobs.map((j) => j.completion);
  const emergency = jobs.filter((j) => j.priority === "EMERGENCY");
  const busy = staff.map((s) => s.busyMin);
  return {
    jobs,
    metrics: {
      incidents: jobs.length,
      meanCompletion: mean(completions),
      p90Completion: percentile(completions, 0.9),
      meanWait: mean(jobs.map((j) => j.wait)),
      slaPct: (100 * jobs.filter((j) => j.slaMet).length) / jobs.length,
      emergencySlaPct: emergency.length ? (100 * emergency.filter((j) => j.slaMet).length) / emergency.length : NaN,
      specialistPct: (100 * jobs.filter((j) => j.specialist).length) / jobs.length,
      loadCv: std(busy) / mean(busy),
      maxOpen,
      preemptions,
    },
  };
}
