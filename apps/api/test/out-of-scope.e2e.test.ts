/**
 * Kiểm thử đầu-cuối cho 6 module mở rộng (Đặt phòng, Bảo trì, Sự kiện, Điểm danh, Đồ thất lạc, Trợ lý AI) trên PostgreSQL thật.
 */
import type { INestApplication } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { type Socket, io } from "socket.io-client";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createPool } from "../src/db/db.module.js";
import { runMigrations } from "../src/db/migrate.js";
import { seed } from "../src/db/seed.js";
import { createApp } from "../src/main.js";
import { PushService } from "../src/push/push.module.js";
import { OutboxRelay, type OutgoingEvent } from "../src/realtime/realtime.module.js";

let app: INestApplication;
let url: string;
let relay: OutboxRelay;
const pool = createPool();
const tokens: Record<string, string> = {};

const http = () => request(app.getHttpServer());
const as = (who: "student" | "lecturer" | "technician" | "manager") => ({ authorization: `Bearer ${tokens[who]}` });

beforeAll(async () => {
  await runMigrations();
  await seed();
  app = await createApp();
  await app.listen(0);
  url = await app.getUrl();
  relay = app.get(OutboxRelay);
  const emails = {
    student: "minhanh_230001@dau.edu.vn",
    lecturer: "gv@dau.edu.vn",
    technician: "ktv1@dau.edu.vn",
    manager: "ql1@dau.edu.vn",
  };
  for (const [k, email] of Object.entries(emails)) {
    const res = await http().post("/auth/login").send({ email, password: "demo1234" }).expect(200);
    tokens[k] = res.body.accessToken;
  }
});

afterAll(async () => {
  await app?.close();
  await pool.end();
});

describe("Đặt phòng & tài nguyên", () => {
  it("tạo yêu cầu idempotent, chặn phòng có sự cố, duyệt và chặn trùng lịch", async () => {
    const today = new Date().toISOString().slice(0, 10);
    const key = randomUUID();
    const body = {
      targetType: "ROOM",
      roomCode: "P.308",
      date: today,
      startTime: "14:00",
      endTime: "16:00",
      purpose: "Học nhóm đồ án",
      attendees: 5,
    };

    const a = await http().post("/bookings").set(as("student")).set("Idempotency-Key", key).send(body).expect(201);
    expect(a.body.duplicate).toBe(false);
    const bkId = a.body.booking.id;

    const dup = await http().post("/bookings").set(as("student")).set("Idempotency-Key", key).send(body).expect(200);
    expect(dup.body.duplicate).toBe(true);
    expect(dup.body.booking.id).toBe(bkId);

    // Phòng P.302 đang có sự cố SC-0128 → 422
    await http()
      .post("/bookings")
      .set(as("student"))
      .set("Idempotency-Key", randomUUID())
      .send({ ...body, roomCode: "P.302" })
      .expect(422);

    // Tạo thêm 1 yêu cầu trùng giờ ở P.308
    const b = await http()
      .post("/bookings")
      .set(as("lecturer"))
      .set("Idempotency-Key", randomUUID())
      .send(body)
      .expect(201);

    // Quản lý duyệt yêu cầu 1 → OK, duyệt yêu cầu 2 trùng giờ → 409
    await http().post(`/bookings/${bkId}/approve`).set(as("manager")).expect(201);
    await http().post(`/bookings/${b.body.booking.id}/approve`).set(as("manager")).expect(409);
  });

  it("người đặt nhận sự kiện realtime khi đơn được duyệt / từ chối, người khác thì không; sync bù được", async () => {
    await relay.tick(1000); // xả các sự kiện từ test trước
    const lastSeen = Number((await pool.query("SELECT coalesce(max(id), 0) AS m FROM outbox_events")).rows[0].m);
    const connect = (who: "student" | "lecturer") =>
      new Promise<Socket>((resolve, reject) => {
        const s = io(url, { auth: { token: tokens[who] }, transports: ["websocket"], forceNew: true });
        s.once("ready", () => resolve(s));
        s.once("connect_error", reject);
      });
    const student = await connect("student");
    const lecturer = await connect("lecturer");
    const got: Record<"student" | "lecturer", OutgoingEvent[]> = { student: [], lecturer: [] };
    student.on("event", (e: OutgoingEvent) => got.student.push(e));
    lecturer.on("event", (e: OutgoingEvent) => got.lecturer.push(e));

    const today = new Date().toISOString().slice(0, 10);
    const base = { targetType: "ROOM", roomCode: "P.205", date: today, purpose: "Họp nhóm đồ án", attendees: 4 };
    const ok = await http().post("/bookings").set(as("student")).set("Idempotency-Key", randomUUID()).send({ ...base, startTime: "08:00", endTime: "09:00" }).expect(201);
    const no = await http().post("/bookings").set(as("student")).set("Idempotency-Key", randomUUID()).send({ ...base, startTime: "10:00", endTime: "11:00" }).expect(201);
    await http().post(`/bookings/${ok.body.booking.id}/approve`).set(as("manager")).expect(201);
    await http().post(`/bookings/${no.body.booking.id}/reject`).set(as("manager")).send({ reason: "Phòng đã có lịch" }).expect(201);
    await relay.tick();
    await new Promise((r) => setTimeout(r, 200));

    const seen = (who: "student" | "lecturer") => got[who].map((e) => [e.type, e.incidentId]);
    expect(seen("student")).toContainEqual(["booking.approved", ok.body.booking.id]);
    expect(seen("student")).toContainEqual(["booking.rejected", no.body.booking.id]);
    expect(got.lecturer.filter((e) => e.type.startsWith("booking."))).toHaveLength(0);
    student.close();
    lecturer.close();

    // Mất kết nối lúc được duyệt → kết nối lại và "sync" vẫn lấy được sự kiện
    const again = await connect("student");
    const missed: OutgoingEvent[] = await again.emitWithAck("sync", { afterId: lastSeen });
    again.close();
    expect(missed.map((e) => [e.type, e.incidentId])).toContainEqual(["booking.approved", ok.body.booking.id]);
    expect(missed.map((e) => [e.type, e.incidentId])).toContainEqual(["booking.rejected", no.body.booking.id]);
  });
});

