/**
 * Kiểm thử đầu-cuối trên PostgreSQL thật (DB dau_campus_test).
 * Bao phủ các luận điểm bảo vệ: idempotency, outbox cùng transaction, vòng đời, RBAC, điều phối, realtime.
 */
import type { INestApplication } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { type Socket, io } from "socket.io-client";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { runMigrations } from "../src/db/migrate.js";
import { seed } from "../src/db/seed.js";
import { createApp } from "../src/main.js";
import { OutboxRelay, type OutgoingEvent } from "../src/realtime/realtime.module.js";
import { createPool } from "../src/db/db.module.js";
import { SlaScheduler, SlaService } from "../src/sla/sla.module.js";
import { AiClassifier, AiService } from "../src/ai/ai.module.js";
import type { LlmClient } from "../src/ai/gemini.js";
import { MailService } from "../src/auth/otp.js";

let app: INestApplication;
let url: string;
let relay: OutboxRelay;
const pool = createPool();
const tokens: Record<string, string> = {};

const EMAILS = {
  student: "minhanh_230001@dau.edu.vn",
  lecturer: "gv@dau.edu.vn",
  techAv: "ktv1@dau.edu.vn",
  techWater: "ktv2@dau.edu.vn",
  manager: "ql1@dau.edu.vn",
} as const;
type Who = keyof typeof EMAILS;

const http = () => request(app.getHttpServer());
const as = (who: Who) => ({ authorization: `Bearer ${tokens[who]}` });
const count = async (q: string, params: unknown[] = []) => Number((await pool.query(q, params)).rows[0].n);

/** Nội dung QR dán ở cửa P.302 (D20) – KTV quét trước khi bắt đầu xử lý (FR-LIFE-07) */
const QR_P302 = { qr: "https://dau.edu.vn/r/p302" };
/** Báo cáo hợp lệ khi KTV báo đã khắc phục (FR-LIFE-08) */
const FIXED = { note: "Đã thay linh kiện, hoạt động bình thường", report: { photos: 1 } };

const report = (over: Record<string, unknown> = {}) => ({
  title: "Đèn trần nhấp nháy",
  description: "Đèn LED dãy cuối nhấp nháy liên tục",
  roomCode: "P.302",
  photos: 1,
  ...over,
});

// Các test tạo nhiều sự cố giống nhau ở P.302 – tắt gộp báo cáo trùng, describe FR-REP-07 bật lại
process.env.DEDUPE_WINDOW_MIN = "0";
// Test tạo nhiều sự cố và đăng nhập sai nhiều lần – nới giới hạn tần suất, describe NFR-11 siết lại
process.env.RATE_INCIDENT_MAX = "100000";
process.env.RATE_LOGIN_MAX = "100000";
process.env.RATE_REGISTER_MAX = "100000";
process.env.RATE_REGISTER_OTP_MAX = "100000";

beforeAll(async () => {
  await runMigrations();
  await seed();
  app = await createApp();
  await app.listen(0);
  url = await app.getUrl();
  relay = app.get(OutboxRelay);
  for (const [who, email] of Object.entries(EMAILS)) {
    const res = await http().post("/auth/login").send({ email, password: "demo1234" }).expect(200);
    tokens[who] = res.body.accessToken;
  }
});

afterAll(async () => {
  await app?.close();
  await pool.end();
});

describe("Xác thực & phân quyền", () => {
  it("sai mật khẩu → 401, không lộ email nào tồn tại", async () => {
    const a = await http().post("/auth/login").send({ email: EMAILS.student, password: "sai" });
    const b = await http().post("/auth/login").send({ email: "khongco@dau.edu.vn", password: "sai" });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.message).toBe(b.body.message);
  });

  it("tự đăng ký tài khoản xác thực OTP qua email @dau.edu.vn, cấp vai trò STUDENT, idempotent và chặn trùng email", async () => {
    const mail = app.get(MailService);
    const sent = new Map<string, string>();
    mail.useSender(async ({ to, code }) => {
      sent.set(to, code);
    });
    try {
      // Từ chối tên miền khác hoặc sai định dạng ten_mssv@dau.edu.vn
      await http().post("/auth/register/otp").send({ email: "thu@gmail.com" }).expect(400);
      await http().post("/auth/register/otp").send({ email: "thu@st.dau.edu.vn" }).expect(400);
      await http().post("/auth/register/otp").send({ email: "thu@dau.edu.vn" }).expect(400);

      const suffix = String(Date.now()).slice(-8);
      const email = `khoa_${suffix}@dau.edu.vn`;

      // Chưa yêu cầu OTP → 400 OTP_EXPIRED
      const noOtp = await http()
        .post("/auth/register")
        .set("Idempotency-Key", randomUUID())
        .send({ name: "Lê Minh Khoa", email, unit: "Lớp 22CT3", password: "matkhau123", otp: "000000" })
        .expect(400);
      expect(noOtp.body.code).toBe("OTP_EXPIRED");

      // Yêu cầu gửi OTP → 200; gửi lại ngay lập tức → 429 OTP_COOLDOWN
      const otpRes = await http().post("/auth/register/otp").send({ email: email.toUpperCase() }).expect(200);
      expect(otpRes.body.sent).toBe(true);
      const code = sent.get(email);
      expect(code).toMatch(/^\d{6}$/);

      const cool = await http().post("/auth/register/otp").send({ email }).expect(429);
      expect(cool.body.code).toBe("OTP_COOLDOWN");

      // Nhập sai mã OTP → 400 OTP_INVALID
      const wrongCode = code === "000000" ? "111111" : "000000";
      const badOtp = await http()
        .post("/auth/register")
        .set("Idempotency-Key", randomUUID())
        .send({ name: "Lê Minh Khoa", email, unit: "Lớp 22CT3", password: "matkhau123", otp: wrongCode })
        .expect(400);
      expect(badOtp.body.code).toBe("OTP_INVALID");

      // Nhập đúng mã OTP → 201 tạo tài khoản STUDENT
      const idem = randomUUID();
      const first = await http()
        .post("/auth/register")
        .set("Idempotency-Key", idem)
        .send({ name: "Lê Minh Khoa", email: email.toUpperCase(), unit: "Lớp 22CT3 · Khoa CNTT", password: "matkhau123", otp: code })
        .expect(201);
      expect(first.body.duplicate).toBe(false);
      expect(first.body.user.email).toBe(email);
      expect(first.body.user.role).toBe("STUDENT");
      expect(typeof first.body.accessToken).toBe("string");

      // Gửi lại cùng Idempotency-Key (dù OTP đã bị xoá sau lần đầu) → 200 duplicate, không tạo dòng thứ hai
      const replay = await http()
        .post("/auth/register")
        .set("Idempotency-Key", idem)
        .send({ name: "Lê Minh Khoa", email, unit: "Lớp 22CT3 · Khoa CNTT", password: "matkhau123", otp: code })
        .expect(200);
      expect(replay.body.duplicate).toBe(true);
      expect(replay.body.user.id).toBe(first.body.user.id);

      // Email đã đăng ký → gửi OTP lại trả 409 EMAIL_TAKEN
      const dupOtp = await http().post("/auth/register/otp").send({ email }).expect(409);
      expect(dupOtp.body.code).toBe("EMAIL_TAKEN");

      // Đăng nhập lại bằng tài khoản vừa đăng ký
      const logged = await http().post("/auth/login").send({ email, password: "matkhau123" }).expect(200);
      expect(logged.body.user.id).toBe(first.body.user.id);

      // Có ghi nhận outbox + audit trong cùng transaction
      expect(await count("SELECT count(*) AS n FROM outbox_events WHERE type = 'user.created' AND aggregate_id = $1", [first.body.user.id])).toBe(1);
      expect(await count("SELECT count(*) AS n FROM audit_logs WHERE action = 'user.register' AND object_id = $1", [first.body.user.id])).toBe(1);
    } finally {
      mail.useSender(undefined);
    }
  });

  it("không có token → 401; sinh viên gọi API điều phối → 403", async () => {
    await http().get("/incidents").expect(401);
    await http().get("/incidents/SC-0127/candidates").set(as("student")).expect(403);
  });

  it("KTV không được xem sự cố không liên quan", async () => {
    await http().get("/incidents/SC-0128").set(as("techWater")).expect(404);
    await http().get("/incidents/SC-0128").set(as("techAv")).expect(200);
  });

  it("phòng công khai cho trang sau khi quét QR", async () => {
    const res = await http().get("/rooms/p302").expect(200);
    expect(res.body.code).toBe("P.302");
    expect(res.body.equipment.length).toBeGreaterThan(0);
  });

  it("trạng thái phòng cho sơ đồ: số sự cố mở + mức cao nhất, không lộ người báo (FR-ROOM-03)", async () => {
    const res = await http().get("/rooms/status").expect(200);
    const p302 = res.body.find((r: { roomCode: string }) => r.roomCode === "P.302");
    expect(p302).toMatchObject({ open: expect.any(Number), priority: expect.stringMatching(/^(EMERGENCY|HIGH|MEDIUM|LOW)$/) });
    const { rows } = await pool.query("SELECT count(*)::int n FROM incidents WHERE room_code = 'P.302' AND status <> 'RESOLVED'");
    expect(p302.open).toBe(rows[0].n);
    expect(JSON.stringify(res.body)).not.toMatch(/reporter|title|u-sv/);
    expect(res.body.every((r: { open: number }) => r.open > 0)).toBe(true);
  });

  it("danh mục công khai cho giao diện: đủ 7 danh mục, không có số liệu sự cố", async () => {
    const res = await http().get("/categories/public").expect(200);
    expect(res.body).toHaveLength(7);
    expect(res.body.find((c: { code: string }) => c.code === "WATER")).toMatchObject({ name: expect.any(String), team: expect.any(String), keywords: expect.any(Array) });
    expect(JSON.stringify(res.body)).not.toMatch(/count30d/);
  });

  it("dữ liệu demo khớp kịch bản của web: đủ sự cố, đúng phạm vi theo vai trò", async () => {
    const all = await http().get("/incidents").set(as("manager")).expect(200);
    expect(all.body.map((i: { id: string }) => i.id)).toEqual(expect.arrayContaining(["SC-0133", "SC-0128", "SC-0126", "SC-0110"]));
    const mine = await http().get("/incidents").set(as("techAv")).expect(200);
    expect(mine.body.every((i: { assigneeId: string; reporterId: string }) => i.assigneeId === "u-ktv1" || i.reporterId === "u-ktv1")).toBe(true);
    const d = await http().get("/incidents/SC-0128").set(as("student")).expect(200);
    expect(d.body).toMatchObject({ duplicates: 2, aiHint: expect.stringContaining("ELPLP97") });
    // Tên người báo / KTV đi kèm (web không phải tra dữ liệu giả lập – tài khoản tạo mới vẫn có tên)
    const assigned = mine.body.find((i: { assigneeId: string }) => i.assigneeId === "u-ktv1");
    expect(assigned).toMatchObject({ assigneeName: "Trần Văn B", reporterName: expect.any(String) });
    expect(d.body.reporterName).toEqual(expect.any(String));
  });

  it("GET /incidents?detail=true trả mỗi sự cố đúng như GET /incidents/:id, cùng phạm vi theo vai trò (bỏ N+1)", async () => {
    for (const who of ["manager", "techAv", "student"] as const) {
      const list = await http().get("/incidents").set(as(who)).expect(200);
      const batch = await http().get("/incidents?detail=true").set(as(who)).expect(200);
      expect(batch.body.map((i: { id: string }) => i.id)).toEqual(list.body.map((i: { id: string }) => i.id));
      // So từng sự cố với API chi tiết – cùng dạng nên web dùng chung toIncident
      for (const row of batch.body.slice(0, 15)) {
        const one = await http().get(`/incidents/${row.id}`).set(as(who)).expect(200);
        expect(row).toEqual(one.body);
      }
    }
    const withChat = await http().get("/incidents?detail=true").set(as("manager")).expect(200);
    expect(withChat.body.some((i: { messages: unknown[] }) => i.messages.length > 0)).toBe(true);
    expect(withChat.body.every((i: { history: unknown[] }) => i.history.length > 0)).toBe(true);
    // Lọc trạng thái vẫn áp dụng; detail sai giá trị → 400
    const open = await http().get("/incidents?detail=true&status=RESOLVED").set(as("manager")).expect(200);
    expect(open.body.every((i: { status: string }) => i.status === "RESOLVED")).toBe(true);
    await http().get("/incidents?detail=yes").set(as("manager")).expect(400);
  });
});

