import { describe, expect, it } from "vitest";
import type { IncidentStatus } from "../src/db/schema.js";
import { generateHistory, HISTORY_COUNT } from "../src/db/seed-history.js";
import { coefficientOfVariation, operationsKpi, percentile, reopened, timeInStages, type KpiIncident } from "../src/domain/kpi.js";
import { ASSIGNABLE, TRANSITIONS } from "../src/domain/lifecycle.js";
import { SLA_RUNNING } from "../src/domain/sla.js";

const T0 = new Date("2026-11-02T08:00:00+07:00").getTime();
const at = (min: number) => new Date(T0 + min * 60_000);

/** Sự cố từ chuỗi [trạng thái, phút kể từ lúc tạo]; kết thúc bằng RESOLVED thì có resolvedAt */
function inc(id: string, steps: [IncidentStatus, number][], extra: Partial<KpiIncident> = {}): KpiIncident {
  const last = steps.at(-1)!;
  return {
    id,
    priority: "HIGH",
    equipmentCode: null,
    assigneeId: "ktv-a",
    createdAt: at(0),
    resolvedAt: last[0] === "RESOLVED" ? at(last[1]) : null,
    events: steps.map(([to, m]) => ({ to, at: at(m) })),
    ...extra,
  };
}

const happy = (id: string, extra: Partial<KpiIncident> = {}) =>
  inc(
    id,
    [
      ["NEW", 0],
      ["ASSIGNED", 10],
      ["ACCEPTED", 15],
      ["IN_PROGRESS", 30],
      ["AWAITING_CONFIRMATION", 90],
      ["RESOLVED", 120],
    ],
    extra,
  );