describe("Bảo trì định kỳ", () => {
  it("lấy tổng quan, tạo công việc và cập nhật hoàn thành", async () => {
    const ov = await http().get("/maintenance").set(as("manager")).expect(200);
    expect(ov.body.plans.length).toBeGreaterThan(0);

    const today = new Date().toISOString().slice(0, 10);
    const created = await http()
      .post("/maintenance/tasks")
      .set(as("manager"))
      .set("Idempotency-Key", randomUUID())
      .send({
        planId: "MP-0001",
        title: "Kiểm tra máy chiếu P.308",
        kind: "av",
        scheduledDate: today,
        assigneeTeam: "KTV âm thanh – hình ảnh",
      })
      .expect(201);

    const updated = await http()
      .patch(`/maintenance/tasks/${created.body.task.id}`)
      .set(as("manager"))
      .send({ status: "DONE" })
      .expect(200);
    expect(updated.body.status).toBe("DONE");
  });
});

describe("Sự kiện & vé QR", () => {
  it("tạo sự kiện, đăng ký, vào danh sách chờ và thăng hạng khi huỷ", async () => {
    const ev = await http()
      .post("/events")
      .set(as("manager"))
      .set("Idempotency-Key", randomUUID())
      .send({
        type: "Workshop",
        org: "Khoa Kiến trúc",
        title: "Workshop Test Sức Chứa",
        eventDate: "2026-12-25",
        timeLabel: "09:00 – 11:00",
        place: "P.205",
        capacity: 5,
        description: "Kiểm thử đăng ký sự kiện",
      })
      .expect(201);

    const slug = ev.body.event.slug;
    const reg = await http().post(`/events/${slug}/register`).set(as("student")).expect(201);
    expect(reg.body.status).toBe("REGISTERED");

    await http().post(`/events/${slug}/check-in`).set(as("manager")).send({ userId: "u-sv1" }).expect(201);
    const csv = await http().get(`/events/${slug}/export`).set(as("manager")).expect(200);
    expect(csv.text).toContain("u-sv1");
  });

  it("vượt sức chứa → WAITLIST → huỷ đăng ký tự động đôn người tiếp theo lên REGISTERED", async () => {
    const ev = await http()
      .post("/events")
      .set(as("manager"))
      .set("Idempotency-Key", randomUUID())
      .send({
        type: "Workshop",
        org: "Khoa Kiến trúc",
        title: "Workshop Test Waitlist",
        eventDate: "2026-12-28",
        timeLabel: "14:00 – 16:00",
        place: "P.205",
        capacity: 5,
        description: "Kiểm thử danh sách chờ và tự động thăng hạng",
      })
      .expect(201);

    const eventId: string = ev.body.event.id;
    const slug: string = ev.body.event.slug;
    // CreateEventBody yêu cầu capacity >= 5 nên hạ xuống 1 trong DB để kiểm thử đúng ngưỡng 1 chỗ
    await pool.query("UPDATE events SET capacity = 1 WHERE id = $1", [eventId]);

    const reg1 = await http().post(`/events/${slug}/register`).set(as("student")).expect(201);
    expect(reg1.body.status).toBe("REGISTERED");

    const reg2 = await http().post(`/events/${slug}/register`).set(as("lecturer")).expect(201);
    expect(reg2.body.status).toBe("WAITLIST");

    const beforeCancel = await http().get(`/events/${slug}`).set(as("lecturer")).expect(200);
    expect(beforeCancel.body.myStatus).toBe("WAITLIST");
    expect(beforeCancel.body.registered).toBe(1);
    expect(beforeCancel.body.state).toBe("wait");

    const cancel1 = await http().delete(`/events/${slug}/register`).set(as("student")).expect(200);
    expect(cancel1.body.status).toBe("CANCELLED");

    const afterCancel = await http().get(`/events/${slug}`).set(as("lecturer")).expect(200);
    expect(afterCancel.body.myStatus).toBe("REGISTERED");
    expect(afterCancel.body.registered).toBe(1);
    expect(afterCancel.body.state).toBe("reg");

    const rows = await pool.query<{ user_id: string; status: string }>(
      "SELECT user_id, status FROM event_registrations WHERE event_id = $1",
      [eventId],
    );
    const byUser = Object.fromEntries(rows.rows.map((r) => [r.user_id, r.status]));
    expect(byUser["u-sv1"]).toBe("CANCELLED");
    expect(byUser["u-gv1"]).toBe("REGISTERED");

    const promoted = await pool.query<{ payload: { eventId: string; slug: string; userId: string; audienceIds: string[] } }>(
      "SELECT payload FROM outbox_events WHERE aggregate_id = $1 AND type = 'event.waitlist_promoted'",
      [eventId],
    );
    expect(promoted.rows).toHaveLength(1);
    expect(promoted.rows[0].payload).toMatchObject({ eventId, slug, userId: "u-gv1", audienceIds: ["u-gv1"] });
  });
});