describe("Idempotency khi tạo sự cố (RQ1)", () => {
  it("thiếu khoá hoặc dữ liệu sai → 400", async () => {
    await http().post("/incidents").set(as("student")).send(report()).expect(400);
    await http().post("/incidents").set(as("student")).set("Idempotency-Key", randomUUID()).send({ title: "x" }).expect(400);
  });

  it("gửi lại cùng khoá chỉ tạo một sự cố và một sự kiện outbox", async () => {
    const key = randomUUID();
    const first = await http().post("/incidents").set(as("student")).set("Idempotency-Key", key).send(report()).expect(201);
    const again = await http().post("/incidents").set(as("student")).set("Idempotency-Key", key).send(report()).expect(200);
    expect(first.body.duplicate).toBe(false);
    expect(again.body).toMatchObject({ id: first.body.id, duplicate: true });
    expect(await count("SELECT count(*) n FROM incidents WHERE id = $1", [first.body.id])).toBe(1);
    expect(await count("SELECT count(*) n FROM outbox_events WHERE aggregate_id = $1 AND type = 'incident.created'", [first.body.id])).toBe(1);
  });

  it("20 request song song cùng khoá → đúng 1 bản tạo mới", async () => {
    const key = randomUUID();
    const res = await Promise.all(
      Array.from({ length: 20 }, () => http().post("/incidents").set(as("student")).set("Idempotency-Key", key).send(report({ title: "Song song" }))),
    );
    expect(res.filter((r) => r.status === 201)).toHaveLength(1);
    expect(res.filter((r) => r.status === 200)).toHaveLength(19);
    expect(new Set(res.map((r) => r.body.id)).size).toBe(1);
    expect(await count("SELECT count(*) n FROM incidents WHERE title = 'Song song'")).toBe(1);
  });

  it("người khác dùng lại khoá → 409", async () => {
    const key = randomUUID();
    await http().post("/incidents").set(as("student")).set("Idempotency-Key", key).send(report()).expect(201);
    await http().post("/incidents").set(as("lecturer")).set("Idempotency-Key", key).send(report()).expect(409);
  });

  it("lỗi giữa chừng thì không để lại khoá, sự cố hay outbox (cùng transaction)", async () => {
    const key = randomUUID();
    const before = await count("SELECT count(*) n FROM outbox_events");
    await http()
      .post("/incidents")
      .set(as("student"))
      .set("Idempotency-Key", key)
      .send(report({ equipmentCode: "TB-P203-01" })) // thiết bị không thuộc P.302
      .expect(422);
    expect(await count("SELECT count(*) n FROM idempotency_keys WHERE key = $1", [key])).toBe(0);
    expect(await count("SELECT count(*) n FROM outbox_events")).toBe(before);
  });

  it("phân loại bằng luật dự phòng và đặt hạn SLA theo mức ưu tiên", async () => {
    const res = await http()
      .post("/incidents")
      .set(as("student"))
      .set("Idempotency-Key", randomUUID())
      .send(report({ title: "Ổ cắm có tia lửa", description: "Chập điện khi cắm sạc" }))
      .expect(201);
    expect(res.body.incident).toMatchObject({ category: "ELECTRIC", priority: "HIGH", aiSource: "RULE_FALLBACK" });
    const minutes = (Date.parse(res.body.incident.slaDeadline) - Date.parse(res.body.incident.createdAt)) / 60_000;
    expect(Math.round(minutes)).toBe(240);
  });
});

describe("Vòng đời sự cố", () => {
  it("chặn sai quyền và sai thứ tự", async () => {
    await http().patch("/incidents/SC-0128/status").set(as("student")).send({ to: "ACCEPTED" }).expect(403);
    await http().patch("/incidents/SC-0128/status").set(as("techAv")).send({ to: "RESOLVED" }).expect(409);
  });

  it("đi hết vòng đời, ghi lịch sử và tin nhắn hệ thống", async () => {
    await http().patch("/incidents/SC-0128/status").set(as("techAv")).send({ to: "ACCEPTED" }).expect(200);
    await http().patch("/incidents/SC-0128/status").set(as("techAv")).send({ to: "IN_PROGRESS", note: "Đã quét QR tại phòng", presence: QR_P302 }).expect(200);
    await http().patch("/incidents/SC-0128/status").set(as("techAv")).send({ to: "AWAITING_CONFIRMATION", ...FIXED }).expect(200);
    const done = await http().patch("/incidents/SC-0128/status").set(as("student")).send({ to: "RESOLVED" }).expect(200);
    expect(done.body.status).toBe("RESOLVED");
    expect(done.body.resolvedAt).toBeTruthy();

    const d = await http().get("/incidents/SC-0128").set(as("student")).expect(200);
    expect(d.body.history.map((h: { to: string }) => h.to)).toEqual(["NEW", "ASSIGNED", "ACCEPTED", "IN_PROGRESS", "AWAITING_CONFIRMATION", "RESOLVED"]);
    expect(d.body.messages.some((m: { text: string }) => m.text.includes("Đã quét QR tại phòng"))).toBe(true);
  });

  it("chỉ người báo được đánh giá, và chỉ khi đã hoàn thành", async () => {
    await http().post("/incidents/SC-0127/rating").set(as("lecturer")).send({ stars: 5 }).expect(409); // chưa xong
    await http().post("/incidents/SC-0128/rating").set(as("techAv")).send({ stars: 5 }).expect(403);
    await http().post("/incidents/SC-0128/rating").set(as("student")).send({ stars: 9 }).expect(400);
    const r = await http().post("/incidents/SC-0128/rating").set(as("student")).send({ stars: 4 }).expect(200);
    expect(r.body.rating).toBe(4);
    expect(await count("SELECT count(*) n FROM outbox_events WHERE aggregate_id = 'SC-0128' AND type = 'incident.rated'")).toBe(1);
  });

  it("phiên bản cũ → 409 (hai người bấm cùng lúc)", async () => {
    const created = await http().post("/incidents").set(as("lecturer")).set("Idempotency-Key", randomUUID()).send(report({ title: "Vòi nước rò", description: "Vòi rò nước" })).expect(201);
    const id = created.body.id;
    await http().post(`/incidents/${id}/assign`).set(as("manager")).send({ staffId: "u-ktv2" }).expect(201);
    const cur = await http().get(`/incidents/${id}`).set(as("techWater")).expect(200);
    await http().patch(`/incidents/${id}/status`).set(as("techWater")).send({ to: "ACCEPTED", version: cur.body.version }).expect(200);
    await http().patch(`/incidents/${id}/status`).set(as("techWater")).send({ to: "IN_PROGRESS", version: cur.body.version }).expect(409);
  });
});

describe("Điều phối chấm điểm (RQ3)", () => {
  it("sự cố nước tầng 2 → gợi ý tổ điện nước đứng đầu, phân công phát sự kiện", async () => {
    const c = await http().get("/incidents/SC-0127/candidates").set(as("manager")).expect(200);
    expect(c.body.candidates[0].userId).toBe("u-ktv2");
    expect(c.body.candidates.every((x: { userId: string }) => x.userId !== "s-e")).toBe(true); // ngoài ca
    await http().post("/incidents/SC-0127/assign").set(as("manager")).send({ staffId: "u-ktv2" }).expect(201);
    expect(await count("SELECT count(*) n FROM outbox_events WHERE aggregate_id = 'SC-0127' AND type = 'incident.assigned'")).toBe(1);
  });
});

describe("Realtime qua outbox + Socket.IO", () => {
  const connect = (who: Who) =>
    new Promise<Socket>((resolve, reject) => {
      const s = io(url, { auth: { token: tokens[who] }, transports: ["websocket"], forceNew: true });
      s.once("ready", () => resolve(s));
      s.once("connect_error", reject);
    });

  it("người liên quan nhận sự kiện, người không liên quan thì không; kết nối lại bù được sự kiện lỡ", async () => {
    await relay.tick(1000); // xả các sự kiện từ test trước
    const manager = await connect("manager");
    const outsider = await connect("techWater");
    const gotManager: OutgoingEvent[] = [];
    const gotOutsider: OutgoingEvent[] = [];
    manager.on("event", (e: OutgoingEvent) => gotManager.push(e));
    outsider.on("event", (e: OutgoingEvent) => gotOutsider.push(e));

    const created = await http().post("/incidents").set(as("student")).set("Idempotency-Key", randomUUID()).send(report({ title: "Loa rè" })).expect(201);
    expect(await relay.tick()).toBe(1);
    await new Promise((r) => setTimeout(r, 200));

    expect(gotManager.map((e) => [e.type, e.incidentId])).toContainEqual(["incident.created", created.body.id]);
    expect(gotOutsider.find((e) => e.incidentId === created.body.id)).toBeUndefined();

    // Sinh viên mất kết nối trong lúc có tin nhắn mới → kết nối lại và "sync" để lấy phần bị lỡ
    const lastSeen = gotManager.at(-1)!.id;
    await http().post(`/incidents/${created.body.id}/messages`).set(as("manager")).send({ text: "Đã nhận, đang điều phối" }).expect(201);
    await relay.tick();
    const student = await connect("student");
    const missed: OutgoingEvent[] = await student.emitWithAck("sync", { afterId: lastSeen });
    expect(missed.map((e) => e.type)).toContain("chat.message_sent");

    manager.close();
    outsider.close();
    student.close();
  });

  it("token sai bị ngắt kết nối", async () => {
    const s = io(url, { auth: { token: "sai" }, transports: ["websocket"], forceNew: true });
    const err = await new Promise((r) => s.once("auth_error", r));
    expect(err).toBeTruthy();
    s.close();
  });
});

