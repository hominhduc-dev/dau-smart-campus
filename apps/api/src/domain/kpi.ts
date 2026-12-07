/**
 * Chỉ số hiệu quả vận hành (FR-ADM-07) – hàm thuần, tính từ lịch sử trạng thái của sự cố.
 *
 * - Thời gian theo giai đoạn: cộng thời gian sự cố nằm ở từng trạng thái (đi lại nhiều vòng vẫn cộng đúng).
 *   OVERDUE chỉ là lớp phủ do SLA engine đặt, nên thời gian ở OVERDUE tính cho trạng thái ngay trước đó.
 * - Đạt SLA: sự cố chưa từng bị SLA engine chuyển sang OVERDUE. Cách này tự tính đúng thời gian tạm hoãn
 *   (ON_HOLD dừng đồng hồ) và chế độ chỉ tính giờ làm việc, vì engine đã xét những điều đó khi đặt OVERDUE.
 * - Sửa đạt ngay lần đầu: không có lần người báo trả lại (AWAITING_CONFIRMATION → IN_PROGRESS).
 * - Độ lệch tải: hệ số biến thiên (độ lệch chuẩn / trung bình) số sự cố mỗi KTV – cùng thước đo với RQ3.
 */
import type { IncidentStatus, Priority } from "../db/schema.js";

export type KpiEvent = { to: IncidentStatus; at: Date };
export interface KpiIncident {
  id: string;
  priority: Priority;
  equipmentCode: string | null;
  assigneeId: string | null;
  createdAt: Date;
  resolvedAt: Date | null;
  /** Lịch sử trạng thái, sự kiện đầu tiên là NEW lúc tạo */
  events: KpiEvent[];
}

/** Giai đoạn xử lý, theo trạng thái sự cố đang nằm */
export const STAGES = ["DISPATCH", "ACCEPT", "TRAVEL", "REPAIR", "HOLD", "CONFIRM"] as const;
export type Stage = (typeof STAGES)[number];
const STAGE_OF: Partial<Record<IncidentStatus, Stage>> = {
  NEW: "DISPATCH",
  ASSIGNED: "ACCEPT",
  ACCEPTED: "TRAVEL",
  IN_PROGRESS: "REPAIR",
  ON_HOLD: "HOLD",
  AWAITING_CONFIRMATION: "CONFIRM",
};
/** Giai đoạn thuộc về người báo, không tính khi tìm chỗ nghẽn của khâu vận hành */
const NOT_OPERATIONAL: Stage[] = ["CONFIRM"];
const PRIORITIES: Priority[] = ["EMERGENCY", "HIGH", "MEDIUM", "LOW"];
const MIN = 60_000;
/** Thiết bị hỏng lại trong ngần này ngày sau khi sửa xong thì tính là tái phát */
export const REPEAT_WINDOW_DAYS = 30;

const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);
const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);