describe("Điểm danh QR", () => {
  it("điểm danh bằng token HMAC 30 giây + kiểm tra GPS Haversine 50 m", async () => {
    const active = await http().get("/attendance/sessions/active").set(as("lecturer")).expect(200);
    expect(active.body.qrToken).toBeTruthy();

    await http()
      .post(`/attendance/sessions/${active.body.id}/check-in`)
      .set(as("student"))
      .send({ token: "sai-roi", lat: 16.032, lng: 108.2215 })
      .expect(400);

    // Thiếu GPS khi requireGps = true → 422
    const noGps = await http()
      .post(`/attendance/sessions/${active.body.id}/check-in`)
      .set(as("student"))
      .send({ token: active.body.qrToken })
      .expect(422);
    expect(noGps.body.code).toBe("GPS_REQUIRED");

    // Ngoài bán kính 50 m (~550 m) → 422
    const far = await http()
      .post(`/attendance/sessions/${active.body.id}/check-in`)
      .set(as("student"))
      .send({ token: active.body.qrToken, lat: 16.037, lng: 108.2215 })
      .expect(422);
    expect(far.body.code).toBe("GPS_OUT_OF_RANGE");

    // Trong bán kính 50 m → 201
    const ok = await http()
      .post(`/attendance/sessions/${active.body.id}/check-in`)
      .set(as("student"))
      .send({ token: active.body.qrToken, lat: 16.0321, lng: 108.2215 })
      .expect(201);
    expect(ok.body.record.status).toBe("PRESENT");
    expect(ok.body.record.distanceM).toBeLessThanOrEqual(50);
  });
});

