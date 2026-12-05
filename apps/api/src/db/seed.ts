/**
 * Dữ liệu demo – cùng kịch bản với apps/web/src/lib/mock-data.ts.
 * Mật khẩu chung cho mọi tài khoản demo: DEMO_PASSWORD (mặc định "demo1234"). Không phải dữ liệu thật.
 * Chạy lại được nhiều lần: xoá dữ liệu nghiệp vụ rồi nạp lại.
 */
import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { createPool } from "./db.module.js";
import * as s from "./schema.js";

const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "demo1234";

export const SEED_USERS = [
  { id: "u-sv1", name: "Nguyễn Minh Anh", email: "minhanh@st.dau.edu.vn", role: "STUDENT", unit: "Lớp 23KT2 · Khoa Kiến trúc" },
  { id: "u-gv1", name: "TS. Đỗ Thanh Tùng", email: "tung.dt@dau.edu.vn", role: "LECTURER", unit: "Khoa Kiến trúc" },
  { id: "u-ktv1", name: "Trần Văn B", email: "b.tv@dau.edu.vn", role: "TECHNICIAN", unit: "KTV âm thanh – hình ảnh" },
  { id: "u-ktv2", name: "Hoàng Văn F", email: "f.hv@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ điện nước" },
  { id: "s-d", name: "Lê Văn D", email: "d.lv@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ điện" },
  { id: "s-c", name: "Ngô Văn C", email: "c.nv@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ điện lạnh" },
  { id: "s-g", name: "Võ Văn G", email: "g.vv@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ CNTT" },
  { id: "s-e", name: "Phạm Văn E", email: "e.pv@dau.edu.vn", role: "TECHNICIAN", unit: "KTV xưởng" },
  { id: "u-ql1", name: "Phòng Quản trị", email: "quantri@dau.edu.vn", role: "MANAGER", unit: "Phòng Quản trị" },
] as const;

const STAFF = [
  { userId: "u-ktv1", team: "KTV âm thanh – hình ảnh", skills: { AV: 1, IT: 0.5, ELECTRIC: 0.3 }, floor: 3, speed: 0.75, onShift: true },
  { userId: "u-ktv2", team: "Tổ điện nước", skills: { WATER: 1, ELECTRIC: 0.6 }, floor: 2, speed: 0.8, onShift: true },
  { userId: "s-d", team: "Tổ điện", skills: { ELECTRIC: 1, WATER: 0.3 }, floor: 3, speed: 0.9, onShift: true },
  { userId: "s-c", team: "Tổ điện lạnh", skills: { HVAC: 1, ELECTRIC: 0.5 }, floor: 5, speed: 0.7, onShift: true },
  { userId: "s-g", team: "Tổ CNTT", skills: { IT: 1, AV: 0.4 }, floor: 2, speed: 0.85, onShift: true },
  { userId: "s-e", team: "KTV xưởng", skills: { FACILITY: 0.9, ELECTRIC: 0.2 }, floor: 1, speed: 0.6, onShift: false },
];

const ROOMS = [
  { code: "P.302", slug: "p302", floor: 3, block: "Khối nhà số 1", side: "dãy phía cổng", kind: "Phòng học lý thuyết", capacity: 60 },
  { code: "P.304", slug: "p304", floor: 3, block: "Khối nhà số 1", side: "dãy phía cổng", kind: "Phòng học lý thuyết", capacity: 60 },
  { code: "P.308", slug: "p308", floor: 3, block: "Khối nhà số 1", side: "dãy phía cổng", kind: "Phòng học lý thuyết", capacity: 60 },
  { code: "P.203", slug: "p203", floor: 2, block: "Khối nhà số 1", side: "dãy phía sau", kind: "Phòng học lý thuyết", capacity: 80 },
  { code: "P. Studio", slug: "studio", floor: 2, block: "Khối nhà số 1", side: "dãy phía sau", kind: "Studio thiết kế", capacity: 30 },
  { code: "Hội trường P.101", slug: "hoi-truong-101", floor: 1, block: "Khối nhà số 2", side: "dãy phía cổng", kind: "Hội trường", capacity: 300 },
  { code: "Xưởng điêu khắc 1", slug: "xuong-dieu-khac-1", floor: 1, block: "Khối nhà số 1", side: "dãy phía sau", kind: "Xưởng thực hành", capacity: null },
  { code: "Xưởng điêu khắc 2", slug: "xuong-dieu-khac-2", floor: 1, block: "Khối nhà số 2", side: "dãy phía sau", kind: "Xưởng thực hành", capacity: null },
  { code: "Thư viện", slug: "thu-vien", floor: 8, block: "Khối nhà số 2", side: "dãy phía cổng", kind: "Thư viện", capacity: null },
];

const EQUIPMENT = [
  { code: "TB-P302-01", name: "Máy chiếu Epson EB-X51", roomCode: "P.302", status: "BROKEN" },
  { code: "TB-P302-02", name: "Điều hoà Daikin 2 HP", roomCode: "P.302", status: "OK" },
  { code: "TB-P302-03", name: "Loa trợ giảng", roomCode: "P.302", status: "OK" },
  { code: "TB-P302-04", name: "Bộ đèn LED trần (12)", roomCode: "P.302", status: "OK" },
  { code: "TB-P203-01", name: "Máy chiếu Panasonic PT-LB", roomCode: "P.203", status: "OK" },
] as const;

