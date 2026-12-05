import { describe, expect, it } from "vitest";
import { HORIZON_MIN, SLA_MIN, arrivalRate, nominalServiceMin } from "./params.js";
import { hashSeed, mulberry32 } from "./rng.js";
import { type Incident, STRATEGIES, generateIncidents, makeStrategy, simulate, workMin } from "./sim.js";
import { EXTENDED_ROSTER, SEED_ROSTER } from "./staff.js";
import { ci95, percentile, t975 } from "./stats.js";

const inc = (id: number, at: number, category: Incident["category"], priority: Incident["priority"], floor = 3): Incident => ({
  id,
  at,
  category,
  priority,
  floor,
});

describe("rng & stats", () => {
  it("mulberry32 / hashSeed tất định", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(hashSeed(1, 2, 3)).toBe(hashSeed(1, 2, 3));
    expect(hashSeed(1, 2, 3)).not.toBe(hashSeed(1, 3, 2));
  });

  it("percentile, t975, ci95", () => {
    expect(percentile([1, 2, 3, 4, 5], 0.5)).toBe(3);
    expect(percentile([0, 10], 0.9)).toBeCloseTo(9);
    expect(t975(29)).toBeCloseTo(2.045, 2);
    const c = ci95([1, 2, 3, NaN]);
    expect(c.n).toBe(3);
    expect(c.mean).toBe(2);
    expect(c.half).toBeCloseTo((t975(2) * 1) / Math.sqrt(3));
  });
});

describe("luồng sự cố", () => {
  it("cùng seed → cùng luồng; SAFETY luôn khẩn; số sự cố ≈ λ·T", () => {
    const rate = arrivalRate(0.7, 10);
    const a = generateIncidents(7, rate, HORIZON_MIN);
    expect(generateIncidents(7, rate, HORIZON_MIN)).toEqual(a);
    expect(a.filter((i) => i.category === "SAFETY").every((i) => i.priority === "EMERGENCY")).toBe(true);
    expect(a.every((i, k) => k === 0 || i.at >= a[k - 1].at)).toBe(true);
    const expected = rate * HORIZON_MIN;
    expect(Math.abs(a.length - expected) / expected).toBeLessThan(0.15);
  });

  it("thời gian phục vụ danh nghĩa nằm trong khoảng hợp lý", () => {
    expect(nominalServiceMin()).toBeGreaterThan(40);
    expect(nominalServiceMin()).toBeLessThan(65);
  });
});

describe("thời gian sửa", () => {
  const ktv1 = { index: 0, tech: SEED_ROSTER[0] }; // AV 1
  const ktv2 = { index: 1, tech: SEED_ROSTER[1] }; // không có AV

  it("tất định theo (seed, sự cố, KTV) – mọi chiến lược gặp cùng độ khó", () => {
    const i = inc(5, 0, "AV", "MEDIUM");
    expect(workMin(1, i, ktv1)).toBe(workMin(1, i, ktv1));
    expect(workMin(2, i, ktv1)).not.toBe(workMin(1, i, ktv1));
  });

  it("đúng chuyên môn nhanh hơn trung bình; khẩn chỉ bằng 40 %", () => {
    const n = 400;
    let spec = 0;
    let other = 0;
    for (let k = 0; k < n; k++) {
      spec += workMin(9, inc(k, 0, "AV", "MEDIUM"), ktv1);
      other += workMin(9, inc(k, 0, "AV", "MEDIUM"), ktv2);
    }
    expect(spec / n).toBeGreaterThan(30);
    expect(spec / n).toBeLessThan(42);
    expect(other / spec).toBeGreaterThan(2.5);
    const low = workMin(3, inc(1, 0, "AV", "LOW"), ktv1);
    const em = workMin(3, inc(1, 0, "AV", "EMERGENCY"), ktv1);
    expect(em / low).toBeCloseTo(0.4);
  });

  it("mô hình độ nhạy làm chênh lệch tay nghề nhỏ hơn", () => {
    // Cùng (seed, sự cố, KTV) → cùng nhiễu, chỉ hệ số tay nghề khác nhau
    const i = inc(1, 0, "AV", "MEDIUM");
    expect(workMin(1, i, ktv1, "độ nhạy")).toBeCloseTo(workMin(1, i, ktv1)); // skill 1 → ×1 ở cả hai
    expect(workMin(1, i, ktv2) / workMin(1, i, ktv2, "độ nhạy")).toBeCloseTo(3.08 / 1.56, 1); // skill 0,1
  });
});