/** Phân vị nội suy tuyến tính (cùng cách tính với Excel PERCENTILE.INC); mảng rỗng → null */
export function percentile(xs: number[], p: number): number | null {
  if (!xs.length) return null;
  const s = sorted(xs);
  const idx = (s.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return s[lo] + (s[hi] - s[lo]) * (idx - lo);
}

/** Hệ số biến thiên tổng thể; dưới 2 phần tử hoặc trung bình 0 → null */
export function coefficientOfVariation(xs: number[]): number | null {
  const m = mean(xs);
  if (xs.length < 2 || !m) return null;
  const variance = xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length;
  return Math.sqrt(variance) / m;
}

const chrono = (i: KpiIncident) => [...i.events].sort((a, b) => a.at.getTime() - b.at.getTime());

/** Số phút sự cố nằm ở từng giai đoạn, tính tới lúc hoàn thành (chưa xong thì tính tới `until`) */
export function timeInStages(i: KpiIncident, until: Date): Record<Stage, number> {
  const out = Object.fromEntries(STAGES.map((s) => [s, 0])) as Record<Stage, number>;
  const ev = chrono(i);
  const end = (i.resolvedAt ?? until).getTime();
  let stage: Stage | undefined;
  for (let k = 0; k < ev.length; k++) {
    if (ev[k].to === "RESOLVED") break;
    // OVERDUE: giữ nguyên giai đoạn đang chạy
    stage = STAGE_OF[ev[k].to] ?? stage;
    const next = k + 1 < ev.length ? ev[k + 1].at.getTime() : end;
    if (stage) out[stage] += Math.max(0, Math.min(next, end) - ev[k].at.getTime()) / MIN;
  }
  return out;
}

/** Lần đầu được phân công, tính bằng phút từ lúc tạo; chưa phân công → null */
export function minutesToAssign(i: KpiIncident): number | null {
  const first = chrono(i).find((e) => e.to === "ASSIGNED");
  return first ? (first.at.getTime() - i.createdAt.getTime()) / MIN : null;
}

export const breachedSla = (i: KpiIncident) => i.events.some((e) => e.to === "OVERDUE");

/** Người báo trả lại kết quả ít nhất một lần */
export function reopened(i: KpiIncident): boolean {
  const ev = chrono(i);
  return ev.some((e, k) => k > 0 && e.to === "IN_PROGRESS" && ev[k - 1].to === "AWAITING_CONFIRMATION");
}

/** KTV trả việc về điều phối ít nhất một lần (→ NEW sau lúc tạo) */
export const returnedToDispatch = (i: KpiIncident) => chrono(i).some((e, k) => k > 0 && e.to === "NEW");

export type Ratio = { n: number; total: number; rate: number | null };
const ratio = (n: number, total: number): Ratio => ({ n, total, rate: total ? n / total : null });
type Spread = { median: number | null; p90: number | null; mean: number | null };
const spread = (xs: number[]): Spread => ({ median: percentile(xs, 0.5), p90: percentile(xs, 0.9), mean: mean(xs) });

export interface OperationsKpi {
  /** Số sự cố tạo trong kỳ / đã hoàn thành */
  created: number;
  resolved: number;
  /** Thời gian từ lúc báo tới lúc hoàn thành (giờ) – chỉ sự cố đã hoàn thành */
  resolveHours: Spread;
  /** Thời gian từ lúc báo tới lần phân công đầu (phút) – mọi sự cố đã được phân công */
  assignMinutes: Spread;
  /** Phút ở từng giai đoạn của sự cố đã hoàn thành; share = tỷ lệ trên tổng thời gian trung bình */
  stages: (Spread & { stage: Stage; share: number | null })[];
  /** Giai đoạn vận hành chiếm nhiều thời gian nhất (không tính chờ người báo xác nhận) */
  bottleneck: Stage | null;
  sla: Ratio & { byPriority: Record<Priority, Ratio> };
  firstTimeFix: Ratio;
  returned: Ratio;
  load: { technicians: { id: string; incidents: number }[]; cv: number | null };
  equipment: { code: string; failures: number; mtbfDays: number | null; lastAt: Date }[];
  repeat: Ratio;
}

/**
 * Tính toàn bộ chỉ số cho các sự cố tạo trong kỳ.
 * `later` là sự cố tạo sau kỳ (để phát hiện thiết bị hỏng lại sau khi sửa); bỏ trống nếu không cần.
 */
export function operationsKpi(incidents: KpiIncident[], now: Date, later: KpiIncident[] = []): OperationsKpi {
  const done = incidents.filter((i) => i.resolvedAt);
  const perStage = done.map((i) => timeInStages(i, now));
  const stageMeans = STAGES.map((s) => mean(perStage.map((t) => t[s])) ?? 0);
  const totalMean = stageMeans.reduce((a, b) => a + b, 0);
  const stages = STAGES.map((stage, k) => ({ stage, ...spread(perStage.map((t) => t[stage])), share: totalMean ? stageMeans[k] / totalMean : null }));
  const operational = stages.filter((s) => !NOT_OPERATIONAL.includes(s.stage) && (s.mean ?? 0) > 0);
  const bottleneck = operational.length ? operational.reduce((a, b) => ((b.mean ?? 0) > (a.mean ?? 0) ? b : a)).stage : null;

  const met = (xs: KpiIncident[]) => ratio(xs.filter((i) => !breachedSla(i)).length, xs.length);
  const byPriority = Object.fromEntries(PRIORITIES.map((p) => [p, met(done.filter((i) => i.priority === p))])) as Record<Priority, Ratio>;

  const perTech = new Map<string, number>();
  for (const i of incidents) if (i.assigneeId) perTech.set(i.assigneeId, (perTech.get(i.assigneeId) ?? 0) + 1);
  const technicians = [...perTech].map(([id, n]) => ({ id, incidents: n })).sort((a, b) => b.incidents - a.incidents || a.id.localeCompare(b.id));

  const byEquipment = new Map<string, KpiIncident[]>();
  for (const i of incidents) if (i.equipmentCode) byEquipment.set(i.equipmentCode, [...(byEquipment.get(i.equipmentCode) ?? []), i]);
  const equipment = [...byEquipment]
    .map(([code, xs]) => {
      const t = sorted(xs.map((i) => i.createdAt.getTime()));
      const gaps = t.slice(1).map((x, k) => (x - t[k]) / 86_400_000);
      return { code, failures: xs.length, mtbfDays: mean(gaps), lastAt: new Date(t[t.length - 1]) };
    })
    .filter((e) => e.failures >= 2)
    .sort((a, b) => b.failures - a.failures || a.code.localeCompare(b.code))
    .slice(0, 5);

  const all = [...incidents, ...later];
  const fixedOnEquipment = done.filter((i) => i.equipmentCode);
  const repeats = fixedOnEquipment.filter((i) => {
    const from = i.resolvedAt!.getTime();
    const to = from + REPEAT_WINDOW_DAYS * 86_400_000;
    return all.some((j) => j.id !== i.id && j.equipmentCode === i.equipmentCode && j.createdAt.getTime() > from && j.createdAt.getTime() <= to);
  });

  return {
    created: incidents.length,
    resolved: done.length,
    resolveHours: spread(done.map((i) => (i.resolvedAt!.getTime() - i.createdAt.getTime()) / 3_600_000)),
    assignMinutes: spread(incidents.map(minutesToAssign).filter((m): m is number => m !== null)),
    stages,
    bottleneck,
    sla: { ...met(done), byPriority },
    firstTimeFix: ratio(done.filter((i) => !reopened(i)).length, done.length),
    returned: ratio(incidents.filter(returnedToDispatch).length, incidents.length),
    load: { technicians, cv: coefficientOfVariation(technicians.map((t) => t.incidents)) },
    equipment,
    repeat: ratio(repeats.length, fixedOnEquipment.length),
  };
}