describe("SLA engine (T12)", () => {
  const sql = (q: string, p: unknown[] = []) => pool.query(q, p);
  const create = async (title: string) =>
    (await http().post("/incidents").set(as("lecturer")).set("Idempotency-Key", randomUUID()).send(report({ title, description: "Vòi nước rò" })).expect(201)).body.id as string;
  const row = async (id: string) => (await sql("SELECT status, escalation_level, sla_warned_at, sla_deadline, version FROM incidents WHERE id = $1", [id])).rows[0];
  /** Lùi đồng hồ: tạo cách đây `ago` phút, hạn còn `left` phút */
  const shift = (id: string, ago: number, left: number) =>
    sql("UPDATE incidents SET created_at = now() - make_interval(mins => $2), sla_deadline = now() + make_interval(mins => $3) WHERE id = $1", [id, ago, left]);

  it("qua 75% → nhắc một lần; quá hạn → OVERDUE + chuyển cấp bậc 1; quá 2 giờ → bậc 2", async () => {
    const sla = app.get(SlaService);
    const id = await create("SLA đầy đủ");

    await shift(id, 200, 40);
    expect(await sla.run(id)).toBe("warn");
    expect(await sla.run(id)).toBeNull(); // gọi lại không nhắc lần hai
    expect((await row(id)).sla_warned_at).toBeTruthy();

    await shift(id, 245, -5);
    expect(await sla.run(id)).toBe("breach");
    expect(await sla.run(id)).toBeNull();
    const r = await row(id);
    expect(r).toMatchObject({ status: "OVERDUE", escalation_level: 1 });

    const d = await http().get(`/incidents/${id}`).set(as("lecturer")).expect(200);
    expect(d.body.history.at(-1)).toMatchObject({ to: "OVERDUE", actorLabel: "SLA engine" });

    await shift(id, 400, -125);
    expect(await sla.run(id)).toBe("escalate");
    expect((await row(id)).escalation_level).toBe(2);
    expect(await sla.run(id)).toBeNull();

    const types = (await sql("SELECT type FROM outbox_events WHERE aggregate_id = $1 ORDER BY id", [id])).rows.map((x) => x.type);
    expect(types).toEqual(["incident.created", "incident.sla_warning", "incident.status_changed", "incident.escalated"]);
    expect(await count("SELECT count(*) n FROM audit_logs WHERE object_id = $1 AND actor_label = 'SLA engine'", [id])).toBe(3);

    // Từ OVERDUE vẫn phân công lại và xử lý tiếp được
    await http().post(`/incidents/${id}/assign`).set(as("manager")).send({ staffId: "u-ktv2" }).expect(201);
  });

  it("quản lý chuyển cấp thủ công 0 → 1 → 2; bấm lặp không nhảy bậc; quá hạn không hạ bậc (FR-SLA-08)", async () => {
    const sla = app.get(SlaService);
    const id = await create("Chuyển cấp thủ công");
    const esc = (who: Who, body: Record<string, unknown>) => http().post(`/incidents/${id}/escalate`).set(as(who)).send(body);

    await esc("lecturer", { reason: "Ảnh hưởng cả lớp", expectedLevel: 0 }).expect(403);
    await esc("manager", { reason: "gấp", expectedLevel: 0 }).expect(400);
    const r1 = await esc("manager", { reason: "Ảnh hưởng buổi bảo vệ đồ án", expectedLevel: 0 }).expect(200);
    expect(r1.body.escalationLevel).toBe(1);
    await esc("manager", { reason: "Ảnh hưởng buổi bảo vệ đồ án", expectedLevel: 0 }).expect(200); // gửi lại → không đổi
    expect((await row(id)).escalation_level).toBe(1);

    await esc("manager", { reason: "Trưởng tổ chưa xử lý được", expectedLevel: 1 }).expect(200);
    expect((await row(id)).escalation_level).toBe(2);
    expect((await esc("manager", { reason: "Thêm lần nữa", expectedLevel: 2 }).expect(409)).body.code).toBe("MAX_ESCALATION");
    await sql("UPDATE incidents SET escalation_level = 0 WHERE id = $1", [id]);
    expect((await esc("manager", { reason: "Bậc đã bị đặt lại", expectedLevel: 1 }).expect(409)).body.code).toBe("ESCALATION_CHANGED");
    await sql("UPDATE incidents SET escalation_level = 2 WHERE id = $1", [id]);

    await shift(id, 245, -5);
    expect(await sla.run(id)).toBe("breach");
    expect(await row(id)).toMatchObject({ status: "OVERDUE", escalation_level: 2 });
    await shift(id, 400, -125);
    expect(await sla.run(id)).toBeNull(); // đã ở bậc 2, không chuyển thêm

    const ev = await sql("SELECT payload FROM outbox_events WHERE aggregate_id = $1 AND type = 'incident.escalated' ORDER BY id", [id]);
    expect(ev.rows.map((x) => x.payload.escalationLevel)).toEqual([1, 2]);
    expect(ev.rows[0].payload).toMatchObject({ manual: true, reason: "Ảnh hưởng buổi bảo vệ đồ án", by: "Phòng Quản trị" });
    expect(await count("SELECT count(*) n FROM audit_logs WHERE object_id = $1 AND action = 'incident.escalate'", [id])).toBe(2);
    const d = await http().get(`/incidents/${id}`).set(as("lecturer")).expect(200);
    expect(d.body.messages.some((m: { text: string }) => m.text.includes("chuyển cấp bậc 1 (trưởng tổ): Ảnh hưởng buổi bảo vệ đồ án"))).toBe(true);
  });

  it("vòng quét đối soát bắt được mọi sự cố đã đến hạn, chạy lại không làm gì thêm", async () => {
    const sla = app.get(SlaService);
    const a = await create("Quét A");
    const b = await create("Quét B");
    await shift(a, 300, -1);
    await shift(b, 300, -1);
    const first = await sla.sweep();
    expect(first.breach).toBeGreaterThanOrEqual(2);
    expect((await row(a)).status).toBe("OVERDUE");
    expect((await sla.sweep()).breach).toBe(0);
  });

  it("tạm hoãn dừng đồng hồ: không quá hạn khi ON_HOLD, tiếp tục thì hạn lùi đúng thời gian đã dừng", async () => {
    const sla = app.get(SlaService);
    const id = await create("Chờ linh kiện");
    await http().post(`/incidents/${id}/assign`).set(as("manager")).send({ staffId: "u-ktv2" }).expect(201);
    await http().patch(`/incidents/${id}/status`).set(as("techWater")).send({ to: "ACCEPTED" }).expect(200);
    await http().patch(`/incidents/${id}/status`).set(as("techWater")).send({ to: "IN_PROGRESS", presence: QR_P302 }).expect(200);
    await http().patch(`/incidents/${id}/status`).set(as("techWater")).send({ to: "ON_HOLD", note: "Chờ linh kiện thay thế" }).expect(200);

    await shift(id, 300, -10); // đã quá hạn trên giấy nhưng đang tạm hoãn
    expect(await sla.run(id)).toBeNull();

    await sql("UPDATE incidents SET sla_paused_at = now() - interval '30 minutes' WHERE id = $1", [id]);
    const before = new Date((await row(id)).sla_deadline).getTime();
    await http().patch(`/incidents/${id}/status`).set(as("techWater")).send({ to: "IN_PROGRESS", presence: QR_P302 }).expect(200);
    const after = new Date((await row(id)).sla_deadline).getTime();
    expect(Math.round((after - before) / 60_000)).toBe(30); // hạn mới = cũ + 30 phút → còn 20 phút
    expect(await sla.run(id)).toBe("warn"); // chưa quá hạn, chỉ tới mốc nhắc
    expect((await row(id)).status).toBe("IN_PROGRESS");
  });

  it("BullMQ: job trễ chạy đúng hạn, đặt lịch lặp không tạo job trùng", async () => {
    const scheduler = app.get(SlaScheduler);
    expect(scheduler.mode).toBe("bullmq");
    const id = await create("Hẹn giờ BullMQ");
    await sql("UPDATE incidents SET created_at = now() - interval '10 minutes', sla_deadline = now() + interval '1500 milliseconds' WHERE id = $1", [id]);
    const now = Date.now();
    expect(await scheduler.schedule(id, now)).toBe(3);
    await scheduler.schedule(id, now); // lặp lại: cùng jobId, BullMQ bỏ qua

    const deadline = Date.now() + 8_000;
    while ((await row(id)).status !== "OVERDUE" && Date.now() < deadline) await new Promise((r) => setTimeout(r, 200));
    expect((await row(id)).status).toBe("OVERDUE");
    expect(await count("SELECT count(*) n FROM outbox_events WHERE aggregate_id = $1 AND type = 'incident.status_changed'", [id])).toBe(1);
    expect(await count("SELECT count(*) n FROM outbox_events WHERE aggregate_id = $1 AND type = 'incident.sla_warning'", [id])).toBe(1);
  });
});

describe("Thông báo & cảnh báo khẩn", () => {
  const emergency = { kind: "EMERGENCY", level: "CRITICAL", area: "Xưởng điêu khắc 1 & 2 · Tầng 1", title: "Phát hiện khói tại Xưởng điêu khắc 2", body: "Di chuyển theo lối thoát hiểm gần nhất, không dùng thang máy." };

  it("cảnh báo khẩn bắt buộc xác nhận, chỉ quản lý phát được, gửi lại cùng khoá không phát trùng", async () => {
    await http().post("/alerts").set(as("manager")).set("Idempotency-Key", randomUUID()).send(emergency).expect(400);
    await http().post("/alerts").set(as("student")).set("Idempotency-Key", randomUUID()).send({ ...emergency, confirm: true }).expect(403);
    const key = randomUUID();
    const a = await http().post("/alerts").set(as("manager")).set("Idempotency-Key", key).send({ ...emergency, confirm: true }).expect(201);
    expect(a.body.alert).toMatchObject({ confirmedBy: "u-ql1", requireAck: true });
    const again = await http().post("/alerts").set(as("manager")).set("Idempotency-Key", key).send({ ...emergency, confirm: true }).expect(200);
    expect(again.body).toMatchObject({ id: a.body.id, duplicate: true });
    expect(await count("SELECT count(*) n FROM outbox_events WHERE aggregate_id = $1 AND type = 'alert.emergency' AND payload->>'broadcast' = 'true'", [a.body.id])).toBe(1);
  });

  it("mức Nghiêm trọng (CRITICAL) ở loại khác cũng là cảnh báo khẩn: bắt buộc xác nhận, phát alert.emergency, yêu cầu báo an toàn (D43)", async () => {
    const campus = { kind: "CAMPUS", level: "CRITICAL", area: "Toàn trường", title: "Cháy khu nhà chính", body: "Sơ tán theo lối thoát hiểm gần nhất." };
    await http().post("/alerts").set(as("manager")).set("Idempotency-Key", randomUUID()).send(campus).expect(400);
    const a = await http().post("/alerts").set(as("manager")).set("Idempotency-Key", randomUUID()).send({ ...campus, confirm: true }).expect(201);
    expect(a.body.alert).toMatchObject({ kind: "CAMPUS", confirmedBy: "u-ql1", requireAck: true });
    expect(await count("SELECT count(*) n FROM outbox_events WHERE aggregate_id = $1 AND type = 'alert.emergency'", [a.body.id])).toBe(1);
    // Mức Cảnh báo / Thông tin vẫn là thông báo thường: không cần xác nhận, phát alert.sent
    const warn = await http().post("/alerts").set(as("manager")).set("Idempotency-Key", randomUUID()).send({ ...campus, level: "WARNING" }).expect(201);
    expect(warn.body.alert).toMatchObject({ confirmedBy: null });
    expect(await count("SELECT count(*) n FROM outbox_events WHERE aggregate_id = $1 AND type = 'alert.sent'", [warn.body.id])).toBe(1);
    await http().post(`/alerts/${a.body.id}/resolve`).set(as("manager")).expect(200);
  });

  it("mọi người nhận qua Socket.IO; báo an toàn / cần hỗ trợ được thống kê; kết thúc cảnh báo", async () => {
    await relay.tick(1000);
    const s = io(url, { auth: { token: tokens.techWater }, transports: ["websocket"], forceNew: true });
    await new Promise((r) => s.once("ready", r));
    const got: OutgoingEvent[] = [];
    s.on("event", (e: OutgoingEvent) => got.push(e));

    const a = await http().post("/alerts").set(as("manager")).set("Idempotency-Key", randomUUID()).send({ ...emergency, confirm: true }).expect(201);
    await relay.tick();
    await new Promise((r) => setTimeout(r, 200));
    expect(got.map((e) => e.type)).toContain("alert.emergency");
    s.close();

    const list = await http().get("/alerts").set(as("student")).expect(200);
    expect(list.body[0]).toMatchObject({ id: a.body.id, myAck: null });

    await http().post(`/alerts/${a.body.id}/ack`).set(as("student")).send({ status: "SAFE" }).expect(200);
    const seen = await http().post(`/alerts/${a.body.id}/ack`).set(as("student")).send({ status: "SEEN" }).expect(200);
    expect(seen.body.status).toBe("SAFE"); // "đã xem" không xoá "an toàn"
    await http().post(`/alerts/${a.body.id}/ack`).set(as("lecturer")).send({ status: "HELP" }).expect(200);
    await http().post(`/alerts/${a.body.id}/ack`).set(as("techAv")).send({ status: "SEEN" }).expect(200);

    const st = await http().get(`/alerts/${a.body.id}/stats`).set(as("manager")).expect(200);
    expect(st.body).toMatchObject({ seen: 3, safe: 1, help: 1 });
    await http().get(`/alerts/${a.body.id}/stats`).set(as("student")).expect(403);

    await http().post(`/alerts/${a.body.id}/resolve`).set(as("manager")).expect(200);
    await http().post(`/alerts/${a.body.id}/resolve`).set(as("manager")).expect(409);
  });
});