describe("chiến lược", () => {
  const idle = SEED_ROSTER.map((tech, index) => ({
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

  it("scored dùng scoreCandidates của API: đội rảnh → giao đúng chuyên môn", () => {
    const choose = makeStrategy("scored");
    expect(SEED_ROSTER[choose(inc(0, 0, "AV", "MEDIUM"), idle)].userId).toBe("u-ktv1");
    expect(SEED_ROSTER[choose(inc(1, 0, "HVAC", "MEDIUM"), idle)].userId).toBe("s-c");
  });

  it("round-robin xoay vòng cả đội; team-rr chỉ xoay trong tổ", () => {
    const rr = makeStrategy("rr");
    expect([0, 1, 2, 3, 4, 5].map((k) => rr(inc(k, 0, "AV", "LOW"), idle))).toEqual([0, 1, 2, 3, 4, 0]);
    const team = makeStrategy("team-rr");
    expect(team(inc(0, 0, "IT", "LOW"), idle)).toBe(4);
    expect(team(inc(1, 0, "IT", "LOW"), idle)).toBe(4);
    // SAFETY không có tổ trong đội seed → xoay vòng cả đội
    expect([0, 1].map((k) => team(inc(k, 0, "SAFETY", "EMERGENCY"), idle))).toEqual([0, 1]);
  });
});

describe("mô phỏng", () => {
  it("mọi sự cố được xử lý đúng một lần, số liệu hợp lệ, chạy lại cho cùng kết quả", () => {
    const incidents = generateIncidents(11, arrivalRate(0.85, 10), HORIZON_MIN);
    for (const s of STRATEGIES) {
      const { jobs, metrics } = simulate(incidents, EXTENDED_ROSTER, s, 11);
      expect(new Set(jobs.map((j) => j.id)).size).toBe(incidents.length);
      expect(jobs.every((j) => j.wait >= 0 && j.completion >= j.wait + 3)).toBe(true);
      expect(jobs.every((j) => j.slaMet === j.completion <= SLA_MIN[j.priority])).toBe(true);
      expect(metrics.slaPct).toBeGreaterThanOrEqual(0);
      expect(metrics.slaPct).toBeLessThanOrEqual(100);
      expect(simulate(incidents, EXTENDED_ROSTER, s, 11).metrics).toEqual(metrics);
    }
  });

  it("sự cố khẩn dừng việc thường đang làm; việc đó làm tiếp phần còn lại, không làm lại từ đầu", () => {
    const one = [SEED_ROSTER[0]];
    const low = inc(0, 0, "AV", "LOW", 3);
    const em = inc(1, 10, "AV", "EMERGENCY", 3);
    const s = { index: 0, tech: one[0] };
    const lowWork = workMin(1, low, s);
    const emWork = workMin(1, em, s);
    const { jobs, metrics } = simulate([low, em], one, "rr", 1);
    const [first, second] = jobs;
    expect(first.id).toBe(1);
    expect(first.wait).toBe(0);
    expect(first.completion).toBeCloseTo(3 + emWork);
    expect(metrics.preemptions).toBe(1);
    // LOW: 3' đi + 7' sửa trước khi bị dừng; sau đó 3' quay lại + phần còn lại
    expect(second.id).toBe(0);
    expect(second.wait).toBe(0);
    expect(second.completion).toBeCloseTo(10 + 3 + emWork + 3 + (lowWork - 7));
  });

  it("không dừng sự cố khẩn này để làm sự cố khẩn khác", () => {
    const one = [SEED_ROSTER[0]];
    const { metrics, jobs } = simulate([inc(0, 0, "AV", "EMERGENCY"), inc(1, 5, "AV", "EMERGENCY")], one, "rr", 1);
    expect(metrics.preemptions).toBe(0);
    expect(jobs.map((j) => j.id)).toEqual([0, 1]);
  });
});