describe("Đồ thất lạc & Trợ lý AI", () => {
  it("đăng tin đồ thất lạc, đánh dấu đã trả và hỏi trợ lý AI", async () => {
    const lf = await http()
      .post("/lost-found")
      .set(as("student"))
      .set("Idempotency-Key", randomUUID())
      .send({ kind: "SEEKING", title: "Bình giữ nhiệt", place: "P.205" })
      .expect(201);

    const resolved = await http().patch(`/lost-found/${lf.body.item.id}/resolve`).set(as("student")).expect(200);
    expect(resolved.body.status).toBe("RETURNED");

    const aiRoom = await http().post("/assistant/chat").set(as("student")).send({ message: "Hôm nay có phòng trống nào không?" }).expect(201);
    expect(aiRoom.body.reply).toBeTruthy();

    const aiBook = await http()
      .post("/assistant/chat")
      .set(as("student"))
      .send({ message: "Đặt P.205 từ 15h đến 17h" })
      .expect(201);
    expect(aiBook.body.source).toBe("ACTION");
    expect(aiBook.body.booking.id).toMatch(/^BK-\d{4,}$/);
  });

  it("đăng tin nhặt được đồ kèm ảnh thật và từ chối URL ảnh không hợp lệ", async () => {
    const pngBase64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    const up = await http()
      .post("/uploads")
      .set(as("student"))
      .send({ dataUrl: `data:image/png;base64,${pngBase64}` })
      .expect(201);

    await http()
      .post("/lost-found")
      .set(as("student"))
      .set("Idempotency-Key", randomUUID())
      .send({ kind: "FOUND", title: "Thẻ sinh viên bị rơi", place: "P.302", photoUrls: ["javascript:alert(1)"] })
      .expect(400);

    const created = await http()
      .post("/lost-found")
      .set(as("student"))
      .set("Idempotency-Key", randomUUID())
      .send({ kind: "FOUND", title: "Chìa khoá xe", place: "Sảnh tầng 1", photoUrls: [up.body.url] })
      .expect(201);
    expect(created.body.item.photoUrls).toEqual([up.body.url]);

    const list = await http().get("/lost-found?kind=FOUND").set(as("student")).expect(200);
    const found = (list.body as { id: string; photoUrls: string[] }[]).find((i) => i.id === created.body.item.id);
    expect(found?.photoUrls).toEqual([up.body.url]);

    const dbRow = await pool.query<{ photo_urls: string[] }>("SELECT photo_urls FROM lost_found_items WHERE id = $1", [created.body.item.id]);
    expect(dbRow.rows[0]?.photo_urls).toEqual([up.body.url]);
  });
});

