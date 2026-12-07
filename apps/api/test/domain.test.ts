import { describe, expect, it } from "vitest";
import { jwtSecret } from "../src/auth/auth.module.js";
import { DEFAULT_CAMPUS_LAT, DEFAULT_CAMPUS_LNG, haversineMeters } from "../src/domain/geo.js";
import { CATEGORIES } from "../src/db/seed.js";
import { classifyByRules } from "../src/domain/classify.js";
import { ZONES, selectAudience } from "../src/domain/audience.js";
import { findDuplicate, type DedupeTarget } from "../src/domain/dedupe.js";
import { WEIGHTS, scoreCandidates } from "../src/domain/dispatch.js";
import { checkReport, checkTransition, overdueRevertTarget } from "../src/domain/lifecycle.js";
import { parseQr, requiresPresence } from "../src/domain/presence.js";
import { dueStep, nextEscalationLevel, planSla, reprioritize, resumeDeadline } from "../src/domain/sla.js";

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

describe("SLA", () => {
  const t0 = new Date("2026-12-05T07:00:00Z");
  const deadline = new Date("2026-12-05T11:00:00Z"); // HIGH: 4 giờ
  const at = (min: number) => new Date(t0.getTime() + min * 60_000);
  const base = { status: "IN_PROGRESS" as const, createdAt: t0, slaDeadline: deadline, slaWarnedAt: null, escalationLevel: 0 };

  it("mốc 75% · hạn · hạn + 2 giờ", () => {
    const p = planSla(t0, deadline);
    expect(p.warn.toISOString()).toBe("2026-12-05T10:00:00.000Z");
    expect(p.breach).toEqual(deadline);
    expect(p.escalate.toISOString()).toBe("2026-12-05T13:00:00.000Z");
  });

  it("đúng bước theo thời điểm, mỗi bước chỉ một lần", () => {
    expect(dueStep(base, at(100))).toBeNull();
    expect(dueStep(base, at(180))).toBe("warn");
    expect(dueStep({ ...base, slaWarnedAt: at(180) }, at(200))).toBeNull();
    expect(dueStep({ ...base, slaWarnedAt: at(180) }, at(240))).toBe("breach");
    expect(dueStep({ ...base, status: "OVERDUE", escalationLevel: 1 }, at(300))).toBeNull();
    expect(dueStep({ ...base, status: "OVERDUE", escalationLevel: 1 }, at(360))).toBe("escalate");
    expect(dueStep({ ...base, status: "OVERDUE", escalationLevel: 2 }, at(999))).toBeNull();
  });

  it("tạm hoãn, chờ xác nhận, đã xong thì đồng hồ không chạy", () => {
    for (const status of ["ON_HOLD", "AWAITING_CONFIRMATION", "RESOLVED"] as const) expect(dueStep({ ...base, status }, at(999))).toBeNull();
  });

  it("tiếp tục sau tạm hoãn: hạn cộng đúng khoảng đã dừng", () => {
    expect(resumeDeadline(deadline, at(60), at(105)).toISOString()).toBe("2026-12-05T11:45:00.000Z");
  });

  it("đổi mức ưu tiên: hạn dời đúng chênh lệch thời hạn, giữ phần đã cộng khi tạm hoãn", () => {
    // HIGH 240 → MEDIUM 1440: +20 giờ, kể cả khi hạn cũ đã được cộng 45 phút tạm hoãn
    const paused = { ...base, slaDeadline: new Date("2026-12-05T11:45:00Z") };
    expect(reprioritize(paused, 240, 1440, at(60)).deadline.toISOString()).toBe("2026-12-06T07:45:00.000Z");
  });

  it("nâng mức làm hạn rơi vào quá khứ → pastDue (chỉ khi đồng hồ đang chạy)", () => {
    // HIGH 240 → EMERGENCY 30: hạn 07:30, lúc 08:00 đã qua
    expect(reprioritize(base, 240, 30, at(60))).toMatchObject({ pastDue: true, resetWarn: false });
    expect(reprioritize({ ...base, status: "ON_HOLD" }, 240, 30, at(60)).pastDue).toBe(false);
    expect(reprioritize(base, 240, 30, at(10)).pastDue).toBe(false);
  });

  it("hạn lùi xa hơn và mốc 75% mới còn ở tương lai → nhắc lại; nâng mức thì giữ dấu đã nhắc", () => {
    const warned = { ...base, slaWarnedAt: at(180) };
    expect(reprioritize(warned, 240, 4320, at(200)).resetWarn).toBe(true);
    expect(reprioritize(warned, 240, 30, at(200)).resetWarn).toBe(false);
    expect(reprioritize(base, 240, 4320, at(200)).resetWarn).toBe(false); // chưa từng nhắc
  });

  it("thoát OVERDUE chỉ về trạng thái mà đồng hồ SLA đang chạy", () => {
    expect(overdueRevertTarget("ASSIGNED")).toBe("ASSIGNED");
    expect(overdueRevertTarget("IN_PROGRESS")).toBe("IN_PROGRESS");
    expect(overdueRevertTarget("ON_HOLD")).toBeNull();
    expect(overdueRevertTarget(null)).toBeNull();
  });
});