describe("Chỉ số vận hành (FR-ADM-07)", () => {
  it("phân vị nội suy tuyến tính như PERCENTILE.INC; mảng rỗng → null", () => {
    expect(percentile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(percentile([10, 20, 30, 40, 50], 0.9)).toBe(46);
    expect(percentile([7], 0.9)).toBe(7);
    expect(percentile([], 0.5)).toBeNull();
  });

  it("hệ số biến thiên: tải đều → 0; dưới 2 KTV → null", () => {
    expect(coefficientOfVariation([3, 3, 3])).toBe(0);
    expect(coefficientOfVariation([2, 4])).toBeCloseTo(1 / 3);
    expect(coefficientOfVariation([5])).toBeNull();
  });

  it("thời gian theo giai đoạn cộng đúng từng trạng thái", () => {
    expect(timeInStages(happy("a"), at(999))).toEqual({ DISPATCH: 10, ACCEPT: 5, TRAVEL: 15, REPAIR: 60, HOLD: 0, CONFIRM: 30 });
  });

  it("OVERDUE tính vào giai đoạn đang chạy; tạm hoãn và sửa lại cộng dồn", () => {
    const i = inc("b", [
      ["NEW", 0],
      ["ASSIGNED", 20],
      ["OVERDUE", 30], // quá hạn lúc đang chờ KTV nhận
      ["ACCEPTED", 50],
      ["IN_PROGRESS", 60],
      ["ON_HOLD", 80],
      ["IN_PROGRESS", 200],
      ["AWAITING_CONFIRMATION", 230],
      ["IN_PROGRESS", 260], // người báo trả lại
      ["AWAITING_CONFIRMATION", 280],
      ["RESOLVED", 300],
    ]);
    expect(timeInStages(i, at(999))).toEqual({ DISPATCH: 20, ACCEPT: 30, TRAVEL: 10, REPAIR: 20 + 30 + 20, HOLD: 120, CONFIRM: 30 + 20 });
    expect(reopened(i)).toBe(true);
    expect(reopened(happy("c"))).toBe(false);
  });

  it("tổng hợp: SLA theo mức ưu tiên, sửa đạt lần đầu, chỗ nghẽn, trả việc", () => {
    const overdue = inc("d", [
      ["NEW", 0],
      ["OVERDUE", 40],
      ["ASSIGNED", 300], // chờ điều phối rất lâu
      ["ACCEPTED", 310],
      ["IN_PROGRESS", 320],
      ["AWAITING_CONFIRMATION", 340],
      ["RESOLVED", 350],
    ]);
    const returned = inc(
      "e",
      [
        ["NEW", 0],
        ["ASSIGNED", 5],
        ["ACCEPTED", 6],
        ["NEW", 20],
      ],
      { priority: "LOW", assigneeId: null },
    );
    const k = operationsKpi([happy("a"), happy("b", { priority: "MEDIUM" }), overdue, returned], at(400));
    expect(k.created).toBe(4);
    expect(k.resolved).toBe(3);
    expect(k.sla.rate).toBeCloseTo(2 / 3);
    expect(k.sla.byPriority.HIGH).toEqual({ n: 1, total: 2, rate: 0.5 });
    expect(k.sla.byPriority.MEDIUM.rate).toBe(1);
    expect(k.sla.byPriority.LOW).toEqual({ n: 0, total: 0, rate: null });
    expect(k.firstTimeFix.rate).toBe(1);
    expect(k.returned).toEqual({ n: 1, total: 4, rate: 0.25 });
    expect(k.bottleneck).toBe("DISPATCH");
    expect(k.assignMinutes.median).toBe(10);
    expect(k.resolveHours.median).toBe(2);
    // share cộng lại bằng 1
    expect(k.stages.reduce((s, x) => s + (x.share ?? 0), 0)).toBeCloseTo(1);
  });

  it("chỗ nghẽn không tính thời gian chờ người báo xác nhận", () => {
    const slowConfirm = inc("f", [
      ["NEW", 0],
      ["ASSIGNED", 5],
      ["ACCEPTED", 10],
      ["IN_PROGRESS", 20],
      ["AWAITING_CONFIRMATION", 60],
      ["RESOLVED", 2000],
    ]);
    expect(operationsKpi([slowConfirm], at(3000)).bottleneck).toBe("REPAIR");
  });

  it("thiết bị hỏng lặp lại: MTBF và tỷ lệ tái phát trong 30 ngày", () => {
    const day = 24 * 60;
    const onProjector = (id: string, startDay: number) => {
      const i = happy(id, { equipmentCode: "TB-1" });
      const shift = (d: Date) => new Date(d.getTime() + startDay * day * 60_000);
      return { ...i, createdAt: shift(i.createdAt), resolvedAt: shift(i.resolvedAt!), events: i.events.map((e) => ({ ...e, at: shift(e.at) })) };
    };
    // hỏng ngày 0, 10, 50 → khoảng cách 10 và 40 ngày; lần 1 tái phát (ngày 10), lần 2 thì không (ngày 50 > 30 ngày)
    const k = operationsKpi([onProjector("p1", 0), onProjector("p2", 10), onProjector("p3", 50), happy("x", { equipmentCode: "TB-2" })], at(60 * day));
    expect(k.equipment).toEqual([{ code: "TB-1", failures: 3, mtbfDays: 25, lastAt: onProjector("p3", 50).createdAt }]);
    expect(k.repeat).toEqual({ n: 1, total: 4, rate: 0.25 });
    // sự cố tạo sau kỳ vẫn dùng để phát hiện tái phát
    expect(operationsKpi([onProjector("p3", 50)], at(60 * day), [onProjector("p4", 70)]).repeat.n).toBe(1);
  });

  it("độ lệch tải theo số sự cố mỗi KTV", () => {
    const k = operationsKpi([happy("a"), happy("b"), happy("c", { assigneeId: "ktv-b" }), happy("d", { assigneeId: "ktv-b" })], at(999));
    expect(k.load.technicians).toEqual([
      { id: "ktv-a", incidents: 2 },
      { id: "ktv-b", incidents: 2 },
    ]);
    expect(k.load.cv).toBe(0);
  });
});

describe("Lịch sử seed 120 ngày (SC-0001 … SC-0109)", () => {
  const now = new Date("2026-12-07T12:00:00+07:00").getTime();
  const h = generateHistory(now);

  it("tất định, đủ số lượng, mã tăng theo thời gian tạo, đều đã đóng trước 2 ngày gần nhất", () => {
    expect(generateHistory(now)).toEqual(h);
    expect(h).toHaveLength(HISTORY_COUNT);
    expect(h[0].id).toBe("SC-0001");
    expect(h.at(-1)!.id).toBe("SC-0109");
    for (let k = 1; k < h.length; k++) expect(h[k].createdAt.getTime()).toBeGreaterThanOrEqual(h[k - 1].createdAt.getTime());
    for (const i of h) {
      expect(i.createdAt.getTime()).toBeGreaterThan(now - 120 * 86_400_000);
      expect(i.resolvedAt.getTime()).toBeGreaterThan(i.createdAt.getTime());
      expect(i.events.at(-1)![0]).toBe("RESOLVED");
    }
  });

  it("mọi chuyển trạng thái hợp lệ theo máy trạng thái (phân công qua API, OVERDUE do SLA engine)", () => {
    for (const i of h) {
      const ev = i.events;
      expect(ev[0][0]).toBe("NEW");
      for (let k = 1; k < ev.length; k++) {
        const [from, to] = [ev[k - 1][0], ev[k][0]];
        const ok = (to === "ASSIGNED" && ASSIGNABLE.includes(from)) || (to === "OVERDUE" && SLA_RUNNING.includes(from)) || Boolean(TRANSITIONS[from]?.[to]);
        expect(ok, `${i.id}: ${from} → ${to}`).toBe(true);
      }
    }
  });

  it("có đủ tình huống để chỉ số có ý nghĩa: quá hạn, tạm hoãn, trả lại, nhiều KTV, thiết bị hỏng lặp lại", () => {
    const k = operationsKpi(
      h.map((i) => ({ ...i, events: i.events.map(([to, at]) => ({ to, at })) })),
      new Date(now),
    );
    expect(k.sla.rate).toBeGreaterThan(0.6);
    expect(k.sla.rate).toBeLessThan(1);
    expect(k.firstTimeFix.rate).toBeLessThan(1);
    expect(k.stages.find((s) => s.stage === "HOLD")!.mean).toBeGreaterThan(0);
    expect(k.load.technicians.length).toBeGreaterThanOrEqual(5);
    expect(k.equipment[0].failures).toBeGreaterThanOrEqual(3);
  });
});