describe("Thông báo theo đối tượng (FR-ALERT-06)", () => {
  const post = (body: Record<string, unknown>) => http().post("/alerts").set(as("manager")).set("Idempotency-Key", randomUUID()).send({ level: "INFO", title: "Thông báo thử", body: "Nội dung thông báo thử", ...body });
  const sees = async (who: Who, id: string) => (await http().get("/alerts").set(as(who)).expect(200)).body.some((a: { id: string }) => a.id === id);

  it("theo lớp / khoa / cá nhân: chỉ đúng người nhận, số người nhận đúng, người khác không thấy và không phản hồi được", async () => {
    await post({ kind: "CLASS", area: "Lớp 23KT2" }).expect(400); // thiếu tiêu chí
    const cls = await post({ kind: "CLASS", area: "Lớp 23KT2", target: { unit: "23KT2" } }).expect(201);
    expect(cls.body.alert.recipients).toBe(2); // SV lớp 23KT2 + quản lý
    expect(await sees("student", cls.body.id)).toBe(true);
    expect(await sees("lecturer", cls.body.id)).toBe(false);
    await http().post(`/alerts/${cls.body.id}/ack`).set(as("lecturer")).send({ status: "SEEN" }).expect(404);

    const fac = await post({ kind: "FACULTY", area: "Khoa Kiến trúc", target: { unit: "Khoa Kiến trúc" } }).expect(201);
    expect(fac.body.alert.recipients).toBe(3); // SV + GV khoa Kiến trúc + quản lý
    expect(await sees("lecturer", fac.body.id)).toBe(true);
    expect(await sees("techAv", fac.body.id)).toBe(false);

    const one = await post({ kind: "PERSONAL", area: "Cá nhân", target: { userId: "u-ktv2" } }).expect(201);
    expect(await sees("techWater", one.body.id)).toBe(true);
    expect(await sees("techAv", one.body.id)).toBe(false);
    await post({ kind: "PERSONAL", area: "Cá nhân", target: { userId: "u-khong-co" } }).expect(422);
  });

  it("theo khu vực: người có hoạt động gần đây ở khu vực + KTV trong ca phụ trách tầng; xem trước đúng số người nhận; realtime chỉ tới người nhận", async () => {
    // GV báo sự cố ở Xưởng điêu khắc 1 → có mặt trong khu xưởng
    await http().post("/incidents").set(as("lecturer")).set("Idempotency-Key", randomUUID()).send(report({ roomCode: "Xưởng điêu khắc 1", title: "Máy cắt xốp kẹt", description: "Máy cắt xốp bị kẹt dây" })).expect(201);
    const pv = await http().get("/alerts/audience").query({ kind: "AREA", zone: "WORKSHOP" }).set(as("manager")).expect(200);
    await http().get("/alerts/audience").query({ kind: "AREA", zone: "WORKSHOP" }).set(as("student")).expect(403);

    await relay.tick(1000);
    const sStudent = io(url, { auth: { token: tokens.student }, transports: ["websocket"], forceNew: true });
    const sLecturer = io(url, { auth: { token: tokens.lecturer }, transports: ["websocket"], forceNew: true });
    await Promise.all([new Promise((r) => sStudent.once("ready", r)), new Promise((r) => sLecturer.once("ready", r))]);
    const got: Record<string, string[]> = { student: [], lecturer: [] };
    sStudent.on("event", (e: OutgoingEvent) => got.student.push(e.type));
    sLecturer.on("event", (e: OutgoingEvent) => got.lecturer.push(e.type));

    const a = await post({ kind: "AREA", area: "Xưởng điêu khắc 1 & 2 · Tầng 1", target: { zone: "WORKSHOP" } }).expect(201);
    expect(a.body.alert.recipients).toBe(pv.body.recipients);
    expect(a.body.alert.audienceIds).toContain("u-gv1");
    expect(a.body.alert.audienceIds).not.toContain("u-sv1");
    await relay.tick();
    await new Promise((r) => setTimeout(r, 200));
    expect(got.lecturer).toContain("alert.sent");
    expect(got.student).not.toContain("alert.sent");
    sStudent.close();
    sLecturer.close();

    // Toàn bộ toà nhà → mọi người (broadcast)
    const all = await post({ kind: "AREA", area: "Toà nhà chính", target: { zone: "MAIN" } }).expect(201);
    expect(all.body.alert.audienceIds).toBeNull();
    expect(await sees("student", all.body.id)).toBe(true);
  });
});

describe("Quản trị: dashboard, nhật ký, SLA, tài khoản", () => {
  it("chỉ quản lý được xem", async () => {
    for (const path of ["/stats", "/audit-logs", "/sla-policies", "/categories", "/users"]) await http().get(path).set(as("student")).expect(403);
  });

  it("dashboard đếm từ dữ liệu thật, chia theo khu vực", async () => {
    const r = await http().get("/stats?range=30d").set(as("manager")).expect(200);
    expect(r.body.total).toBeGreaterThanOrEqual(14);
    expect(r.body.closed).toBeGreaterThanOrEqual(6);
    expect(r.body.areas["Khối 1"]).toBeGreaterThan(0);
    expect(r.body.rating).toBeGreaterThan(4);
    await http().get("/stats?range=1y").set(as("manager")).expect(400);
  });

  it("chỉ số vận hành (FR-ADM-07): giai đoạn, SLA, tải KTV từ lịch sử trạng thái thật", async () => {
    await http().get("/stats/operations").set(as("student")).expect(403);
    await http().get("/stats/operations?range=1y").set(as("manager")).expect(400);
    const r = await http().get("/stats/operations?range=30d").set(as("manager")).expect(200);
    expect(r.body.range).toBe("30d");
    expect(r.body.resolved).toBeGreaterThanOrEqual(5);
    expect(r.body.resolveHours.median).toBeGreaterThan(0);
    expect(r.body.stages.map((s: { stage: string }) => s.stage)).toEqual(["DISPATCH", "ACCEPT", "TRAVEL", "REPAIR", "HOLD", "CONFIRM"]);
    expect(r.body.sla.rate).toBeGreaterThanOrEqual(0);
    expect(r.body.sla.byPriority).toHaveProperty("EMERGENCY");
    // KTV có tên, sắp theo số sự cố giảm dần
    const techs: { name: string; incidents: number }[] = r.body.load.technicians;
    expect(techs.length).toBeGreaterThan(0);
    expect(techs[0].name).not.toMatch(/^u-|^s-/);
    expect(techs.map((t) => t.incidents)).toEqual([...techs.map((t) => t.incidents)].sort((a, b) => b - a));
    expect(r.body.prev).toHaveProperty("slaRate");
  });

  it("nhật ký tìm được theo mã; chuỗi domain event của một sự cố", async () => {
    const r = await http().get("/audit-logs?q=SC-0128").set(as("manager")).expect(200);
    expect(r.body.length).toBeGreaterThan(0);
    expect(r.body.every((x: { objectId: string; diff: unknown }) => x.objectId === "SC-0128" || JSON.stringify(x.diff).includes("SC-0128"))).toBe(true);
    const e = await http().get("/audit-logs/events?aggregateId=SC-0128").set(as("manager")).expect(200);
    expect(e.body.events.map((x: { type: string }) => x.type)).toContain("incident.status_changed");
    const latest = await http().get("/audit-logs/events").set(as("manager")).expect(200);
    expect(latest.body.aggregateId).toMatch(/^SC-/);
  });

  it("sửa SLA có hiệu lực cho sự cố mới và được ghi nhật ký", async () => {
    const cur = Object.fromEntries((await http().get("/sla-policies").set(as("manager")).expect(200)).body.map((p: { priority: string; minutes: number }) => [p.priority, p.minutes]));
    await http().put("/sla-policies").set(as("manager")).send({ ...cur, LOW: 5 }).expect(400); // dưới 15 phút
    await http().put("/sla-policies").set(as("manager")).send({ ...cur, MEDIUM: 120 }).expect(200);
    const created = await http().post("/incidents").set(as("lecturer")).set("Idempotency-Key", randomUUID()).send(report({ title: "Bàn ghế lung lay", description: "Bàn ghế lung lay", categoryHint: "FACILITY" })).expect(201);
    const i = created.body.incident;
    if (i.priority === "MEDIUM") expect(Math.round((Date.parse(i.slaDeadline) - Date.parse(i.createdAt)) / 60_000)).toBe(120);
    expect(await count("SELECT count(*) n FROM audit_logs WHERE action = 'sla.update'")).toBe(1);
    await http().put("/sla-policies").set(as("manager")).send(cur).expect(200);
  });

  it("sửa từ khoá danh mục: chuẩn hoá, ghi nhật ký, luật dự phòng dùng ngay (FR-ADM-05)", async () => {
    await http().patch("/categories/FACILITY").set(as("student")).send({ keywords: ["rèm"] }).expect(403);
    await http().patch("/categories/NOPE").set(as("manager")).send({ keywords: ["rèm"] }).expect(400);
    await http().patch("/categories/FACILITY").set(as("manager")).send({}).expect(400);
    await http().patch("/categories/FACILITY").set(as("manager")).send({ keywords: [] }).expect(400);
    const before = (await http().get("/categories").set(as("manager")).expect(200)).body.find((c: { code: string }) => c.code === "FACILITY");
    const r = await http()
      .patch("/categories/FACILITY")
      .set(as("manager"))
      .send({ keywords: [...before.keywords, "  Rèm   Cửa ", "rèm cửa"], defaultPriority: "MEDIUM" })
      .expect(200);
    expect(r.body).toMatchObject({ code: "FACILITY", defaultPriority: "MEDIUM", count30d: expect.any(Number) });
    expect(r.body.keywords.filter((k: string) => k === "rèm cửa")).toHaveLength(1);
    expect(await count("SELECT count(*) n FROM audit_logs WHERE action = 'category.update' AND object_id = 'FACILITY'")).toBe(1);
    expect(await count("SELECT count(*) n FROM outbox_events WHERE type = 'category.updated'")).toBe(1);
    // gửi lại y nguyên → không ghi thêm
    await http().patch("/categories/FACILITY").set(as("manager")).send({ keywords: r.body.keywords, defaultPriority: "MEDIUM" }).expect(200);
    expect(await count("SELECT count(*) n FROM audit_logs WHERE action = 'category.update'")).toBe(1);
    const created = await http().post("/incidents").set(as("lecturer")).set("Idempotency-Key", randomUUID()).send(report({ title: "Rèm cửa rách", description: "Rèm cửa phòng bị rách một mảng lớn" })).expect(201);
    expect(created.body.incident).toMatchObject({ category: "FACILITY", priority: "MEDIUM", aiSource: "RULE_FALLBACK" });
    await http().patch("/categories/FACILITY").set(as("manager")).send({ keywords: before.keywords, defaultPriority: before.defaultPriority }).expect(200);
  });

  it("chế độ giờ làm việc: hạn sự cố mới kéo dài theo lịch, khẩn cấp vẫn 24/7 (FR-SLA-07)", async () => {
    const { addWorkingMinutes } = await import("../src/domain/sla.js");
    const { slaCalendar } = await import("../src/db/settings.js");
    await http().put("/sla-settings").set(as("student")).send({ businessHours: true }).expect(403);
    expect((await http().get("/sla-settings").set(as("manager")).expect(200)).body).toMatchObject({ businessHours: false, window: { start: 420, end: 1260 }, closedWeekdays: [0] });
    const on = await http().put("/sla-settings").set(as("manager")).send({ businessHours: true }).expect(200);
    expect(on.body.businessHours).toBe(true);
    await http().put("/sla-settings").set(as("manager")).send({ businessHours: true }).expect(200); // không đổi → không ghi
    expect(await count("SELECT count(*) n FROM audit_logs WHERE action = 'sla.update' AND object_id = 'SLA_MODE'")).toBe(1);

    const low = (await http().post("/incidents").set(as("lecturer")).set("Idempotency-Key", randomUUID()).send(report({ roomCode: "P.501", title: "Ghế gãy", description: "Ghế cuối lớp bị gãy chân" })).expect(201)).body.incident;
    const minutes = Number((await pool.query("SELECT minutes FROM sla_policies WHERE priority = $1", [low.priority])).rows[0].minutes);
    const expected = addWorkingMinutes(new Date(low.createdAt), minutes, slaCalendar()).getTime();
    expect(Math.abs(Date.parse(low.slaDeadline) - expected)).toBeLessThan(5_000);
    expect(Date.parse(low.slaDeadline) - Date.parse(low.createdAt)).toBeGreaterThan(minutes * 60_000);

    const fire = (await http().post("/incidents").set(as("lecturer")).set("Idempotency-Key", randomUUID()).send(report({ roomCode: "P.503", title: "Có khói", description: "Có khói và mùi khét từ ổ điện" })).expect(201)).body.incident;
    expect(fire.priority).toBe("EMERGENCY");
    expect(Math.round((Date.parse(fire.slaDeadline) - Date.parse(fire.createdAt)) / 60_000)).toBe(30);
    await http().put("/sla-settings").set(as("manager")).send({ businessHours: false }).expect(200);
  });

  it("danh sách tài khoản không lộ mật khẩu", async () => {
    const r = await http().get("/users").set(as("manager")).expect(200);
    expect(r.body.length).toBeGreaterThanOrEqual(9);
    expect(JSON.stringify(r.body)).not.toContain("password");
    expect(r.body.find((u: { id: string }) => u.id === "u-ktv1")).toMatchObject({ team: expect.any(String), openTasks: expect.any(Number) });
  });
});