describe("Đối tượng nhận thông báo (FR-ALERT-06)", () => {
  const users = [
    { id: "sv", role: "STUDENT" as const, unit: "Lớp 23KT2 · Khoa Kiến trúc", present: true },
    { id: "gv", role: "LECTURER" as const, unit: "Khoa Xây dựng" },
    { id: "ktv", role: "TECHNICIAN" as const, unit: "Tổ điện" },
    { id: "ql", role: "MANAGER" as const, unit: "Phòng Quản trị" },
  ];
  it("toàn trường / cả toà nhà → mọi người; quản lý luôn nhận", () => {
    expect(selectAudience("CAMPUS", {}, users)).toBeNull();
    expect(selectAudience("AREA", { zone: "MAIN" }, users)).toBeNull();
    expect(selectAudience("EMERGENCY", {}, users)).toBeNull();
    expect(selectAudience("AREA", { zone: "WORKSHOP" }, users)).toEqual(["sv", "ql"]);
    expect(selectAudience("EMERGENCY", { zone: "WORKSHOP" }, users)).toEqual(["sv", "ktv", "ql"]);
  });
  it("khoa / lớp theo đơn vị (không phân biệt hoa thường), cá nhân đúng một người", () => {
    expect(selectAudience("CLASS", { unit: "23kt2" }, users)).toEqual(["sv", "ql"]);
    expect(selectAudience("FACULTY", { unit: "Khoa Xây dựng" }, users)).toEqual(["gv", "ql"]);
    expect(selectAudience("FACULTY", { unit: " " }, users)).toEqual(["ql"]);
    expect(selectAudience("PERSONAL", { userId: "ktv" }, users)).toEqual(["ktv", "ql"]);
  });
  it("khu vực xác định theo khối / khu xưởng", () => {
    expect(ZONES.WORKSHOP.has({ floor: 1, block: "Khối nhà số 1", side: "khu xưởng phía sau" })).toBe(true);
    expect(ZONES.BLOCK_2.has({ floor: 3, block: "Khối nhà số 2", side: "dãy phía sau" })).toBe(true);
    expect(ZONES.BLOCK_2.has({ floor: 3, block: "Khối nhà số 1", side: "dãy phía sau" })).toBe(false);
  });
});

describe("Gộp báo cáo trùng (FR-REP-07)", () => {
  const now = new Date("2026-12-06T10:00:00Z");
  const ago = (m: number) => new Date(now.getTime() - m * 60_000);
  const t = (over: Partial<DedupeTarget>): DedupeTarget => ({ id: "SC-1", roomCode: "P.302", equipmentCode: null, category: "AV", status: "IN_PROGRESS", createdAt: ago(10), ...over });

  it("cùng phòng + cùng danh mục (không có thiết bị) trong 2 giờ → gộp", () => {
    expect(findDuplicate({ roomCode: "P.302", category: "AV" }, [t({})], now)?.id).toBe("SC-1");
    expect(findDuplicate({ roomCode: "P.303", category: "AV" }, [t({})], now)).toBeNull();
    expect(findDuplicate({ roomCode: "P.302", category: "WATER" }, [t({})], now)).toBeNull();
    expect(findDuplicate({ roomCode: "P.302", category: "AV" }, [t({ createdAt: ago(121) })], now)).toBeNull();
  });

  it("cả hai có mã thiết bị → phải cùng thiết bị; một bên không có → xét danh mục", () => {
    const tb = t({ equipmentCode: "TB-P302-01" });
    expect(findDuplicate({ roomCode: "P.302", equipmentCode: "TB-P302-01", category: "AV" }, [tb], now)?.id).toBe("SC-1");
    expect(findDuplicate({ roomCode: "P.302", equipmentCode: "TB-P302-03", category: "AV" }, [tb], now)).toBeNull();
    expect(findDuplicate({ roomCode: "P.302", category: "AV" }, [tb], now)?.id).toBe("SC-1");
    expect(findDuplicate({ roomCode: "P.302", equipmentCode: "TB-P302-01", category: "AV" }, [t({})], now)?.id).toBe("SC-1");
  });

  it("chỉ gộp vào sự cố còn đang xử lý; chọn bản tạo sớm nhất; cửa sổ 0 = tắt", () => {
    for (const status of ["AWAITING_CONFIRMATION", "RESOLVED"] as const) expect(findDuplicate({ roomCode: "P.302", category: "AV" }, [t({ status })], now)).toBeNull();
    const pick = findDuplicate({ roomCode: "P.302", category: "AV" }, [t({ id: "SC-2", createdAt: ago(5) }), t({ id: "SC-1", createdAt: ago(40) })], now);
    expect(pick?.id).toBe("SC-1");
    expect(findDuplicate({ roomCode: "P.302", category: "AV" }, [t({})], now, 0)).toBeNull();
  });
});

