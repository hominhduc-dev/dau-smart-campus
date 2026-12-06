/**
 * Chạy thí nghiệm RQ3: 2 mô hình tay nghề × 2 đội × 3 mức tải × 30 seed × 4 chiến lược.
 * Ghi results/runs.csv (mỗi dòng một lần chạy) và results/summary.md (bảng tổng hợp + so sánh cặp).
 * Chạy: pnpm bench:rq3
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { FIRST_SEED, HORIZON_MIN, LOADS, type LoadName, RUNS, SKILL_MODELS, type SkillModel, arrivalRate, nominalServiceMin } from "./params.js";
import { type RunMetrics, STRATEGIES, STRATEGY_LABEL, type StrategyName, generateIncidents, simulate } from "./sim.js";
import { ROSTERS, type RosterName } from "./staff.js";
import { ci95 } from "./stats.js";

interface Row {
  model: SkillModel;
  roster: RosterName;
  load: LoadName;
  seed: number;
  strategy: StrategyName;
  m: RunMetrics;
}

const METRIC_KEYS = [
  "incidents",
  "meanCompletion",
  "p90Completion",
  "meanWait",
  "slaPct",
  "emergencySlaPct",
  "specialistPct",
  "loadCv",
  "maxOpen",
  "preemptions",
] as const satisfies readonly (keyof RunMetrics)[];

const rows: Row[] = [];
const models = Object.keys(SKILL_MODELS) as SkillModel[];
const rosters = Object.keys(ROSTERS) as RosterName[];
const loads = Object.keys(LOADS) as LoadName[];
const seeds = Array.from({ length: RUNS }, (_, k) => FIRST_SEED + k);

for (const model of models)
  for (const roster of rosters)
    for (const load of loads)
      for (const seed of seeds) {
        const team = ROSTERS[roster];
        const incidents = generateIncidents(seed, arrivalRate(LOADS[load], team.length), HORIZON_MIN);
        for (const strategy of STRATEGIES) rows.push({ model, roster, load, seed, strategy, m: simulate(incidents, team, strategy, seed, model).metrics });
      }

// ---------- CSV ----------
const csv = [
  ["model", "roster", "load", "rho", "seed", "strategy", ...METRIC_KEYS].join(","),
  ...rows.map((r) =>
    [r.model, r.roster, r.load, LOADS[r.load], r.seed, r.strategy, ...METRIC_KEYS.map((k) => (Number.isNaN(r.m[k]) ? "" : +r.m[k].toFixed(4)))].join(","),
  ),
].join("\n");

// ---------- Markdown ----------
const vi = (x: number, d = 1) => (Number.isNaN(x) ? "–" : x.toFixed(d).replace(".", ","));
const ci = (xs: number[], d = 1) => {
  const c = ci95(xs);
  return Number.isNaN(c.half) ? vi(c.mean, d) : `${vi(c.mean, d)} ± ${vi(c.half, d)}`;
};
const pick = (model: SkillModel, roster: RosterName, load: LoadName, strategy: StrategyName) =>
  rows.filter((r) => r.model === model && r.roster === roster && r.load === load && r.strategy === strategy);
/** Hiệu theo cặp (cùng seed) giữa hai chiến lược */
const paired = (a: Row[], b: Row[], f: (m: RunMetrics) => number) => a.map((r, k) => f(r.m) - f(b[k].m));
/** CI loại trừ 0 → có ý nghĩa thống kê ở mức 5 % */
const sig = (xs: number[]) => {
  const c = ci95(xs);
  return Math.abs(c.mean) > c.half;
};

const md: string[] = [];
md.push("# RQ3 – kết quả mô phỏng điều phối");
md.push("");
md.push("> File sinh tự động bởi `pnpm bench:rq3` (bench/rq3/run.ts) – không sửa tay. Giả định và cách đọc: bench/rq3/README.md.");
md.push("");
md.push(
  `Mỗi ô: trung bình ± nửa khoảng tin cậy 95 % qua ${RUNS} lần chạy (seed ${FIRST_SEED}–${FIRST_SEED + RUNS - 1}), mỗi lần ${HORIZON_MIN / 60} giờ làm việc. ` +
    `Thời gian phục vụ danh nghĩa ${vi(nominalServiceMin())} phút. Bốn chiến lược chạy trên **cùng** luồng sự cố và cùng nhiễu thời gian sửa (common random numbers).`,
);
md.push("");