describe("AI phân loại bằng LLM (T14)", () => {
  const sql = (q: string, p: unknown[] = []) => pool.query(q, p);
  const row = async (id: string) =>
    (await sql("SELECT status, category, priority, ai_source, ai_confidence, ai_hint, version, created_at, sla_deadline FROM incidents WHERE id = $1", [id])).rows[0];
  const create = async (title: string, description = "Bản lề cửa sổ kêu to") =>
    (await http().post("/incidents").set(as("student")).set("Idempotency-Key", randomUUID()).send(report({ title, description })).expect(201)).body.id as string;
  const llm = (reply: () => Promise<string> | string): LlmClient => ({ label: "fake/e2e", complete: async () => reply() });
  const EMERGENCY_ANSWER = JSON.stringify({ category: "SAFETY", priority: "EMERGENCY", confidence: 0.88, note: "Có khói – nguy cơ cháy.", hint: "Ngắt điện khu vực" });
  let classifier: AiClassifier;
  let ai: AiService;

  beforeAll(() => {
    classifier = app.get(AiClassifier);
    ai = app.get(AiService);
  });
  afterEach(() => classifier.useClient(null));

  it("không cấu hình AI_PROVIDER: POST /incidents vẫn chạy bằng luật, job AI bỏ qua", async () => {
    expect(classifier.enabled).toBe(false);
    const id = await create("Không có key");
    expect((await row(id)).ai_source).toBe("RULE_FALLBACK");
    expect(await ai.run(id)).toBe("skipped");
    const h = await http().get("/health").expect(200);
    expect(h.body.ai).toEqual({ provider: "off", mode: "off" });
  });

  it("LLM trả đúng: đổi phân loại, tính lại hạn SLA theo mức mới, phát incident.classified, ghi audit ai.classify", async () => {
    const id = await create("Cửa sổ kêu");
    const before = await row(id);
    classifier.useClient(llm(() => EMERGENCY_ANSWER));
    expect(await ai.run(id)).toBe("applied");

    const after = await row(id);
    expect(after).toMatchObject({ category: "SAFETY", priority: "EMERGENCY", ai_source: "LLM", ai_confidence: 0.88, ai_hint: "Ngắt điện khu vực", version: before.version + 1 });
    expect(Math.round((after.sla_deadline.getTime() - after.created_at.getTime()) / 60_000)).toBe(30);

    const ev = (await sql("SELECT payload FROM outbox_events WHERE aggregate_id = $1 AND type = 'incident.classified'", [id])).rows;
    expect(ev).toHaveLength(1);
    expect(ev[0].payload).toMatchObject({ priority: "EMERGENCY", previous: { priority: before.priority }, aiSource: "LLM" });
    const audit = (await sql("SELECT actor_label, diff FROM audit_logs WHERE object_id = $1 AND action = 'ai.classify'", [id])).rows;
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ actor_label: "AI phân loại", diff: { applied: true, source: "LLM", model: "fake/e2e", priority: [before.priority, "EMERGENCY"] } });

    // Người báo/quản lý thấy nguồn LLM và tin hệ thống
    const d = await http().get(`/incidents/${id}`).set(as("manager")).expect(200);
    expect(d.body).toMatchObject({ aiSource: "LLM", priority: "EMERGENCY" });
    expect(JSON.stringify(d.body)).toContain("AI phân loại lại");

    // Đã phân loại bằng LLM: chạy lại (job lặp) không làm gì
    expect(await ai.run(id)).toBe("skipped");
  });

  it("LLM lỗi / quá giờ / JSON sai: giữ phân loại theo luật, audit ghi lý do, không phát sự kiện", async () => {
    const cases: [string, LlmClient][] = [
      ["lỗi", llm(() => Promise.reject(new Error("Gemini HTTP 503: unavailable")))],
      ["JSON sai", llm(() => '{"category":"SAFETY"}')],
    ];
    for (const [name, client] of cases) {
      const id = await create(`AI ${name}`);
      const before = await row(id);
      classifier.useClient(client);
      expect(await ai.run(id)).toBe("fallback");
      expect(await row(id)).toMatchObject({ ai_source: "RULE_FALLBACK", priority: before.priority, version: before.version });
      const [a] = (await sql("SELECT diff FROM audit_logs WHERE object_id = $1 AND action = 'ai.classify'", [id])).rows;
      expect(a.diff).toMatchObject({ applied: false, source: "RULE_FALLBACK" });
      expect(a.diff.error).toBeTruthy();
      expect(await count("SELECT count(*) n FROM outbox_events WHERE aggregate_id = $1 AND type = 'incident.classified'", [id])).toBe(0);
    }
  });

  it("quản lý phân công trong lúc AI đang phân tích → không ghi đè (stale)", async () => {
    const id = await create("Phân công giữa chừng");
    classifier.useClient(
      llm(async () => {
        await http().post(`/incidents/${id}/assign`).set(as("manager")).send({ staffId: "u-ktv2" }).expect(201);
        return EMERGENCY_ANSWER;
      }),
    );
    expect(await ai.run(id)).toBe("stale");
    expect(await row(id)).toMatchObject({ status: "ASSIGNED", ai_source: "RULE_FALLBACK" });
    const [a] = (await sql("SELECT diff FROM audit_logs WHERE object_id = $1 AND action = 'ai.classify'", [id])).rows;
    expect(a.diff).toMatchObject({ applied: false, suggested: { priority: "EMERGENCY" } });
  });

  it("hướng sự kiện: incident.created phát qua outbox → AI phân loại nền → incident.classified", async () => {
    await relay.tick(1000); // xả sự kiện của các test trước khi bật AI
    classifier.useClient(llm(() => EMERGENCY_ANSWER));
    const id = await create("Khói ở hành lang", "Có khói bốc ra từ tủ điện hành lang");
    expect((await row(id)).ai_source).toBe("RULE_FALLBACK"); // POST trả ngay, chưa chờ LLM
    expect(await relay.tick()).toBe(1);
    const deadline = Date.now() + 5_000;
    while ((await row(id)).ai_source !== "LLM" && Date.now() < deadline) await new Promise((r) => setTimeout(r, 50));
    expect((await row(id)).ai_source).toBe("LLM");
    expect(await relay.tick()).toBe(1); // incident.classified
    const types = (await sql("SELECT type FROM outbox_events WHERE aggregate_id = $1 ORDER BY id", [id])).rows.map((x) => x.type);
    expect(types).toEqual(["incident.created", "incident.classified"]);
  });

  it("GET /ai/insights: chỉ quản lý; có phân tích báo cáo khẩn mới nhất từ dữ liệu thật", async () => {
    await http().get("/ai/insights").set(as("student")).expect(403);
    const r = await http().get("/ai/insights").set(as("manager")).expect(200);
    expect(Array.isArray(r.body.suggestions)).toBe(true);
    for (const s of r.body.suggestions) expect(s).toMatchObject({ kind: expect.any(String), text: expect.any(String) });
    expect(r.body.emergency).toMatchObject({ id: expect.stringMatching(/^SC-/), source: expect.any(String), related: expect.any(Number) });
  });
});

describe("Duyệt phân loại (FR-AI-04)", () => {
  const sql = (q: string, p: unknown[] = []) => pool.query(q, p);
  const row = async (id: string) =>
    (
      await sql(
        "SELECT status, category, priority, ai_source, ai_confidence, ai_note, version, escalation_level, sla_deadline, sla_warned_at, classification_reviewed_at, classification_reviewed_by FROM incidents WHERE id = $1",
        [id],
      )
    ).rows[0];
  const ref = async (id: string) => {
    const r = await row(id);
    return { category: r.category, priority: r.priority, aiSource: r.ai_source };
  };
  const create = async (title: string) =>
    (await http().post("/incidents").set(as("student")).set("Idempotency-Key", randomUUID()).send(report({ title, description: "Vòi nước rò rỉ" })).expect(201)).body.id as string;
  const events = async (id: string, type: string) => count("SELECT count(*) n FROM outbox_events WHERE aggregate_id = $1 AND type = $2", [id, type]);
  const audits = async (id: string, action: string) => count("SELECT count(*) n FROM audit_logs WHERE object_id = $1 AND action = $2", [id, action]);
  const confirm = (id: string, expected: unknown) => http().post(`/incidents/${id}/classification/confirm`).set(as("manager")).send({ expected });
  const patch = (id: string, body: Record<string, unknown>) => http().patch(`/incidents/${id}/classification`).set(as("manager")).send(body);
  /** Đặt mức ưu tiên + đồng hồ: tạo cách đây `ago` phút, hạn còn `left` phút */
  const setSla = (id: string, priority: string, ago: number, left: number, warned = false) =>
    sql(
      `UPDATE incidents SET priority = $2, created_at = now() - make_interval(mins => $3), sla_deadline = now() + make_interval(mins => $4),
       sla_warned_at = ${warned ? "now()" : "NULL"} WHERE id = $1`,
      [id, priority, ago, left],
    );

  afterEach(() => app.get(AiClassifier).useClient(null));

  it("chỉ quản lý được duyệt; dữ liệu sai → 400", async () => {
    const id = await create("Quyền duyệt");
    await http().post(`/incidents/${id}/classification/confirm`).set(as("student")).send({ expected: await ref(id) }).expect(403);
    await patch(id, { category: "XYZ", priority: "LOW", expected: await ref(id) }).expect(400);
    await confirm(id, { category: "WATER" }).expect(400);
  });

  it("chấp nhận: ghi người duyệt, gọi lặp không ghi thêm, AI không ghi đè nữa", async () => {
    const id = await create("Chấp nhận phân loại");
    const before = await row(id);
    const r = await confirm(id, await ref(id)).expect(200);
    expect(r.body.classificationReviewedBy).toBe("Phòng Quản trị");
    const after = await row(id);
    expect(after.classification_reviewed_at).toBeTruthy();
    expect(after.classification_reviewed_by).toBeTruthy();
    expect(after.version).toBe(before.version); // phân loại không đổi → không tăng version

    await confirm(id, await ref(id)).expect(200);
    expect(await events(id, "incident.classification_confirmed")).toBe(1);
    expect(await audits(id, "incident.classification_confirm")).toBe(1);

    app.get(AiClassifier).useClient({ label: "fake/e2e", complete: async () => JSON.stringify({ category: "SAFETY", priority: "EMERGENCY", confidence: 0.9, note: "x", hint: "" }) });
    expect(await app.get(AiService).run(id)).toBe("skipped");
    expect((await row(id)).ai_source).toBe("RULE_FALLBACK");
  });

  it("KTV đổi trạng thái (version tăng) nhưng phân loại giữ nguyên → vẫn chấp nhận được", async () => {
    const id = await create("Version đổi do KTV");
    const seen = await ref(id);
    await http().post(`/incidents/${id}/assign`).set(as("manager")).send({ staffId: "u-ktv2" }).expect(201);
    await http().patch(`/incidents/${id}/status`).set(as("techWater")).send({ to: "ACCEPTED" }).expect(200);
    await confirm(id, seen).expect(200);
  });

  it("AI vừa phân loại lại khác bản quản lý đang thấy → 409 CLASSIFICATION_CHANGED", async () => {
    const id = await create("AI đổi giữa chừng");
    const seen = await ref(id);
    app.get(AiClassifier).useClient({ label: "fake/e2e", complete: async () => JSON.stringify({ category: "SAFETY", priority: "EMERGENCY", confidence: 0.9, note: "Khói", hint: "" }) });
    expect(await app.get(AiService).run(id)).toBe("applied");
    const r = await confirm(id, seen).expect(409);
    expect(r.body.code).toBe("CLASSIFICATION_CHANGED");
    const p = await patch(id, { category: "WATER", priority: "LOW", expected: seen }).expect(409);
    expect(p.body.code).toBe("CLASSIFICATION_CHANGED");
    expect((await row(id)).classification_reviewed_at).toBeNull();
  });

  it("sửa tay: nguồn MANUAL, tin hệ thống, outbox incident.reclassified, audit incident.reclassify", async () => {
    const id = await create("Sửa tay");
    await setSla(id, "MEDIUM", 60, 1380);
    const before = await row(id);
    const r = await patch(id, { category: "FACILITY", priority: "LOW", expected: await ref(id) }).expect(200);
    expect(r.body.reassignSuggested).toBe(false);
    const after = await row(id);
    expect(after).toMatchObject({ category: "FACILITY", priority: "LOW", ai_source: "MANUAL", ai_confidence: 1, version: before.version + 1 });
    expect(after.ai_note).toMatch(/^Sửa tay bởi .+\. Trước đó: /);
    // MEDIUM 1440 → LOW 4320: hạn lùi đúng 2880 phút
    expect(Math.round((after.sla_deadline.getTime() - before.sla_deadline.getTime()) / 60_000)).toBe(2880);
    expect(await events(id, "incident.reclassified")).toBe(1);
    const [a] = (await sql("SELECT diff FROM audit_logs WHERE object_id = $1 AND action = 'incident.reclassify'", [id])).rows;
    expect(a.diff).toMatchObject({ priority: ["MEDIUM", "LOW"], previousSource: "RULE_FALLBACK" });
    const d = await http().get(`/incidents/${id}`).set(as("student")).expect(200);
    expect(JSON.stringify(d.body.messages)).toContain("sửa phân loại");
  });

  it("nâng mức làm hạn rơi vào quá khứ → 409 SLA_DEADLINE_PAST, đồng ý thì lưu và SLA engine đặt quá hạn", async () => {
    const id = await create("Hạn rơi vào quá khứ");
    await setSla(id, "MEDIUM", 60, 1380); // MEDIUM → EMERGENCY: hạn mới = tạo + 30 phút = 30 phút trước
    const before = await row(id);
    const body = { category: "SAFETY", priority: "EMERGENCY", expected: await ref(id) };
    const r = await patch(id, body).expect(409);
    expect(r.body.code).toBe("SLA_DEADLINE_PAST");
    expect(Date.parse(r.body.slaDeadline)).toBeLessThan(Date.now());
    expect(await row(id)).toMatchObject({ priority: "MEDIUM", version: before.version });
    expect(await events(id, "incident.reclassified")).toBe(0);

    await patch(id, { ...body, acknowledgePastDeadline: true }).expect(200);
    expect(await app.get(SlaService).run(id)).toBe("breach");
    expect((await row(id)).status).toBe("OVERDUE");
  });

  it("hạ mức làm hạn lùi xa hơn → được nhắc 75% lại", async () => {
    const id = await create("Nhắc lại SLA");
    await setSla(id, "HIGH", 200, 40, true);
    expect((await row(id)).sla_warned_at).toBeTruthy();
    await patch(id, { category: "WATER", priority: "LOW", expected: await ref(id) }).expect(200);
    expect((await row(id)).sla_warned_at).toBeNull();
  });

  it("hạ mức khi đang OVERDUE và hạn mới còn ở tương lai → quay về trạng thái trước, xoá bậc chuyển cấp", async () => {
    const id = await create("Thoát quá hạn");
    await http().post(`/incidents/${id}/assign`).set(as("manager")).send({ staffId: "u-ktv2" }).expect(201);
    await setSla(id, "HIGH", 300, -5);
    expect(await app.get(SlaService).run(id)).toBe("breach");
    expect(await row(id)).toMatchObject({ status: "OVERDUE", escalation_level: 1 });

    const r = await patch(id, { category: "FACILITY", priority: "LOW", expected: await ref(id) }).expect(200);
    expect(r.body.reassignSuggested).toBe(true); // đã có KTV, đổi danh mục
    expect(await row(id)).toMatchObject({ status: "ASSIGNED", escalation_level: 0, priority: "LOW" });
    const last = (await sql("SELECT type, payload FROM outbox_events WHERE aggregate_id = $1 AND type = 'incident.status_changed' ORDER BY id DESC LIMIT 1", [id])).rows[0];
    expect(last.payload).toMatchObject({ from: "OVERDUE", to: "ASSIGNED", escalationLevel: 0 });
    const [a] = (await sql("SELECT diff FROM audit_logs WHERE object_id = $1 AND action = 'incident.reclassify'", [id])).rows;
    expect(a.diff).toMatchObject({ status: ["OVERDUE", "ASSIGNED"], escalationLevel: [1, 0] });
    expect(await app.get(SlaService).run(id)).toBeNull(); // hạn mới còn xa
  });

  it("sự cố đã hoàn thành → 409", async () => {
    const [{ id }] = (await sql("SELECT id FROM incidents WHERE status = 'RESOLVED' LIMIT 1")).rows;
    const expected = await ref(id);
    await confirm(id, expected).expect(409);
    await patch(id, { category: "WATER", priority: "LOW", expected }).expect(409);
  });
});