describe("Chuyển cấp thủ công (FR-SLA-08)", () => {
  it("0 → 1 → 2, dừng ở bậc 2; sự cố đã xong không chuyển cấp", () => {
    expect(nextEscalationLevel("IN_PROGRESS", 0)).toBe(1);
    expect(nextEscalationLevel("OVERDUE", 1)).toBe(2);
    expect(nextEscalationLevel("OVERDUE", 2)).toBeNull();
    expect(nextEscalationLevel("RESOLVED", 0)).toBeNull();
    expect(nextEscalationLevel("ON_HOLD", 0)).toBe(1);
  });
});

describe("Có mặt tại phòng & báo kết quả (FR-LIFE-07, 08)", () => {
  const tech = { role: "TECHNICIAN" as const, relation: "assignee" as const };

  it("đọc nội dung QR phòng/thiết bị ở mọi dạng; QR lạ → null", () => {
    expect(parseQr("https://dau.edu.vn/r/p302")).toEqual({ kind: "room", slug: "p302" });
    expect(parseQr(" http://localhost:3000/r/WC-3-1/ ")).toEqual({ kind: "room", slug: "wc-3-1" });
    expect(parseQr("/e/tb-p302-01?src=label")).toEqual({ kind: "equipment", code: "TB-P302-01" });
    expect(parseQr("e/TB-STUDIO-02")).toEqual({ kind: "equipment", code: "TB-STUDIO-02" });
    for (const bad of ["", "p302", "https://dau.edu.vn/rooms/p302", "https://dau.edu.vn/r/", "https://x.com/r/p302/extra"]) expect(parseQr(bad)).toBeNull();
  });

  it("chỉ KTV được giao bắt đầu/quay lại xử lý mới cần QR", () => {
    for (const from of ["ACCEPTED", "OVERDUE", "ON_HOLD"] as const) expect(requiresPresence(from, "IN_PROGRESS", tech)).toBe(true);
    expect(requiresPresence("AWAITING_CONFIRMATION", "IN_PROGRESS", { role: "STUDENT", relation: "reporter" })).toBe(false);
    expect(requiresPresence("ON_HOLD", "IN_PROGRESS", { role: "MANAGER", relation: "other" })).toBe(false);
    expect(requiresPresence("IN_PROGRESS", "ON_HOLD", tech)).toBe(false);
  });

  it("trả việc: chỉ KTV được giao, từ các trạng thái đang giữ việc", () => {
    for (const from of ["ACCEPTED", "IN_PROGRESS", "ON_HOLD", "OVERDUE"] as const) expect(checkTransition(from, "NEW", tech)).toEqual({ ok: true });
    expect(checkTransition("IN_PROGRESS", "NEW", { role: "MANAGER", relation: "other" })).toEqual({ ok: false, reason: "FORBIDDEN" });
    expect(checkTransition("AWAITING_CONFIRMATION", "NEW", tech)).toEqual({ ok: false, reason: "INVALID_TRANSITION" });
  });

  it("báo cáo: khắc phục cần ghi chú + ảnh; tạm hoãn / trả việc cần lý do", () => {
    expect(checkReport("FIXED", "Đã thay bóng", 1)).toEqual({ ok: true });
    expect(checkReport("FIXED", "Đã thay bóng", 0).ok).toBe(false);
    expect(checkReport("FIXED", "  ok  ", 3).ok).toBe(false);
    expect(checkReport("ON_HOLD", undefined, 0).ok).toBe(false);
    expect(checkReport("RETURNED", "Cần tổ điện lạnh", 0)).toEqual({ ok: true });
  });
});

describe("summarizeRoomStatus (FR-ROOM-03)", () => {
  it("cộng số sự cố mỗi phòng và lấy mức cao nhất", async () => {
    const { summarizeRoomStatus } = await import("../src/rooms/rooms.module.js");
    expect(
      summarizeRoomStatus([
        { roomCode: "P.302", priority: "LOW", n: 1 },
        { roomCode: "P.302", priority: "HIGH", n: 2 },
        { roomCode: "WC 3.1", priority: "MEDIUM", n: 1 },
      ]),
    ).toEqual([
      { roomCode: "P.302", open: 3, priority: "HIGH" },
      { roomCode: "WC 3.1", open: 1, priority: "MEDIUM" },
    ]);
  });
});