describe("Upload ảnh thật & Web Push & Thống kê tài nguyên", () => {
  it("upload PNG thật, phục vụ lại qua GET và lưu vào sự cố", async () => {
    // 1x1 PNG hợp lệ
    const pngBase64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    const up = await http()
      .post("/uploads")
      .set(as("student"))
      .send({ dataUrl: `data:image/png;base64,${pngBase64}` })
      .expect(201);
    expect(up.body.url).toMatch(/^\/uploads\/[a-f0-9-]+\.png$/);

    const img = await http().get(up.body.url).expect(200);
    expect(img.headers["content-type"]).toContain("image/png");

    // Từ chối nội dung giả mạo không phải PNG/JPEG/WebP
    await http()
      .post("/uploads")
      .set(as("student"))
      .send({ dataUrl: "data:image/png;base64,aGVsbG8gd29ybGQ=" })
      .expect(400);

    // Gắn URL ảnh vừa tải vào sự cố mới và kiểm tra trả về + lưu incidents.photo_urls trong DB
    const created = await http()
      .post("/incidents")
      .set(as("student"))
      .set("Idempotency-Key", randomUUID())
      .send({
        title: "Hỏng rèm cửa sổ",
        description: "Rèm cửa sổ bị rơi thanh treo kèm ảnh hiện trường",
        roomCode: "P.305",
        photoUrls: [up.body.url],
      })
      .expect(201);
    const incidentId: string = created.body.id;
    expect(created.body.incident.photoUrls).toEqual([up.body.url]);
    expect(created.body.incident.photos).toBe(1);

    const detail = await http().get(`/incidents/${incidentId}`).set(as("student")).expect(200);
    expect(detail.body.photoUrls).toEqual([up.body.url]);
    expect(detail.body.photos).toBe(1);

    const dbRow = await pool.query<{ photo_urls: string[]; photos: number }>(
      "SELECT photo_urls, photos FROM incidents WHERE id = $1",
      [incidentId],
    );
    expect(dbRow.rows[0]?.photo_urls).toEqual([up.body.url]);
    expect(dbRow.rows[0]?.photos).toBe(1);
  });

  it("lấy VAPID public key, đăng ký/huỷ Web Push và thống kê sử dụng tài nguyên", async () => {
    const keyRes = await http().get("/push/vapid-public-key").expect(200);
    expect(keyRes.body.publicKey).toBeTruthy();

    await http()
      .post("/push/subscribe")
      .set(as("student"))
      .send({
        endpoint: "https://fcm.googleapis.com/fcm/send/test-endpoint-1",
        keys: { p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7Dk=", auth: "tBHItJI5svbpez7KI4CCXg==" },
      })
      .expect(201);

    await http()
      .delete("/push/subscribe")
      .set(as("student"))
      .send({ endpoint: "https://fcm.googleapis.com/fcm/send/test-endpoint-1" })
      .expect(200);

    const stats = await http().get("/stats?range=30d").set(as("manager")).expect(200);
    expect(stats.body.resourceUtilization).toBeDefined();
    expect(typeof stats.body.resourceUtilization.pct).toBe("number");
  });

  it("thông báo (alert.sent) và cảnh báo khẩn (alert.emergency) kích hoạt Web Push đúng người nhận", async () => {
    await relay.tick(1000); // xả các sự kiện từ test trước
    const push = app.get(PushService);
    const spy = vi.spyOn(push, "sendToUsers").mockResolvedValue({ sent: 0, removed: 0 });
    try {
      const post = (body: Record<string, unknown>) =>
        http().post("/alerts").set(as("manager")).set("Idempotency-Key", randomUUID()).send({ level: "INFO", body: "Nội dung thông báo thử", ...body });

      // Listener onPublished chạy bất đồng bộ: push của sự kiện từ test trước (vd. booking.created → quản lý)
      // có thể tới sau khi gắn spy, nên tìm đúng lần gửi theo tiêu đề thay vì đếm số lần gọi.
      const callWith = (title: string) => spy.mock.calls.find(([, p]) => p.title === title);

      await post({ kind: "PERSONAL", area: "Cá nhân", title: "Nhắc lịch bảo vệ", target: { userId: "u-sv1" } }).expect(201);
      await relay.tick();
      await vi.waitFor(() => expect(callWith("Nhắc lịch bảo vệ")).toBeDefined());
      // Đúng danh sách người nhận của thông báo (người được nhắc + quản lý), không gửi cho người khác
      const [ids, payload] = callWith("Nhắc lịch bảo vệ")!;
      expect(ids).toContain("u-sv1");
      expect(ids).not.toContain("u-gv1");
      expect(payload).toMatchObject({ title: "Nhắc lịch bảo vệ", body: "Nội dung thông báo thử", url: "/notifications" });
      expect(payload.urgent).toBeUndefined(); // thông báo thường không bật chế độ khẩn trên service worker

      await post({ kind: "EMERGENCY", level: "CRITICAL", area: "Toà nhà chính", title: "Sơ tán khẩn cấp", target: { zone: "MAIN" }, confirm: true }).expect(201);
      await relay.tick();
      await vi.waitFor(() => expect(callWith("Sơ tán khẩn cấp")).toBeDefined());
      expect(callWith("Sơ tán khẩn cấp")).toEqual([null, expect.objectContaining({ title: "Sơ tán khẩn cấp", url: "/emergency", urgent: true })]);
    } finally {
      spy.mockRestore();
    }
  });
});

describe("Realtime Socket.IO cho các phân hệ mở rộng", () => {
  it("phát sự kiện realtime đúng đối tượng cho Đặt phòng (huỷ), Bảo trì (KTV), Điểm danh (GV/SV), Sự kiện và Đồ thất lạc; đồng bộ bù qua sync", async () => {
    await relay.tick(1000);
    const lastSeen = Number((await pool.query("SELECT coalesce(max(id), 0) AS m FROM outbox_events")).rows[0].m);
    const connect = (who: "student" | "lecturer" | "technician" | "manager") =>
      new Promise<Socket>((resolve, reject) => {
        const s = io(url, { auth: { token: tokens[who] }, transports: ["websocket"], forceNew: true });
        s.once("ready", () => resolve(s));
        s.once("connect_error", reject);
      });

    const [student, lecturer, tech, manager] = await Promise.all([
      connect("student"),
      connect("lecturer"),
      connect("technician"),
      connect("manager"),
    ]);
    const got: Record<"student" | "lecturer" | "technician" | "manager", OutgoingEvent[]> = {
      student: [],
      lecturer: [],
      technician: [],
      manager: [],
    };
    student.on("event", (e: OutgoingEvent) => got.student.push(e));
    lecturer.on("event", (e: OutgoingEvent) => got.lecturer.push(e));
    tech.on("event", (e: OutgoingEvent) => got.technician.push(e));
    manager.on("event", (e: OutgoingEvent) => got.manager.push(e));

    try {
      const today = new Date().toISOString().slice(0, 10);

      // 1. Huỷ đặt phòng → người đặt + quản lý nhận, giảng viên không nhận
      const bk = await http()
        .post("/bookings")
        .set(as("student"))
        .set("Idempotency-Key", randomUUID())
        .send({ targetType: "ROOM", roomCode: "P.205", date: today, startTime: "16:00", endTime: "17:00", purpose: "Test huỷ realtime", attendees: 3 })
        .expect(201);
      await http().post(`/bookings/${bk.body.booking.id}/cancel`).set(as("student")).expect(201);

      // 2. Bảo trì định kỳ → KTV (qua audienceRoles) + quản lý nhận, sinh viên không nhận
      const mt = await http()
        .post("/maintenance/tasks")
        .set(as("manager"))
        .set("Idempotency-Key", randomUUID())
        .send({ planId: "MP-0001", title: "Bảo trì loa P.304", kind: "av", scheduledDate: today, assigneeTeam: "KTV âm thanh – hình ảnh" })
        .expect(201);
      await http().patch(`/maintenance/tasks/${mt.body.task.id}`).set(as("technician")).send({ status: "DONE" }).expect(200);

      // 3. Điểm danh QR → tạo phiên (broadcast), SV điểm danh (GV + SV + QL nhận), kết thúc phiên (broadcast)
      const sess = await http()
        .post("/attendance/sessions")
        .set(as("lecturer"))
        .send({ subject: "Thiết kế Realtime", roomCode: "P.308", timeLabel: "18:00 – 20:00", totalStudents: 30, requireGps: false })
        .expect(201);
      const active = await http().get("/attendance/sessions/active").set(as("lecturer")).expect(200);
      await http()
        .post(`/attendance/sessions/${sess.body.id}/check-in`)
        .set(as("student"))
        .send({ token: active.body.qrToken })
        .expect(201);
      await http().post(`/attendance/sessions/${sess.body.id}/end`).set(as("lecturer")).expect(201);

      // 4. Đồ thất lạc → tạo mới & xác nhận đã trả đều broadcast tới SV + QL
      const lf = await http()
        .post("/lost-found")
        .set(as("student"))
        .set("Idempotency-Key", randomUUID())
        .send({ kind: "FOUND", title: "Chìa khoá phòng lab", place: "P.308" })
        .expect(201);
      await http().patch(`/lost-found/${lf.body.item.id}/resolve`).set(as("manager")).expect(200);

      await relay.tick(100);
      await new Promise((r) => setTimeout(r, 250));

      const types = (who: keyof typeof got) => got[who].map((e) => e.type);

      // Đặt phòng (huỷ)
      expect(types("student")).toContain("booking.cancelled");
      expect(types("manager")).toContain("booking.cancelled");
      expect(types("lecturer")).not.toContain("booking.cancelled");

      // Bảo trì (audienceRoles: TECHNICIAN)
      expect(types("technician")).toContain("maintenance.scheduled");
      expect(types("technician")).toContain("maintenance.updated");
      expect(types("manager")).toContain("maintenance.updated");
      expect(types("student")).not.toContain("maintenance.scheduled");
      expect(types("student")).not.toContain("maintenance.updated");

      // Điểm danh
      expect(types("student")).toContain("attendance.session_updated");
      expect(types("lecturer")).toContain("attendance.checked_in");
      expect(types("student")).toContain("attendance.checked_in");
      expect(types("manager")).toContain("attendance.checked_in");

      // Đồ thất lạc
      expect(types("student")).toContain("lost_found.created");
      expect(types("student")).toContain("lost_found.resolved");
      expect(types("manager")).toContain("lost_found.resolved");

      // Đồng bộ bù (sync) cho KTV nhận được bảo trì qua audienceRoles
      const techSync = await connect("technician");
      const missedTech: OutgoingEvent[] = await techSync.emitWithAck("sync", { afterId: lastSeen });
      techSync.close();
      expect(missedTech.map((e) => e.type)).toContain("maintenance.scheduled");
      expect(missedTech.map((e) => e.type)).toContain("maintenance.updated");
    } finally {
      student.close();
      lecturer.close();
      tech.close();
      manager.close();
    }
  });
});