describe("Thiết bị & phòng cố định (FR-ROOM-04)", () => {
  const key = () => randomUUID();
  const create = (body: Record<string, unknown>, k = key(), who: Who = "manager") => http().post("/equipment").set(as(who)).set("Idempotency-Key", k).send(body);
  const patch = (code: string, body: Record<string, unknown>, who: Who = "manager") => http().patch(`/equipment/${code}`).set(as(who)).send(body);
  const outbox = (code: string, type: string) => count("SELECT count(*) AS n FROM outbox_events WHERE aggregate_id = $1 AND type = $2", [code, type]);
  const audit = (code: string, action: string) => count("SELECT count(*) AS n FROM audit_logs WHERE object_id = $1 AND action = $2", [code, action]);

  it("seed đủ phòng theo sơ đồ (135), không có route thêm/sửa phòng", async () => {
    const res = await http().get("/rooms").expect(200);
    expect(res.body).toHaveLength(135);
    expect(res.body.map((r: { code: string }) => r.code)).toEqual(expect.arrayContaining(["P.302", "WC 3.1", "P.803", "Xưởng điêu khắc 2"]));
    await http().post("/rooms").set(as("manager")).send({ code: "P.999" }).expect(404);
    await http().patch("/rooms/P.302").set(as("manager")).send({ capacity: 10 }).expect(404);
  });

  it("chỉ quản lý xem danh sách và ghi; thiếu khoá / dữ liệu sai → 400; phòng không có → 422", async () => {
    await http().get("/equipment").set(as("techAv")).expect(403);
    await create({ roomCode: "P.302", name: "Micro không dây" }, key(), "student").expect(403);
    await http().post("/equipment").set(as("manager")).send({ roomCode: "P.302", name: "Micro" }).expect(400);
    await create({ roomCode: "P.302", name: "M" }).expect(400);
    await create({ roomCode: "P.302", name: "Micro", status: "HONG" }).expect(400);
    await create({ roomCode: "P.999", name: "Micro không dây" }).expect(422);
  });

  it("danh sách kèm số liệu tính từ sự cố thật: số lần hỏng 90 ngày, sự cố đang mở, gợi ý thay thế", async () => {
    const res = await http().get("/equipment?roomCode=P.302").set(as("manager")).expect(200);
    expect(res.body.every((e: { roomCode: string }) => e.roomCode === "P.302")).toBe(true);
    const projector = res.body.find((e: { code: string }) => e.code === "TB-P302-01");
    const real = await count("SELECT count(*) AS n FROM incidents WHERE equipment_code = 'TB-P302-01' AND created_at >= now() - interval '90 days'");
    const open = await count("SELECT count(*) AS n FROM incidents WHERE equipment_code = 'TB-P302-01' AND status <> 'RESOLVED'");
    expect(projector).toMatchObject({ failures90d: real, openIncidents: open, replaceSuggested: real >= 3 });
    expect(projector.failures90d).toBeGreaterThan(0);
    expect(projector.lastIncidentAt).toEqual(expect.any(String));
  });

  it("thêm thiết bị: server sinh mã theo phòng, gửi lại cùng khoá không tạo trùng; outbox + audit", async () => {
    const k = key();
    const a = await create({ roomCode: "P.302", name: "Micro không dây Shure" }, k).expect(201);
    expect(a.body.equipment).toMatchObject({ code: "TB-P302-05", roomCode: "P.302", status: "OK" });
    const again = await create({ roomCode: "P.302", name: "Micro không dây Shure" }, k).expect(200);
    expect(again.body).toMatchObject({ duplicate: true, equipment: { code: "TB-P302-05" } });
    expect(await count("SELECT count(*) AS n FROM equipment WHERE room_code = 'P.302'")).toBe(5);
    expect(await outbox("TB-P302-05", "equipment.created")).toBe(1);
    expect(await audit("TB-P302-05", "equipment.create")).toBe(1);

    const wc = await create({ roomCode: "WC 3.1", name: "Vòi cảm ứng" }).expect(201);
    expect(wc.body.equipment.code).toBe("TB-WC-3-1-01");
    // Trang báo sự cố mở từ QR thiết bị: công khai, có slug phòng
    const pub = await http().get("/equipment/TB-WC-3-1-01").expect(200);
    expect(pub.body).toMatchObject({ code: "TB-WC-3-1-01", roomCode: "WC 3.1", roomSlug: "wc-3-1", failures90d: 0 });
    await http().get("/equipment/TB-KHONG-CO-99").expect(404);
    await http().get("/equipment/abc").expect(400);
  });

  it("10 yêu cầu song song cho cùng phòng (khoá khác nhau) → 10 mã liên tiếp, không trùng", async () => {
    const res = await Promise.all(Array.from({ length: 10 }, (_, i) => create({ roomCode: "P.203", name: `Quạt trần ${i + 1}` })));
    expect(res.every((r) => r.status === 201)).toBe(true);
    const codes = res.map((r) => r.body.equipment.code as string).sort();
    expect(codes).toEqual(Array.from({ length: 10 }, (_, i) => `TB-P203-${String(i + 2).padStart(2, "0")}`));
  });

  it("đổi trạng thái / tên: outbox + audit ghi thay đổi; không đổi gì → không ghi", async () => {
    const before = await outbox("TB-P302-03", "equipment.updated");
    const r = await patch("TB-P302-03", { status: "MAINTENANCE", name: "Loa trợ giảng Aporo", expected: { name: "Loa trợ giảng", status: "OK", roomCode: "P.302" } }).expect(200);
    expect(r.body).toMatchObject({ changed: true, equipment: { status: "MAINTENANCE", name: "Loa trợ giảng Aporo" } });
    expect(await outbox("TB-P302-03", "equipment.updated")).toBe(before + 1);
    const [a] = (await pool.query("SELECT diff, actor_label FROM audit_logs WHERE object_id = 'TB-P302-03' AND action = 'equipment.update' ORDER BY id DESC LIMIT 1")).rows;
    expect(a).toMatchObject({ actor_label: "Phòng Quản trị", diff: { status: ["OK", "MAINTENANCE"], name: ["Loa trợ giảng", "Loa trợ giảng Aporo"] } });

    const same = await patch("TB-P302-03", { status: "MAINTENANCE", expected: { name: "Loa trợ giảng Aporo", status: "MAINTENANCE", roomCode: "P.302" } }).expect(200);
    expect(same.body.changed).toBe(false);
    expect(await outbox("TB-P302-03", "equipment.updated")).toBe(before + 1);
    await patch("TB-P302-03", { expected: { name: "Loa trợ giảng Aporo", status: "MAINTENANCE", roomCode: "P.302" } }).expect(400);
  });

  it("người khác vừa đổi trạng thái → 409 EQUIPMENT_CHANGED, không ghi gì", async () => {
    const r = await patch("TB-P302-04", { status: "BROKEN", expected: { name: "Bộ đèn LED trần (12)", status: "MAINTENANCE", roomCode: "P.302" } }).expect(409);
    expect(r.body.code).toBe("EQUIPMENT_CHANGED");
    expect(await audit("TB-P302-04", "equipment.update")).toBe(0);
    // Người khác vừa đổi tên (trạng thái/phòng giữ nguyên) → vẫn 409, không ghi đè tên mới
    const renamed = await patch("TB-P302-04", { status: "BROKEN", expected: { name: "Bộ đèn LED trần", status: "OK", roomCode: "P.302" } }).expect(409);
    expect(renamed.body.code).toBe("EQUIPMENT_CHANGED");
    expect(await audit("TB-P302-04", "equipment.update")).toBe(0);
  });

  it("đặt 'Hoạt động' khi còn sự cố mở → 409 OPEN_INCIDENTS, xác nhận thì lưu; chuyển phòng khi còn sự cố → 409 MOVE_BLOCKED", async () => {
    // Tự tạo một sự cố mở cho máy chiếu – không phụ thuộc test trước đã đóng sự cố seed hay chưa
    await http().post("/incidents").set(as("student")).set("Idempotency-Key", key()).send(report({ title: "Máy chiếu không lên hình", equipmentCode: "TB-P302-01" })).expect(201);
    const open = (await pool.query("SELECT id FROM incidents WHERE equipment_code = 'TB-P302-01' AND status <> 'RESOLVED' ORDER BY id")).rows.map((r) => r.id);
    const r = await patch("TB-P302-01", { status: "OK", expected: { name: "Máy chiếu Epson EB-X51", status: "BROKEN", roomCode: "P.302" } }).expect(409);
    expect(r.body).toMatchObject({ code: "OPEN_INCIDENTS", incidentIds: open });
    const move = await patch("TB-P302-01", { roomCode: "P.304", expected: { name: "Máy chiếu Epson EB-X51", status: "BROKEN", roomCode: "P.302" } }).expect(409);
    expect(move.body.code).toBe("MOVE_BLOCKED");
    await patch("TB-P302-01", { status: "OK", acknowledgeOpenIncidents: true, expected: { name: "Máy chiếu Epson EB-X51", status: "BROKEN", roomCode: "P.302" } }).expect(200);
    await patch("TB-P302-01", { status: "BROKEN", expected: { name: "Máy chiếu Epson EB-X51", status: "OK", roomCode: "P.302" } }).expect(200);
  });

  it("chuyển phòng giữ nguyên mã (QR đã dán vẫn dùng được); phòng mới hiện thiết bị", async () => {
    await patch("TB-P302-02", { roomCode: "P.999", expected: { name: "Điều hoà Daikin 2 HP", status: "OK", roomCode: "P.302" } }).expect(422);
    await patch("TB-P302-02", { roomCode: "P.304", expected: { name: "Điều hoà Daikin 2 HP", status: "OK", roomCode: "P.302" } }).expect(200);
    const room = await http().get("/rooms/p304").expect(200);
    expect(room.body.equipment.map((e: { code: string }) => e.code)).toContain("TB-P302-02");
    // Mã mới của P.302 vẫn tăng tiếp, không lấy lại số của thiết bị đã chuyển đi
    const next = await create({ roomCode: "P.302", name: "Bảng tương tác" }).expect(201);
    expect(next.body.equipment.code).toBe("TB-P302-06");
  });
});

