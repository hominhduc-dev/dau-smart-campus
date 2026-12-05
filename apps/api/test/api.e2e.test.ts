/**
 * Kiểm thử đầu-cuối trên PostgreSQL thật (DB dau_campus_test).
 * Bao phủ các luận điểm bảo vệ: idempotency, outbox cùng transaction, vòng đời, RBAC, điều phối, realtime.
 */
import type { INestApplication } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { type Socket, io } from "socket.io-client";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runMigrations } from "../src/db/migrate.js";
import { seed } from "../src/db/seed.js";
import { createApp } from "../src/main.js";
import { OutboxRelay, type OutgoingEvent } from "../src/realtime/realtime.module.js";
import { createPool } from "../src/db/db.module.js";

let app: INestApplication;
let url: string;
let relay: OutboxRelay;
const pool = createPool();
const tokens: Record<string, string> = {};

const EMAILS = {
  student: "minhanh@st.dau.edu.vn",
  lecturer: "tung.dt@dau.edu.vn",
  techAv: "b.tv@dau.edu.vn",
  techWater: "f.hv@dau.edu.vn",
  manager: "quantri@dau.edu.vn",
} as const;
type Who = keyof typeof EMAILS;

const http = () => request(app.getHttpServer());
const as = (who: Who) => ({ authorization: `Bearer ${tokens[who]}` });
const count = async (q: string, params: unknown[] = []) => Number((await pool.query(q, params)).rows[0].n);

const report = (over: Record<string, unknown> = {}) => ({
  title: "Đèn trần nhấp nháy",
  description: "Đèn LED dãy cuối nhấp nháy liên tục",
  roomCode: "P.302",
  photos: 1,
  ...over,
});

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

  it("dữ liệu demo khớp kịch bản của web: đủ sự cố, đúng phạm vi theo vai trò", async () => {
    const all = await http().get("/incidents").set(as("manager")).expect(200);
    expect(all.body.map((i: { id: string }) => i.id)).toEqual(expect.arrayContaining(["SC-0133", "SC-0128", "SC-0126", "SC-0110"]));
    const mine = await http().get("/incidents").set(as("techAv")).expect(200);
    expect(mine.body.every((i: { assigneeId: string; reporterId: string }) => i.assigneeId === "u-ktv1" || i.reporterId === "u-ktv1")).toBe(true);
    const d = await http().get("/incidents/SC-0128").set(as("student")).expect(200);
    expect(d.body).toMatchObject({ duplicates: 2, aiHint: expect.stringContaining("ELPLP97") });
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
    await http().patch("/incidents/SC-0128/status").set(as("techAv")).send({ to: "IN_PROGRESS", note: "Đã quét QR tại phòng" }).expect(200);
    await http().patch("/incidents/SC-0128/status").set(as("techAv")).send({ to: "AWAITING_CONFIRMATION" }).expect(200);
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