describe("MemoryStore – cửa sổ cố định (NFR-11)", () => {
  it("đếm trong cửa sổ, hết cửa sổ thì về 0", async () => {
    const { MemoryStore } = await import("../src/auth/rate-limit.js");
    let t = 0;
    const st = new MemoryStore(() => t);
    expect((await st.incr("k", 1000)).count).toBe(1);
    t = 500;
    expect(await st.incr("k", 1000)).toEqual({ count: 2, ttlMs: 500 });
    t = 1000;
    expect(await st.get("k")).toEqual({ count: 0, ttlMs: 0 });
    expect((await st.incr("k", 1000)).count).toBe(1);
    await st.del("k");
    expect((await st.get("k")).count).toBe(0);
  });
});

describe("Giờ làm việc (FR-SLA-07)", () => {
  it("cộng phút làm việc: qua đêm, Chủ nhật, ngày lễ, trước giờ mở cửa", async () => {
    const { addWorkingMinutes, dauCalendar, slaDeadlineFor } = await import("../src/domain/sla.js");
    const cal = dauCalendar();
    // Thứ Hai 07/12/2026 20:00 (UTC+7) + 120 phút → 60 phút tối nay + 60 phút sáng thứ Ba → 08:00
    expect(addWorkingMinutes(new Date("2026-12-07T13:00:00Z"), 120, cal).toISOString()).toBe("2026-12-08T01:00:00.000Z");
    // Thứ Bảy 20:30 + 60 → 30 phút, nghỉ Chủ nhật, thứ Hai 07:30
    expect(addWorkingMinutes(new Date("2026-12-05T13:30:00Z"), 60, cal).toISOString()).toBe("2026-12-07T00:30:00.000Z");
    // 29/4 20:00 + 120 → 30/4, 1/5 nghỉ lễ → 2/5 08:00
    expect(addWorkingMinutes(new Date("2026-04-29T13:00:00Z"), 120, cal).toISOString()).toBe("2026-05-02T01:00:00.000Z");
    // 05:00 + 30 → 07:30
    expect(addWorkingMinutes(new Date("2026-12-07T22:00:00Z"), 30, cal).toISOString()).toBe("2026-12-08T00:30:00.000Z");
    // Ngày lễ khai thêm (Tết)
    expect(addWorkingMinutes(new Date("2027-02-05T13:00:00Z"), 120, dauCalendar(["2027-02-06", "2027-02-08"])).toISOString()).toBe("2027-02-09T01:00:00.000Z");
    // EMERGENCY luôn 24/7; tắt chế độ thì tính liên tục
    const night = new Date("2026-12-07T15:00:00Z");
    expect(slaDeadlineFor(night, 30, "EMERGENCY", true, cal).toISOString()).toBe("2026-12-07T15:30:00.000Z");
    expect(slaDeadlineFor(night, 30, "HIGH", false, cal).toISOString()).toBe("2026-12-07T15:30:00.000Z");
    expect(slaDeadlineFor(night, 30, "HIGH", true, cal).toISOString()).toBe("2026-12-08T00:30:00.000Z");
  });
});

describe("Khoá ký JWT (NFR-10)", () => {
  const strong = "x".repeat(32);
  it("production: thiếu, giá trị mẫu hoặc < 32 ký tự → không khởi động", () => {
    expect(() => jwtSecret({ NODE_ENV: "production" })).toThrow(/JWT_SECRET/);
    expect(() => jwtSecret({ NODE_ENV: "production", JWT_SECRET: "doi-khoa-nay-khi-trien-khai" })).toThrow();
    expect(() => jwtSecret({ NODE_ENV: "production", JWT_SECRET: "ngan-qua" })).toThrow();
    expect(jwtSecret({ NODE_ENV: "production", JWT_SECRET: strong })).toBe(strong);
  });
  it("phát triển / test: không đặt thì dùng khoá dev", () => {
    expect(jwtSecret({})).toBe("dev-secret-chi-dung-khi-phat-trien");
    expect(jwtSecret({ JWT_SECRET: "abc" })).toBe("abc");
  });
});

describe("GPS Haversine (điểm danh)", () => {
  it("tính đúng khoảng cách 0 m cùng điểm và > 50 m khi lệch ~0.001 độ", () => {
    expect(haversineMeters(DEFAULT_CAMPUS_LAT, DEFAULT_CAMPUS_LNG, DEFAULT_CAMPUS_LAT, DEFAULT_CAMPUS_LNG)).toBe(0);
    expect(haversineMeters(DEFAULT_CAMPUS_LAT, DEFAULT_CAMPUS_LNG, DEFAULT_CAMPUS_LAT + 0.001, DEFAULT_CAMPUS_LNG)).toBeGreaterThan(100);
  });
});