describe("Gộp báo cáo trùng (FR-REP-07)", () => {
  beforeAll(() => {
    process.env.DEDUPE_WINDOW_MIN = "120";
  });
  afterAll(() => {
    process.env.DEDUPE_WINDOW_MIN = "0";
  });
  const send = (who: Who, body: Record<string, unknown>, key = randomUUID()) => http().post("/incidents").set(as(who)).set("Idempotency-Key", key).send(report(body));

  it("báo lại cùng thiết bị → gộp vào sự cố đang mở, người báo sau theo dõi được, gửi lại cùng khoá không gộp thêm", async () => {
    // Phòng riêng để không lẫn với test khác
    const first = await send("lecturer", { roomCode: "P.305", title: "Máy chiếu không lên hình", description: "Máy chiếu báo lỗi đèn", photos: 1 }).expect(201);
    const id = first.body.id as string;
    expect(first.body.merged).toBe(false);

    const key = randomUUID();
    const dup = await send("student", { roomCode: "P.305", title: "Máy chiếu mất hình", description: "Máy chiếu không chiếu được slide", photos: 2 }, key).expect(200);
    expect(dup.body).toMatchObject({ id, merged: true, duplicate: false });
    expect(dup.body.incident).toMatchObject({ duplicates: 1, photos: 3 });
    const again = await send("student", { roomCode: "P.305", title: "Máy chiếu mất hình", description: "Máy chiếu không chiếu được slide", photos: 2 }, key).expect(200);
    expect(again.body).toMatchObject({ id, duplicate: true, merged: true });
    expect(again.body.incident.duplicates).toBe(1);

    // Người báo sau thấy sự cố trong danh sách, xem chi tiết, nhắn tin; không xác nhận/đánh giá thay người báo
    const list = await http().get("/incidents").set(as("student")).expect(200);
    expect(list.body.some((i: { id: string }) => i.id === id)).toBe(true);
    const d = await http().get(`/incidents/${id}`).set(as("student")).expect(200);
    expect(d.body.messages.some((m: { text: string }) => m.text.startsWith("Gộp báo cáo trùng của"))).toBe(true);
    await http().post(`/incidents/${id}/messages`).set(as("student")).send({ text: "Lớp em cũng bị" }).expect(201);
    await http().post(`/incidents/${id}/rating`).set(as("student")).send({ stars: 5 }).expect(403);

    expect(await count("SELECT count(*) n FROM incidents WHERE room_code = 'P.305'")).toBe(1);
    expect(await count("SELECT count(*) n FROM outbox_events WHERE aggregate_id = $1 AND type = 'incident.duplicate_merged'", [id])).toBe(1);
    expect(await count("SELECT count(*) n FROM audit_logs WHERE object_id = $1 AND action = 'incident.merge_duplicate'", [id])).toBe(1);
  });

  it("khác danh mục, khác thiết bị, sự cố đã báo xong hoặc quá 2 giờ → tạo sự cố mới", async () => {
    const base = await send("lecturer", { roomCode: "P.306", title: "Vòi nước rò rỉ", description: "Vòi nước bồn rửa rò liên tục" }).expect(201);
    // Khác danh mục (điện) → sự cố mới
    await send("student", { roomCode: "P.306", title: "Ổ cắm cháy", description: "Ổ cắm có tia lửa điện" }).expect(201);
    // Quá cửa sổ 2 giờ → sự cố mới
    await pool.query("UPDATE incidents SET created_at = now() - interval '3 hours' WHERE id = $1", [base.body.id]);
    const late = await send("student", { roomCode: "P.306", title: "Vòi nước rò", description: "Vòi nước bồn rửa vẫn rò" }).expect(201);
    expect(late.body.id).not.toBe(base.body.id);
    // Sự cố đang chờ người báo xác nhận → không gộp
    await pool.query("UPDATE incidents SET status = 'AWAITING_CONFIRMATION' WHERE id = $1", [late.body.id]);
    const after = await send("student", { roomCode: "P.306", title: "Vòi nước rò", description: "Vòi nước bồn rửa vẫn rò nước" }).expect(201);
    expect(after.body.merged).toBe(false);
  });

  it("người theo dõi nhận sự kiện realtime của sự cố đã gộp", async () => {
    const first = await send("lecturer", { roomCode: "P.307", title: "Điều hoà không mát", description: "Điều hoà chạy nhưng không mát" }).expect(201);
    await send("student", { roomCode: "P.307", title: "Điều hoà nóng", description: "Điều hoà không mát, phòng rất nóng" }).expect(200);
    const sock: Socket = io(url, { auth: { token: tokens.student }, transports: ["websocket"] });
    await new Promise<void>((r) => sock.once("ready", () => r()));
    const got = new Promise<{ type: string }>((r) => sock.on("event", (e: { type: string; incidentId: string }) => e.incidentId === first.body.id && e.type === "incident.assigned" && r(e)));
    await http().post(`/incidents/${first.body.id}/assign`).set(as("manager")).send({ staffId: "u-ktv2" }).expect(201);
    await relay.tick();
    expect((await got).type).toBe("incident.assigned");
    sock.close();
  });
});

describe("Luồng KTV: quét QR có mặt, báo kết quả, trả việc (FR-LIFE-07, 08)", () => {
  const status = (id: string, who: Who, body: Record<string, unknown>) => http().patch(`/incidents/${id}/status`).set(as(who)).send(body);
  const fresh = async (staffId: "u-ktv1" | "u-ktv2", who: Who) => {
    const id = (await http().post("/incidents").set(as("lecturer")).set("Idempotency-Key", randomUUID()).send(report({ title: "Máy chiếu mờ", description: "Hình mờ" })).expect(201)).body
      .id as string;
    await http().post(`/incidents/${id}/assign`).set(as("manager")).send({ staffId }).expect(201);
    await status(id, who, { to: "ACCEPTED" }).expect(200);
    return id;
  };

  it("bắt đầu xử lý phải quét đúng QR phòng hoặc thiết bị trong phòng; sai thì không ghi gì", async () => {
    const id = await fresh("u-ktv1", "techAv");
    const events = () => count("SELECT count(*) n FROM incident_status_events WHERE incident_id = $1", [id]);
    const before = await events();

    expect((await status(id, "techAv", { to: "IN_PROGRESS" }).expect(422)).body.code).toBe("PRESENCE_REQUIRED");
    expect((await status(id, "techAv", { to: "IN_PROGRESS", presence: { qr: "https://example.com/abc" } }).expect(422)).body.code).toBe("QR_INVALID");
    expect((await status(id, "techAv", { to: "IN_PROGRESS", presence: { qr: "https://dau.edu.vn/r/khong-co" } }).expect(422)).body.code).toBe("QR_INVALID");
    const wrong = await status(id, "techAv", { to: "IN_PROGRESS", presence: { qr: "https://dau.edu.vn/r/p305" } }).expect(422);
    expect(wrong.body).toMatchObject({ code: "WRONG_ROOM", scannedRoom: "P.305" });
    const wrongEq = await status(id, "techAv", { to: "IN_PROGRESS", presence: { qr: "/e/TB-P203-01" } }).expect(422);
    expect(wrongEq.body).toMatchObject({ code: "WRONG_ROOM", scannedRoom: "P.203" });
    expect(await events()).toBe(before);

    // QR thiết bị đang đặt trong P.302 (đường dẫn tương đối, chữ thường) cũng hợp lệ
    await status(id, "techAv", { to: "IN_PROGRESS", presence: { qr: "/e/tb-p302-04" } }).expect(200);
    const d = await http().get(`/incidents/${id}`).set(as("techAv")).expect(200);
    expect(d.body.history.at(-1)).toMatchObject({ to: "IN_PROGRESS", meta: { presence: { via: "equipment", code: "TB-P302-04" } } });
    expect(d.body.messages.at(-1).text).toContain("quét QR thiết bị TB-P302-04");
    const audit = await pool.query("SELECT diff FROM audit_logs WHERE object_id = $1 AND action = 'incident.status_change' ORDER BY id DESC LIMIT 1", [id]);
    expect(audit.rows[0].diff.presence).toEqual({ via: "equipment", code: "TB-P302-04" });
  });

  it("báo đã khắc phục: bắt buộc ghi chú + ≥ 1 ảnh, lưu vật tư; bị trả lại thì báo lần hai", async () => {
    const id = await fresh("u-ktv1", "techAv");
    await status(id, "techAv", { to: "IN_PROGRESS", presence: QR_P302 }).expect(200);

    const noPhoto = await status(id, "techAv", { to: "AWAITING_CONFIRMATION", note: "Đã sửa xong", report: { photos: 0 } }).expect(422);
    expect(noPhoto.body.code).toBe("REPORT_INCOMPLETE");
    await status(id, "techAv", { to: "AWAITING_CONFIRMATION", note: "ok", report: { photos: 1 } }).expect(422);
    await status(id, "techAv", { to: "AWAITING_CONFIRMATION", note: "Đã sửa", report: { photos: 1, materials: [{ name: "", qty: 1 }] } }).expect(400);

    const materials = [
      { name: "Bóng đèn ELPLP97", qty: 1 },
      { name: "Dây HDMI 3 m", qty: 2 },
    ];
    await status(id, "techAv", { to: "AWAITING_CONFIRMATION", note: "Thay bóng đèn, máy chiếu sáng rõ", report: { photos: 2, materials, workMin: 25 } }).expect(200);
    expect(await count("SELECT count(*) n FROM outbox_events WHERE aggregate_id = $1 AND type = 'incident.status_changed' AND payload->>'outcome' = 'FIXED'", [id])).toBe(1);

    // Người báo trả lại không cần QR; KTV quay lại xử lý (không phải bắt đầu từ ACCEPTED/ON_HOLD) rồi báo lần hai
    await status(id, "lecturer", { to: "IN_PROGRESS", note: "Vẫn còn mờ góc trái" }).expect(200);
    await status(id, "techAv", { to: "AWAITING_CONFIRMATION", note: "Chỉnh lại tiêu cự, đã rõ", report: { photos: 1 } }).expect(200);

    const d = await http().get(`/incidents/${id}`).set(as("lecturer")).expect(200);
    expect(d.body.reports).toHaveLength(2);
    expect(d.body.reports[0]).toMatchObject({ outcome: "FIXED", photos: 2, materials, workMin: 25, technicianId: "u-ktv1", technicianName: "Trần Văn B" });
    expect(d.body.reports[1]).toMatchObject({ outcome: "FIXED", photos: 1, materials: [], workMin: null });
    expect(d.body.messages.some((m: { text: string }) => m.text.startsWith("Chưa khắc phục xong"))).toBe(true);
    const audit = await pool.query("SELECT diff FROM audit_logs WHERE object_id = $1 AND diff ? 'report' ORDER BY id LIMIT 1", [id]);
    expect(audit.rows[0].diff.report).toMatchObject({ outcome: "FIXED", photos: 2, workMin: 25 });
  });

  it("tạm hoãn: KTV phải ghi lý do, quản lý thì không; quay lại xử lý phải quét QR lại", async () => {
    const id = await fresh("u-ktv1", "techAv");
    await status(id, "techAv", { to: "IN_PROGRESS", presence: QR_P302 }).expect(200);
    await status(id, "techAv", { to: "ON_HOLD" }).expect(422);
    await status(id, "techAv", { to: "ON_HOLD", note: "Chờ bóng đèn thay thế", report: { materials: [{ name: "Bóng đèn ELPLP97", qty: 1 }] } }).expect(200);
    expect((await status(id, "techAv", { to: "IN_PROGRESS" }).expect(422)).body.code).toBe("PRESENCE_REQUIRED");
    await status(id, "techAv", { to: "IN_PROGRESS", presence: QR_P302 }).expect(200);
    await status(id, "manager", { to: "ON_HOLD" }).expect(200);
    await status(id, "manager", { to: "IN_PROGRESS" }).expect(200); // quản lý không cần QR
    const reports = await pool.query("SELECT outcome FROM work_reports WHERE incident_id = $1", [id]);
    expect(reports.rows).toEqual([{ outcome: "ON_HOLD" }]);
  });

  it("trả việc: chỉ KTV được giao, bắt buộc lý do, bỏ người được giao, điều phối phân công lại được", async () => {
    const id = await fresh("u-ktv2", "techWater");
    await status(id, "manager", { to: "NEW", note: "Không phải tổ này" }).expect(403);
    await status(id, "lecturer", { to: "NEW", note: "Không phải tổ này" }).expect(403);
    expect((await status(id, "techWater", { to: "NEW" }).expect(422)).body.code).toBe("REPORT_INCOMPLETE");

    const r = await status(id, "techWater", { to: "NEW", note: "Lỗi bo mạch máy chiếu – cần tổ AV" }).expect(200);
    expect(r.body).toMatchObject({ status: "NEW", assigneeId: null });
    await http().get(`/incidents/${id}`).set(as("techWater")).expect(404); // không còn trong danh sách của KTV
    const ev = await pool.query("SELECT payload FROM outbox_events WHERE aggregate_id = $1 AND type = 'incident.status_changed' ORDER BY id DESC LIMIT 1", [id]);
    expect(ev.rows[0].payload).toMatchObject({ from: "ACCEPTED", to: "NEW", assigneeId: "u-ktv2", outcome: "RETURNED" });
    expect((await pool.query("SELECT outcome, note FROM work_reports WHERE incident_id = $1", [id])).rows).toEqual([
      { outcome: "RETURNED", note: "Lỗi bo mạch máy chiếu – cần tổ AV" },
    ]);
    const d = await http().get(`/incidents/${id}`).set(as("manager")).expect(200);
    expect(d.body.messages.at(-1).text).toContain("trả việc");

    await http().post(`/incidents/${id}/assign`).set(as("manager")).send({ staffId: "u-ktv1" }).expect(201);
    await status(id, "techAv", { to: "ACCEPTED" }).expect(200);
  });
});

