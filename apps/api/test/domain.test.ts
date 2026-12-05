import { describe, expect, it } from "vitest";
import { CATEGORIES } from "../src/db/seed.js";
import { classifyByRules } from "../src/domain/classify.js";
import { WEIGHTS, scoreCandidates } from "../src/domain/dispatch.js";
import { checkTransition } from "../src/domain/lifecycle.js";

const cats = CATEGORIES.map((c) => ({ ...c, keywords: [...c.keywords] }));

describe("Máy trạng thái sự cố", () => {
  it("KTV được giao mới nhận việc được", () => {
    expect(checkTransition("ASSIGNED", "ACCEPTED", { role: "TECHNICIAN", relation: "assignee" })).toEqual({ ok: true });
    expect(checkTransition("ASSIGNED", "ACCEPTED", { role: "TECHNICIAN", relation: "other" })).toEqual({ ok: false, reason: "FORBIDDEN" });
    expect(checkTransition("ASSIGNED", "ACCEPTED", { role: "STUDENT", relation: "reporter" })).toEqual({ ok: false, reason: "FORBIDDEN" });
  });

  it("không nhảy cóc trạng thái", () => {
    expect(checkTransition("NEW", "RESOLVED", { role: "MANAGER", relation: "other" })).toEqual({ ok: false, reason: "INVALID_TRANSITION" });
    expect(checkTransition("ASSIGNED", "AWAITING_CONFIRMATION", { role: "TECHNICIAN", relation: "assignee" })).toEqual({
      ok: false,
      reason: "INVALID_TRANSITION",
    });
    expect(checkTransition("RESOLVED", "IN_PROGRESS", { role: "MANAGER", relation: "other" })).toEqual({ ok: false, reason: "INVALID_TRANSITION" });
  });

  it("người báo xác nhận hoàn thành hoặc mở lại", () => {
    expect(checkTransition("AWAITING_CONFIRMATION", "RESOLVED", { role: "STUDENT", relation: "reporter" })).toEqual({ ok: true });
    expect(checkTransition("AWAITING_CONFIRMATION", "IN_PROGRESS", { role: "STUDENT", relation: "reporter" })).toEqual({ ok: true });
    expect(checkTransition("AWAITING_CONFIRMATION", "RESOLVED", { role: "TECHNICIAN", relation: "assignee" })).toEqual({ ok: false, reason: "FORBIDDEN" });
  });
});

describe("Thuật toán điều phối (RQ3)", () => {
  it("tổng trọng số bằng 1", () => {
    expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });

  it("ưu tiên đúng chuyên môn, ít việc, gần", () => {
    const base = { team: "", capacity: 4, speed: 0.8 };
    const rows = scoreCandidates("WATER", 2, [
      { ...base, userId: "a", name: "Đúng nghề, gần, rảnh", skills: { WATER: 1 }, openTasks: 0, floor: 2 },
      { ...base, userId: "b", name: "Đúng nghề, xa, bận", skills: { WATER: 1 }, openTasks: 4, floor: 8 },
      { ...base, userId: "c", name: "Sai nghề, gần, rảnh", skills: { IT: 1 }, openTasks: 0, floor: 2 },
    ]);
    expect(rows.map((r) => r.userId)).toEqual(["a", "c", "b"]);
    expect(rows[0].score).toBeCloseTo(0.35 + 0.25 + 0.2 + 0.2 * 0.8, 3);
  });
});

describe("Phân loại bằng luật dự phòng", () => {
  it("khớp từ khoá danh mục", () => {
    const r = classifyByRules("Ổ cắm có tia lửa khi cắm sạc", cats);
    expect(r).toMatchObject({ category: "ELECTRIC", priority: "HIGH", source: "RULE_FALLBACK" });
  });

  it("có khói là khẩn cấp", () => {
    expect(classifyByRules("Phát hiện khói ở xưởng", cats).priority).toBe("EMERGENCY");
  });

  it("đang có lớp thì nâng mức ưu tiên", () => {
    expect(classifyByRules("Máy chiếu không lên hình, lớp đang học", cats)).toMatchObject({ category: "AV", priority: "HIGH" });
  });

  it("không khớp thì độ tin cậy thấp, chờ người xem lại", () => {
    expect(classifyByRules("có vấn đề lạ", cats).confidence).toBeLessThan(0.5);
  });
});