// Bảng tóm tắt: chấm điểm giảm bao nhiêu % thời gian hoàn thành TB so với từng chiến lược khác
md.push("## Tóm tắt – chấm điểm giảm thời gian hoàn thành trung bình bao nhiêu %");
md.push("");
md.push("Giảm tương đối theo cặp: (khác − chấm điểm) / khác, tính trên từng seed rồi lấy trung bình ± CI 95 %. Số dương = chấm điểm tốt hơn; `*` = CI không chứa 0.");
md.push("");
for (const model of models) {
  md.push(`### Mô hình tay nghề "${model}"${model === "chính" ? "" : " (kiểm tra độ nhạy)"}`);
  md.push("");
  md.push(`| Đội | Tải ρ | ${STRATEGIES.filter((s) => s !== "scored").map((s) => `so với ${STRATEGY_LABEL[s]}`).join(" | ")} |`);
  md.push(`|---|---|${STRATEGIES.filter((s) => s !== "scored").map(() => "---:").join("|")}|`);
  for (const roster of rosters)
    for (const load of loads) {
      const base = pick(model, roster, load, "scored");
      const cells = STRATEGIES.filter((s) => s !== "scored").map((s) => {
        const other = pick(model, roster, load, s);
        const rel = other.map((r, k) => (100 * (r.m.meanCompletion - base[k].m.meanCompletion)) / r.m.meanCompletion);
        return `${ci(rel)} %${sig(rel) ? " *" : ""}`;
      });
      md.push(`| ${roster} (${ROSTERS[roster].length} KTV) | ${load} (${vi(LOADS[load], 2)}) | ${cells.join(" | ")} |`);
    }
  md.push("");
}

// Chi tiết
const COLS: [string, (m: RunMetrics) => number, number][] = [
  ["Hoàn thành TB (phút)", (m) => m.meanCompletion, 0],
  ["Hoàn thành p90", (m) => m.p90Completion, 0],
  ["Chờ TB", (m) => m.meanWait, 0],
  ["Đạt SLA %", (m) => m.slaPct, 1],
  ["Khẩn đạt SLA %", (m) => m.emergencySlaPct, 1],
  ["Đúng chuyên môn %", (m) => m.specialistPct, 0],
  ["CV tải", (m) => m.loadCv, 2],
  ["Hàng đợi max", (m) => m.maxOpen, 1],
];
const DIFFS: [string, (m: RunMetrics) => number, number][] = [
  ["Δ hoàn thành TB", (m) => m.meanCompletion, 0],
  ["Δ p90", (m) => m.p90Completion, 0],
  ["Δ đạt SLA (điểm %)", (m) => m.slaPct, 1],
  ["Δ khẩn đạt SLA (điểm %)", (m) => m.emergencySlaPct, 1],
];

md.push("## Chi tiết");
md.push("");
md.push("Bảng Δ = chấm điểm − chiến lược kia, theo cặp cùng seed. Thời gian: âm = chấm điểm nhanh hơn. SLA: dương = chấm điểm tốt hơn. `*` = CI không chứa 0. “Thắng” = số seed chấm điểm có thời gian hoàn thành TB thấp hơn.");
md.push("");
for (const model of models)
  for (const roster of rosters)
    for (const load of loads) {
      const n = pick(model, roster, load, "scored").map((r) => r.m.incidents);
      md.push(`### ${model} · đội ${roster} (${ROSTERS[roster].length} KTV) · tải ${load} (ρ = ${vi(LOADS[load], 2)}) · ${ci(n, 0)} sự cố/lần`);
      md.push("");
      md.push(`| Chiến lược | ${COLS.map((c) => c[0]).join(" | ")} |`);
      md.push(`|---|${COLS.map(() => "---:").join("|")}|`);
      for (const s of STRATEGIES) {
        const rs = pick(model, roster, load, s);
        md.push(`| ${STRATEGY_LABEL[s]} | ${COLS.map(([, f, d]) => ci(rs.map((r) => f(r.m)), d)).join(" | ")} |`);
      }
      md.push("");
      const base = pick(model, roster, load, "scored");
      md.push(`| Chấm điểm so với | ${DIFFS.map((c) => c[0]).join(" | ")} | Thắng |`);
      md.push(`|---|${DIFFS.map(() => "---:").join("|")}|---:|`);
      for (const s of STRATEGIES.filter((x) => x !== "scored")) {
        const other = pick(model, roster, load, s);
        const cells = DIFFS.map(([, f, d]) => {
          const xs = paired(base, other, f);
          return `${ci(xs, d)}${sig(xs) ? " *" : ""}`;
        });
        const wins = base.filter((r, k) => r.m.meanCompletion < other[k].m.meanCompletion).length;
        md.push(`| ${STRATEGY_LABEL[s]} | ${cells.join(" | ")} | ${wins}/${RUNS} |`);
      }
      md.push("");
    }

const out = join(__dirname, "results");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "runs.csv"), csv + "\n");
writeFileSync(join(out, "summary.md"), md.join("\n"));
console.log(`RQ3: ${rows.length} lần chạy → ${join(out, "runs.csv")}, ${join(out, "summary.md")}`);