describe("Giới hạn tần suất (NFR-11)", () => {
  beforeAll(() => {
    process.env.RATE_LOGIN_MAX = "3";
    process.env.RATE_INCIDENT_MAX = "2";
  });
  afterAll(() => {
    process.env.RATE_LOGIN_MAX = "100000";
    process.env.RATE_INCIDENT_MAX = "100000";
  });
  const login = (email: string, password: string) => http().post("/auth/login").send({ email, password });

  it("đăng nhập sai liên tiếp → 429 kèm Retry-After, kể cả khi sau đó nhập đúng; email khác không bị ảnh hưởng", async () => {
    const email = "ktv4@dau.edu.vn";
    for (let k = 0; k < 3; k++) expect((await login(email, "sai")).status).toBe(401);
    const blocked = await login(email, "demo1234");
    expect(blocked.status).toBe(429);
    expect(blocked.body).toMatchObject({ code: "RATE_LIMITED", retryAfter: expect.any(Number) });
    expect(Number(blocked.headers["retry-after"])).toBeGreaterThan(0);
    expect(blocked.body.message).toMatch(/thử lại sau \d+ phút/);
    expect((await login("ktv6@dau.edu.vn", "demo1234")).status).toBe(200);
  });

  it("đăng nhập đúng xoá bộ đếm sai", async () => {
    const email = "ktv3@dau.edu.vn";
    for (let k = 0; k < 2; k++) expect((await login(email, "sai")).status).toBe(401);
    expect((await login(email, "demo1234")).status).toBe(200);
    for (let k = 0; k < 2; k++) expect((await login(email, "sai")).status).toBe(401);
    expect((await login(email, "demo1234")).status).toBe(200);
  });

  it("tạo sự cố mới vượt giới hạn → 429; gửi lại cùng Idempotency-Key không bị tính", async () => {
    const token = (await login("ktv5@dau.edu.vn", "demo1234").expect(200)).body.accessToken;
    const send = (key: string, roomCode: string) =>
      http().post("/incidents").set({ authorization: `Bearer ${token}` }).set("Idempotency-Key", key).send(report({ roomCode, title: "Ổ cắm lỏng", description: "Ổ cắm cạnh bảng bị lỏng" }));
    const k1 = randomUUID();
    await send(k1, "P.401").expect(201);
    await send(k1, "P.401").expect(200); // gửi lại – không tính
    await send(randomUUID(), "P.403").expect(201);
    const before = await count("SELECT count(*) n FROM incidents");
    const r = await send(randomUUID(), "P.405");
    expect(r.status).toBe(429);
    expect(r.body.code).toBe("RATE_LIMITED");
    expect(await count("SELECT count(*) n FROM incidents")).toBe(before);
    await http().get("/incidents").set({ authorization: `Bearer ${token}` }).expect(200); // route khác vẫn dùng được
  });
});

describe("Quản lý tài khoản (FR-AUTH-06)", () => {
  const create = (body: Record<string, unknown>, key = randomUUID()) => http().post("/users").set(as("manager")).set("Idempotency-Key", key).send(body);
  const sv = { name: "Trần Thu Hằng", email: "Hang.TT@st.dau.edu.vn", role: "STUDENT", unit: "Lớp 24KT1" };

  it("thêm tài khoản: mật khẩu tạm đăng nhập được, gửi lại cùng khoá không tạo thêm, email trùng → 409", async () => {
    await http().post("/users").set(as("student")).set("Idempotency-Key", randomUUID()).send(sv).expect(403);
    await http().post("/users").set(as("manager")).send(sv).expect(400); // thiếu Idempotency-Key
    const key = randomUUID();
    const r = await create(sv, key).expect(201);
    expect(r.body.user).toMatchObject({ email: "hang.tt@st.dau.edu.vn", role: "STUDENT", active: true });
    expect(r.body.tempPassword).toMatch(/^[\w-]{12}$/);
    expect(JSON.stringify(r.body.user)).not.toContain("password");
    const again = await create(sv, key).expect(200);
    expect(again.body).toMatchObject({ duplicate: true, tempPassword: null, user: { id: r.body.user.id } });
    expect((await create(sv).expect(409)).body.code).toBe("EMAIL_TAKEN");
    await http().post("/auth/login").send({ email: sv.email, password: r.body.tempPassword }).expect(200);
    expect(await count("SELECT count(*) n FROM audit_logs WHERE action = 'user.create'")).toBe(1);
  });

  it("hai yêu cầu song song cùng email → một 201, một 409 (không 500)", async () => {
    const body = { name: "Đặng Văn M", email: "m.dv@st.dau.edu.vn", role: "STUDENT", unit: "Lớp 24KT3" };
    const codes = (await Promise.all([create(body), create(body), create(body)])).map((r) => r.status).sort();
    expect(codes).toEqual([201, 409, 409]);
  });

  it("KTV mới cần chuyên môn + tầng, có hồ sơ điều phối (chưa vào ca)", async () => {
    const ktv = { name: "Lý Văn H", email: "h.lv@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ điện" };
    await create(ktv).expect(400);
    const r = await create({ ...ktv, technician: { skill: "ELECTRIC", floor: 4 } }).expect(201);
    expect(r.body.user.team).toBe("Tổ điện");
    const { rows } = await pool.query("SELECT skills, floor, on_shift FROM staff WHERE user_id = $1", [r.body.user.id]);
    expect(rows[0]).toMatchObject({ skills: { ELECTRIC: 1 }, floor: 4, on_shift: false });
  });

  it("khoá có hiệu lực ngay: token cũ → 401, đăng nhập → 401; mở khoá dùng lại được", async () => {
    const r = await create({ name: "Phan Văn K", email: "k.pv@st.dau.edu.vn", role: "STUDENT", unit: "Lớp 24KT2" }).expect(201);
    const { id } = r.body.user;
    const token = (await http().post("/auth/login").send({ email: "k.pv@st.dau.edu.vn", password: r.body.tempPassword }).expect(200)).body.accessToken;
    await http().get("/incidents").set({ authorization: `Bearer ${token}` }).expect(200);
    await http().patch(`/users/${id}`).set(as("student")).send({ active: false }).expect(403);
    const locked = await http().patch(`/users/${id}`).set(as("manager")).send({ active: false }).expect(200);
    expect(locked.body.active).toBe(false);
    await http().get("/incidents").set({ authorization: `Bearer ${token}` }).expect(401);
    await http().post("/auth/login").send({ email: "k.pv@st.dau.edu.vn", password: r.body.tempPassword }).expect(401);
    expect(await count("SELECT count(*) n FROM outbox_events WHERE type = 'user.updated' AND aggregate_id = $1", [id])).toBe(1);
    await http().patch(`/users/${id}`).set(as("manager")).send({ active: true }).expect(200);
    await http().get("/incidents").set({ authorization: `Bearer ${token}` }).expect(200);
    expect(await count("SELECT count(*) n FROM audit_logs WHERE action IN ('user.lock','user.unlock') AND object_id = $1", [id])).toBe(2);
  });

  it("không tự khoá mình; KTV còn việc đang mở → 409 OPEN_TASKS", async () => {
    expect((await http().patch("/users/u-ql1").set(as("manager")).send({ active: false }).expect(409)).body.code).toBe("SELF_LOCK");
    const { rows } = await pool.query("SELECT assignee_id FROM incidents WHERE assignee_id IS NOT NULL AND status NOT IN ('RESOLVED','AWAITING_CONFIRMATION') LIMIT 1");
    expect((await http().patch(`/users/${rows[0].assignee_id}`).set(as("manager")).send({ active: false }).expect(409)).body.code).toBe("OPEN_TASKS");
    await http().patch("/users/khong-co").set(as("manager")).send({ active: false }).expect(404);
  });
});

describe("Ẩn/xoá cuộc trò chuyện theo từng người dùng (hidden_chats)", () => {
  it("lưu bền theo tài khoản, lũy đẳng, không ảnh hưởng người khác và hoàn tác được", async () => {
    const before = await http().get("/incidents/hidden-chats").set(as("student")).expect(200);
    expect(before.body.incidentIds).toEqual([]);

    // KTV không liên quan tới SC-0128 → 404
    await http().put("/incidents/SC-0128/hide-chat").set(as("techWater")).expect(404);

    // SV ẩn SC-0128 hai lần liên tiếp (lũy đẳng)
    await http().put("/incidents/SC-0128/hide-chat").set(as("student")).expect(200);
    await http().put("/incidents/SC-0128/hide-chat").set(as("student")).expect(200);

    const afterHide = await http().get("/incidents/hidden-chats").set(as("student")).expect(200);
    expect(afterHide.body.incidentIds).toEqual(["SC-0128"]);

    // Người khác (KTV AV, QL) không bị ảnh hưởng và sự cố vẫn còn nguyên trên DB
    const techHidden = await http().get("/incidents/hidden-chats").set(as("techAv")).expect(200);
    expect(techHidden.body.incidentIds).toEqual([]);
    await http().get("/incidents/SC-0128").set(as("techAv")).expect(200);

    // Hoàn tác ẩn
    await http().delete("/incidents/SC-0128/hide-chat").set(as("student")).expect(200);
    const afterUnhide = await http().get("/incidents/hidden-chats").set(as("student")).expect(200);
    expect(afterUnhide.body.incidentIds).toEqual([]);
  });
});