export const CATEGORIES = [
  { code: "ELECTRIC", name: "Điện", team: "Tổ điện", defaultPriority: "HIGH", keywords: ["chập", "cháy", "tia lửa", "mất điện", "ổ cắm"] },
  { code: "WATER", name: "Nước", team: "Tổ điện nước", defaultPriority: "MEDIUM", keywords: ["rò", "tràn", "tắc", "vòi", "ống"] },
  { code: "AV", name: "Âm thanh – hình ảnh", team: "KTV AV", defaultPriority: "MEDIUM", keywords: ["máy chiếu", "loa", "micro", "màn hình"] },
  { code: "HVAC", name: "Điện lạnh", team: "Tổ điện lạnh", defaultPriority: "MEDIUM", keywords: ["điều hoà", "quạt", "nóng", "kêu to"] },
  { code: "IT", name: "Mạng & CNTT", team: "Tổ CNTT", defaultPriority: "MEDIUM", keywords: ["wifi", "mạng", "máy tính", "máy in"] },
  { code: "SAFETY", name: "An toàn", team: "Đội PCCC", defaultPriority: "EMERGENCY", keywords: ["khói", "cháy", "mùi khét", "sập", "điện giật"] },
  { code: "FACILITY", name: "Nội thất & vệ sinh", team: "Tổ hậu cần", defaultPriority: "LOW", keywords: ["bàn", "ghế", "cửa", "rác", "bẩn"] },
] as const;

const SLA = [
  { priority: "EMERGENCY", minutes: 30 },
  { priority: "HIGH", minutes: 240 },
  { priority: "MEDIUM", minutes: 1440 },
  { priority: "LOW", minutes: 4320 },
] as const;

export async function seed(url?: string) {
  const pool = createPool(url);
  const db = drizzle(pool, { schema: s });
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  try {
    await db.transaction(async (tx) => {
      await tx.execute(
        sql`TRUNCATE audit_logs, outbox_events, idempotency_keys, messages, incident_status_events, incidents, equipment, rooms, staff, users, categories, sla_policies RESTART IDENTITY CASCADE`,
      );
      await tx.insert(s.users).values(SEED_USERS.map((u) => ({ ...u, passwordHash: hash })));
      await tx.insert(s.staff).values(STAFF);
      await tx.insert(s.rooms).values(ROOMS);
      await tx.insert(s.equipment).values([...EQUIPMENT]);
      await tx.insert(s.categories).values(CATEGORIES.map((c) => ({ ...c, keywords: [...c.keywords] })));
      await tx.insert(s.slaPolicies).values([...SLA]);

      const now = Date.now();
      const minutesAgo = (m: number) => new Date(now - m * 60_000);
      await tx.insert(s.incidents).values([
        {
          id: "SC-0128",
          seq: 128,
          title: "Máy chiếu không lên hình",
          description: "Máy chiếu không lên hình, đèn báo nhấp nháy đỏ. Lớp workshop đang diễn ra.",
          roomCode: "P.302",
          equipmentCode: "TB-P302-01",
          reporterId: "u-sv1",
          assigneeId: "u-ktv1",
          category: "AV",
          priority: "HIGH",
          status: "ASSIGNED",
          aiSource: "LLM",
          aiConfidence: 0.91,
          aiNote: "Đèn đỏ nhấp nháy thường do bóng đèn hết tuổi thọ. Thiết bị hỏng 5 lần/90 ngày – đề xuất thay thế.",
          photos: 2,
          createdAt: minutesAgo(18),
          slaDeadline: new Date(now - 18 * 60_000 + 240 * 60_000),
          version: 1,
        },
        {
          id: "SC-0127",
          seq: 127,
          title: "Rò nước trần hành lang",
          description: "Nước nhỏ giọt từ trần hành lang gần WC, sàn trơn.",
          roomCode: "P.203",
          reporterId: "u-gv1",
          category: "WATER",
          priority: "HIGH",
          status: "NEW",
          aiSource: "LLM",
          aiConfidence: 0.88,
          aiNote: "Gần ổ điện hành lang – nên ngắt điện khu vực trước khi xử lý.",
          photos: 1,
          createdAt: minutesAgo(32),
          slaDeadline: new Date(now - 32 * 60_000 + 240 * 60_000),
        },
      ]);
      await tx.execute(sql`SELECT setval(pg_get_serial_sequence('incidents', 'seq'), 128)`);
      await tx.insert(s.incidentStatusEvents).values([
        { incidentId: "SC-0128", to: "NEW", actorId: "u-sv1", actorLabel: "Nguyễn Minh Anh", at: minutesAgo(18) },
        { incidentId: "SC-0128", from: "NEW", to: "ASSIGNED", actorId: "u-ql1", actorLabel: "Phòng Quản trị", note: "Trần Văn B · điểm 0,86", at: minutesAgo(17) },
        { incidentId: "SC-0127", to: "NEW", actorId: "u-gv1", actorLabel: "TS. Đỗ Thanh Tùng", at: minutesAgo(32) },
      ]);
      await tx.insert(s.messages).values([
        { incidentId: "SC-0128", kind: "SYSTEM", text: "Hệ thống đã tạo luồng trao đổi cho sự cố #SC-0128", at: minutesAgo(18) },
        { incidentId: "SC-0128", kind: "USER", authorId: "u-sv1", text: "Máy chiếu không lên hình, lớp đang workshop ạ.", at: minutesAgo(18) },
        { incidentId: "SC-0128", kind: "USER", authorId: "u-ql1", text: "Đã phân công KTV Trần Văn B, dự kiến có mặt trong 15 phút.", at: minutesAgo(17) },
        { incidentId: "SC-0127", kind: "SYSTEM", text: "Hệ thống đã tạo luồng trao đổi cho sự cố #SC-0127", at: minutesAgo(32) },
      ]);
    });
  } finally {
    await pool.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await seed();
  console.log(`Đã nạp dữ liệu demo · mật khẩu chung: ${DEMO_PASSWORD}`);
}
