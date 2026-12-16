/**
 * Dữ liệu demo – cùng kịch bản với apps/web/src/lib/mock-data.ts.
 * Mật khẩu chung cho mọi tài khoản demo: DEMO_PASSWORD (mặc định "demo1234"). Không phải dữ liệu thật.
 * Chạy lại được nhiều lần: xoá dữ liệu nghiệp vụ rồi nạp lại.
 */
import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createPool } from "./db.module.js";
import { ROOMS } from "./rooms.data.js";
import * as s from "./schema.js";
import { insertHistory } from "./seed-history.js";

const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "demo1234";

export const SEED_USERS = [
  { id: "u-sv1", name: "Nguyễn Minh Anh", email: "minhanh_230001@dau.edu.vn", role: "STUDENT", unit: "Lớp 23KT2 · Khoa Kiến trúc" },
  { id: "u-sv-demo", name: "Nguyễn Bảo Minh", email: "sv1@dau.edu.vn", role: "STUDENT", unit: "Lớp 23CNTT1 · Khoa Công nghệ thông tin" },
  { id: "u-gv1", name: "TS. Đỗ Thanh Tùng", email: "gv@dau.edu.vn", role: "LECTURER", unit: "Khoa Kiến trúc" },
  { id: "u-ktv1", name: "Trần Văn B", email: "ktv1@dau.edu.vn", role: "TECHNICIAN", unit: "KTV âm thanh – hình ảnh" },
  { id: "u-ktv2", name: "Hoàng Văn F", email: "ktv2@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ điện nước" },
  { id: "s-d", name: "Lê Văn D", email: "ktv3@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ điện" },
  { id: "s-c", name: "Ngô Văn C", email: "ktv4@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ điện lạnh" },
  { id: "s-g", name: "Võ Văn G", email: "ktv5@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ CNTT" },
  { id: "s-e", name: "Phạm Văn E", email: "ktv6@dau.edu.vn", role: "TECHNICIAN", unit: "KTV xưởng" },
  { id: "s-lc1", name: "Nguyễn Thị Lan", email: "lc1@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ vệ sinh – hậu cần" },
  { id: "s-lc2", name: "Trần Thị Mai", email: "lc2@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ vệ sinh – hậu cần" },
  { id: "s-lc3", name: "Lê Thị Hoa", email: "lc3@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ vệ sinh – hậu cần" },
  { id: "u-ql1", name: "Phòng Quản trị", email: "ql1@dau.edu.vn", role: "MANAGER", unit: "Phòng Quản trị" },
] as const;

const STAFF = [
  { userId: "u-ktv1", team: "KTV âm thanh – hình ảnh", skills: { AV: 1, IT: 0.5, ELECTRIC: 0.3 }, floor: 3, speed: 0.75, onShift: true },
  { userId: "u-ktv2", team: "Tổ điện nước", skills: { WATER: 1, ELECTRIC: 0.6 }, floor: 2, speed: 0.8, onShift: true },
  { userId: "s-d", team: "Tổ điện", skills: { ELECTRIC: 1, WATER: 0.3 }, floor: 3, speed: 0.9, onShift: true },
  { userId: "s-c", team: "Tổ điện lạnh", skills: { HVAC: 1, ELECTRIC: 0.5 }, floor: 5, speed: 0.7, onShift: true },
  { userId: "s-g", team: "Tổ CNTT", skills: { IT: 1, AV: 0.4 }, floor: 2, speed: 0.85, onShift: true },
  { userId: "s-e", team: "KTV xưởng", skills: { FACILITY: 0.9, ELECTRIC: 0.2 }, floor: 1, speed: 0.6, onShift: false },
  { userId: "s-lc1", team: "Tổ vệ sinh – hậu cần", skills: { FACILITY: 1 }, floor: 1, speed: 0.85, onShift: true },
  { userId: "s-lc2", team: "Tổ vệ sinh – hậu cần", skills: { FACILITY: 1 }, floor: 4, speed: 0.8, onShift: true },
  { userId: "s-lc3", team: "Tổ vệ sinh – hậu cần", skills: { FACILITY: 0.95 }, floor: 7, speed: 0.78, onShift: true },
];

const EQUIPMENT = [
  { code: "TB-P302-01", name: "Máy chiếu Epson EB-X51", roomCode: "P.302", status: "BROKEN" },
  { code: "TB-P302-02", name: "Điều hoà Daikin 2 HP", roomCode: "P.302", status: "OK" },
  { code: "TB-P302-03", name: "Loa trợ giảng", roomCode: "P.302", status: "OK" },
  { code: "TB-P302-04", name: "Bộ đèn LED trần (12)", roomCode: "P.302", status: "OK" },
  { code: "TB-P203-01", name: "Máy chiếu Panasonic PT-LB", roomCode: "P.203", status: "OK" },
  { code: "TB-X1-3D02", name: "Máy in 3D số 02", roomCode: "Xưởng điêu khắc 1", status: "MAINTENANCE" },
] as const;

export const CATEGORIES = [
  { code: "ELECTRIC", name: "Điện", team: "Tổ điện", defaultPriority: "HIGH", keywords: ["chập", "cháy", "tia lửa", "mất điện", "ổ cắm"] },
  { code: "WATER", name: "Nước", team: "Tổ điện nước", defaultPriority: "MEDIUM", keywords: ["rò", "tràn", "tắc", "vòi", "ống"] },
  { code: "AV", name: "Âm thanh – hình ảnh", team: "KTV AV", defaultPriority: "MEDIUM", keywords: ["máy chiếu", "loa", "micro", "màn hình"] },
  { code: "HVAC", name: "Điện lạnh", team: "Tổ điện lạnh", defaultPriority: "MEDIUM", keywords: ["điều hoà", "quạt", "nóng", "kêu to"] },
  { code: "IT", name: "Mạng & CNTT", team: "Tổ CNTT", defaultPriority: "MEDIUM", keywords: ["wifi", "mạng", "máy tính", "máy in"] },
  { code: "SAFETY", name: "An toàn", team: "Đội PCCC", defaultPriority: "EMERGENCY", keywords: ["khói", "cháy", "mùi khét", "sập", "điện giật"] },
  { code: "FACILITY", name: "Nội thất & vệ sinh", team: "Tổ vệ sinh – hậu cần", defaultPriority: "LOW", keywords: ["bàn", "ghế", "cửa", "rác", "bẩn"] },
] as const;

const SLA = [
  { priority: "EMERGENCY", minutes: 30 },
  { priority: "HIGH", minutes: 240 },
  { priority: "MEDIUM", minutes: 1440 },
  { priority: "LOW", minutes: 4320 },
] as const;

type Tx = Parameters<Parameters<ReturnType<typeof drizzle<typeof s>>["transaction"]>[0]>[0];
type Status = (typeof s.statusEnum.enumValues)[number];
type Cat = (typeof s.categoryEnum.enumValues)[number];
type Prio = (typeof s.priorityEnum.enumValues)[number];

/** [trạng thái, cách đây (phút), người thực hiện (id hoặc nhãn), ghi chú] */
type Step = [Status, number, string, string?];
/** [id người gửi hoặc null = tin hệ thống, nội dung, cách đây (phút)] */
type Msg = [string | null, string, number];

interface SeedIncident {
  id: string;
  title: string;
  description?: string;
  roomCode: string;
  equipmentCode?: string;
  reporterId: string;
  assigneeId?: string;
  priority: Prio;
  status: Status;
  category: Cat;
  /** Phân tích AI hiển thị ở web; bỏ trống = sự cố cũ không có hộp AI */
  ai?: { confidence: number; note: string; hint?: string };
  /** Tạo cách đây bao nhiêu phút */
  ago: number;
  /** Còn bao nhiêu phút tới hạn SLA (âm = đã quá hạn) */
  slaLeft: number;
  duplicates?: number;
  photos?: number;
  rating?: number;
  history: Step[];
  messages?: Msg[];
}

const DAY = 24 * 60;
const SYS = "Hệ thống điều phối";

/** Cùng kịch bản với apps/web/src/lib/mock-data.ts – thời điểm tính lùi từ lúc chạy seed */
const INCIDENTS: SeedIncident[] = [
  {
    id: "SC-0128",
    title: "Máy chiếu không lên hình",
    description: "Máy chiếu không lên hình, đèn báo nhấp nháy đỏ. Lớp workshop đang diễn ra.",
    roomCode: "P.302",
    equipmentCode: "TB-P302-01",
    reporterId: "u-sv1",
    assigneeId: "u-ktv1",
    priority: "HIGH",
    status: "ASSIGNED",
    category: "AV",
    ai: {
      confidence: 0.91,
      note: "Thiết bị hỏng 5 lần/3 tháng — đề xuất thay thế. Đã gộp 2 báo cáo trùng.",
      hint: "đèn đỏ nhấp nháy thường do bóng đèn hết tuổi thọ. Mang theo bóng thay thế ELPLP97.",
    },
    ago: 18,
    slaLeft: 42,
    duplicates: 2,
    photos: 2,
    history: [
      ["NEW", 18, "u-sv1"],
      ["ASSIGNED", 17, SYS, "Trần Văn B · điểm 0,86"],
    ],
    messages: [
      [null, "Hệ thống đã tạo luồng trao đổi cho sự cố #SC-0128", 18],
      ["u-sv1", "Máy chiếu không lên hình, lớp đang workshop ạ.", 18],
      ["u-ql1", "Đã phân công KTV Trần Văn B, dự kiến có mặt trong 15 phút.", 17],
    ],
  },
  {
    id: "SC-0127",
    title: "Rò nước trần hành lang",
    description: "Nước nhỏ giọt từ trần hành lang gần WC, sàn trơn.",
    roomCode: "P.203",
    reporterId: "u-gv1",
    priority: "HIGH",
    status: "NEW",
    category: "WATER",
    ai: { confidence: 0.88, note: "Gần ổ điện hành lang — cần ngắt điện khu vực trước khi xử lý." },
    ago: 32,
    slaLeft: 75,
    photos: 1,
    history: [["NEW", 32, "u-gv1"]],
    messages: [[null, "Hệ thống đã tạo luồng trao đổi cho sự cố #SC-0127", 32]],
  },
  {
    id: "SC-0126",
    title: "Ổ cắm cháy xém",
    description: "Ổ cắm dãy bàn cuối cháy xém, có mùi khét nhẹ.",
    roomCode: "Phòng Lab",
    reporterId: "u-gv1",
    assigneeId: "s-d",
    priority: "HIGH",
    status: "OVERDUE",
    category: "ELECTRIC",
    ai: { confidence: 0.94, note: "Quá hạn SLA 20 phút — đã tự động chuyển cấp cho trưởng tổ điện." },
    ago: 314,
    slaLeft: -20,
    photos: 1,
    history: [
      ["NEW", 314, "u-gv1"],
      ["ASSIGNED", 312, SYS, "Lê Văn D"],
      ["OVERDUE", 20, "SLA engine", "Quá hạn SLA – chuyển cấp bậc 1 (trưởng tổ)"],
    ],
  },
  {
    id: "SC-0124",
    title: "Bóng đèn nhấp nháy",
    description: "Hai bóng đèn dãy giữa nhấp nháy liên tục.",
    roomCode: "Thư viện",
    reporterId: "u-gv1",
    assigneeId: "u-ktv1",
    priority: "LOW",
    status: "AWAITING_CONFIRMATION",
    category: "ELECTRIC",
    ago: 354,
    slaLeft: 1086,
    duplicates: 1,
    photos: 1,
    history: [
      ["NEW", 354, "u-gv1"],
      ["ASSIGNED", 352, SYS],
      ["IN_PROGRESS", 104, "u-ktv1"],
      ["AWAITING_CONFIRMATION", 74, "u-ktv1", "Đã thay 2 bóng LED"],
    ],
  },
  {
    id: "SC-0119",
    title: "Vòi nước rò – WC tầng 2",
    description: "Vòi nước bồn rửa rò liên tục.",
    roomCode: "P.203",
    reporterId: "u-sv1",
    assigneeId: "u-ktv2",
    priority: "MEDIUM",
    status: "RESOLVED",
    category: "WATER",
    ago: DAY + 300,
    slaLeft: 0,
    photos: 1,
    history: [
      ["NEW", DAY + 300, "u-sv1"],
      ["ASSIGNED", DAY + 280, SYS, "Hoàng Văn F"],
      ["ACCEPTED", DAY + 272, "u-ktv2"],
      ["IN_PROGRESS", DAY + 255, "u-ktv2"],
      ["AWAITING_CONFIRMATION", DAY + 205, "u-ktv2", "Đã thay gioăng vòi"],
      ["RESOLVED", DAY + 60, "u-sv1"],
    ],
  },
  {
    id: "SC-0133",
    title: "Micro không dây rè tiếng",
    description: "Micro không dây số 2 rè và mất tiếng từng lúc.",
    roomCode: "Hội trường P.101",
    reporterId: "u-gv1",
    assigneeId: "u-ktv1",
    priority: "MEDIUM",
    status: "IN_PROGRESS",
    category: "AV",
    ago: 184,
    slaLeft: 185,
    photos: 0,
    history: [
      ["NEW", 184, "u-gv1"],
      ["ASSIGNED", 182, SYS],
      ["IN_PROGRESS", 39, "u-ktv1"],
    ],
  },
  {
    id: "SC-0125",
    title: "Điều hoà kêu to",
    description: "Điều hoà phòng Studio kêu to bất thường khi chạy.",
    roomCode: "P. Studio",
    reporterId: "u-gv1",
    assigneeId: "s-c",
    priority: "MEDIUM",
    status: "ASSIGNED",
    category: "HVAC",
    ai: { confidence: 0.82, note: "Lịch bảo trì định kỳ dự kiến 09/12 — có thể gộp xử lý." },
    ago: 164,
    slaLeft: 210,
    photos: 1,
    history: [
      ["NEW", 164, "u-gv1"],
      ["ASSIGNED", 162, SYS, "Ngô Văn C"],
    ],
  },
  {
    id: "SC-0122",
    title: "Bàn vẽ gãy chân",
    description: "Một bàn vẽ trong studio gãy chân, không dùng được.",
    roomCode: "P. Studio",
    reporterId: "u-gv1",
    priority: "LOW",
    status: "NEW",
    category: "FACILITY",
    ai: { confidence: 0.77, note: "Ưu tiên thấp, có thể xếp vào đợt sửa chữa nội thất cuối tuần." },
    ago: DAY + 120,
    slaLeft: 1320,
    photos: 1,
    history: [["NEW", DAY + 120, "u-gv1"]],
  },
  {
    id: "SC-0121",
    title: "Máy in 3D kẹt sợi",
    description: "Máy in 3D số 02 kẹt sợi nhựa giữa chừng.",
    roomCode: "Xưởng điêu khắc 1",
    reporterId: "u-gv1",
    assigneeId: "s-e",
    priority: "LOW",
    status: "IN_PROGRESS",
    category: "FACILITY",
    ai: { confidence: 0.85, note: "Đã tự khoá lịch đặt thiết bị; 2 người đặt đã được thông báo." },
    ago: DAY + 240,
    slaLeft: 365,
    photos: 1,
    history: [
      ["NEW", DAY + 240, "u-gv1"],
      ["ASSIGNED", DAY + 230, SYS, "Phạm Văn E"],
      ["IN_PROGRESS", 304, "s-e"],
    ],
  },
  // Việc KTV Trần Văn B đã xong hôm nay (màn "Đã xong hôm nay")
  ...(
    [
      ["SC-0120", "Loa trợ giảng mất tiếng", "P.203", "MEDIUM", "AV", 374, 5],
      ["SC-0118", "Máy chiếu lệch màu", "P. Studio", "LOW", "AV", 344, 5],
      ["SC-0116", "Ổ cắm bục lỏng", "P.304", "MEDIUM", "ELECTRIC", 294, 4],
      ["SC-0113", "Mất tín hiệu HDMI", "P.308", "MEDIUM", "AV", 249, 5],
      ["SC-0110", "Đèn bàn giảng viên không sáng", "P.203", "LOW", "ELECTRIC", 204, 5],
    ] as const
  ).map(
    ([id, title, roomCode, priority, category, doneAgo, rating]): SeedIncident => ({
      id,
      title,
      roomCode,
      reporterId: "u-gv1",
      assigneeId: "u-ktv1",
      priority,
      status: "RESOLVED",
      category,
      ago: doneAgo + 60,
      slaLeft: 0,
      photos: 1,
      rating,
      // Đủ các bước để màn Hiệu quả vận hành tách được thời gian theo giai đoạn (FR-ADM-07)
      history: [
        ["NEW", doneAgo + 60, "u-gv1"],
        ["ASSIGNED", doneAgo + 52, SYS, "Trần Văn B"],
        ["ACCEPTED", doneAgo + 48, "u-ktv1"],
        ["IN_PROGRESS", doneAgo + 38, "u-ktv1"],
        ["AWAITING_CONFIRMATION", doneAgo + 12, "u-ktv1"],
        ["RESOLVED", doneAgo, "u-gv1"],
      ],
    }),
  ),
];

async function insertIncidents(tx: Tx, now: number) {
  const at = (ago: number) => new Date(now - ago * 60_000);
  const nameOf = (idOrLabel: string) => SEED_USERS.find((u) => u.id === idOrLabel)?.name;
  for (const i of INCIDENTS) {
    const created = at(i.ago);
    const resolved = i.status === "RESOLVED" ? at(i.history.at(-1)![1]) : null;
    await tx.insert(s.incidents).values({
      id: i.id,
      seq: Number(i.id.slice(3)),
      title: i.title,
      description: i.description ?? i.title,
      roomCode: i.roomCode,
      equipmentCode: i.equipmentCode,
      reporterId: i.reporterId,
      assigneeId: i.assigneeId,
      category: i.category,
      priority: i.priority,
      status: i.status,
      aiSource: "LLM",
      aiConfidence: i.ai?.confidence ?? 0,
      aiNote: i.ai?.note ?? "",
      aiHint: i.ai?.hint,
      duplicates: i.duplicates ?? 0,
      photos: i.photos ?? 0,
      rating: i.rating,
      createdAt: created,
      updatedAt: at(i.history.at(-1)![1]),
      resolvedAt: resolved,
      // Đã đóng: hạn = lúc tạo + thời hạn theo mức ưu tiên (sự cố seed đã đóng đều xong trong hạn)
      slaDeadline: resolved ? new Date(created.getTime() + SLA.find((p) => p.priority === i.priority)!.minutes * 60_000) : new Date(now + i.slaLeft * 60_000),
      // Sự cố đã qua mốc 75% thì coi như SLA engine đã nhắc, để chạy seed không bật nhắc hàng loạt
      slaWarnedAt: !resolved && i.ago >= 0.75 * (i.ago + i.slaLeft) ? at(i.ago - 0.75 * (i.ago + i.slaLeft)) : null,
      escalationLevel: i.status === "OVERDUE" ? 1 : 0,
      version: i.history.length - 1,
    });
    let prev: Status | null = null;
    for (const [to, ago, who, note] of i.history) {
      const name = nameOf(who);
      await tx.insert(s.incidentStatusEvents).values({
        incidentId: i.id,
        from: prev,
        to,
        actorId: name ? who : null,
        actorLabel: name ?? who,
        note,
        at: at(ago),
      });
      // Nhật ký hệ thống khớp lịch sử (màn Nhật ký có dữ liệu ngay sau khi seed)
      await tx.insert(s.auditLogs).values({
        actorId: name ? who : null,
        actorLabel: name ?? who,
        action: to === "NEW" ? "incident.create" : to === "ASSIGNED" ? "incident.assign" : to === "OVERDUE" ? "sla.breach" : "incident.status_change",
        objectType: "incident",
        objectId: i.id,
        diff: to === "NEW" ? { roomCode: i.roomCode, category: i.category, priority: i.priority } : to === "ASSIGNED" ? { assigneeId: [null, i.assigneeId] } : { status: [prev, to] },
        at: at(ago),
      });
      prev = to;
    }
    if (i.messages?.length) {
      await tx.insert(s.messages).values(
        i.messages.map(([author, text, ago]) => ({ incidentId: i.id, kind: author ? ("USER" as const) : ("SYSTEM" as const), authorId: author, text, at: at(ago) })),
      );
    }
  }
  const maxSeq = Math.max(...INCIDENTS.map((i) => Number(i.id.slice(3))));
  await tx.execute(sql`SELECT setval(pg_get_serial_sequence('incidents', 'seq'), ${maxSeq})`);
}

/** Thông báo đã gửi gần đây (màn Thông báo & cảnh báo khẩn) */
async function insertAlerts(tx: Tx, now: number) {
  const at = (ago: number) => new Date(now - ago * 60_000);
  const rows = [
    { kind: "CAMPUS", level: "INFO", area: "Toàn trường", title: "Lịch nghỉ Tết Dương lịch 2027", body: "Sinh viên nghỉ từ 01/01 đến hết 03/01/2027.", ago: DAY + 240, recipients: 6480 },
    { kind: "FACULTY", level: "INFO", area: "Khoa Kiến trúc", title: "Lịch bảo vệ đồ án đợt 1", body: "Lịch chi tiết đã đăng trên cổng thông tin khoa.", ago: DAY + 120, recipients: 1120 },
    { kind: "AREA", level: "WARNING", area: "Khối nhà số 1 · tầng 2–3", title: "Tạm ngắt điện khối nhà số 1, tầng 2–3", body: "Bảo trì tủ điện từ 12:00 đến 13:00.", ago: 384, recipients: 860 },
    { kind: "CLASS", level: "INFO", area: "Lớp 23KT2", title: "Workshop đổi sang phòng P.308", body: "Máy chiếu P.302 đang sửa – lớp chuyển sang P.308.", ago: 15, recipients: 42 },
  ] as const;
  for (const [n, r] of rows.entries()) {
    const id = `ALERT-${String(n + 40).padStart(4, "0")}`;
    await tx.insert(s.alerts).values({ id, seq: n + 40, kind: r.kind, level: r.level, area: r.area, title: r.title, body: r.body, recipients: r.recipients, createdBy: "u-ql1", createdAt: at(r.ago) });
    await tx.insert(s.auditLogs).values({ actorId: "u-ql1", actorLabel: "Phòng Quản trị", action: "alert.send", objectType: "alert", objectId: id, diff: { kind: r.kind, area: r.area, recipients: r.recipients }, at: at(r.ago) });
  }
  await tx.execute(sql`SELECT setval(pg_get_serial_sequence('alerts', 'seq'), ${40 + rows.length - 1})`);
}

async function insertBookingsAndMaintenance(tx: Tx, now: number) {
  const today = new Date(now).toISOString().slice(0, 10);
  const bookingRows = [
    { id: "BK-0001", seq: 1, targetType: "ROOM" as const, roomCode: "P. Studio", equipmentCode: null, requesterId: "u-gv1", date: today, startMin: 8 * 60, endMin: 11 * 60, purpose: "Đồ án 3 · 23KT1", attendees: 25, via: "Web", status: "APPROVED" as const, reviewedBy: "u-ql1" },
    { id: "BK-0002", seq: 2, targetType: "ROOM" as const, roomCode: "P. Studio", equipmentCode: null, requesterId: "u-sv1", date: today, startMin: 14 * 60, endMin: 16 * 60, purpose: "Làm đồ án nhóm 5 người", attendees: 5, via: "Trợ lý AI", status: "PENDING" as const, reviewedBy: null },
    { id: "BK-0003", seq: 3, targetType: "ROOM" as const, roomCode: "Phòng Lab", equipmentCode: null, requesterId: "u-gv1", date: today, startMin: 13 * 60, endMin: 17 * 60, purpose: "Workshop Revit CLB BIM", attendees: 35, via: "Web", status: "PENDING" as const, reviewedBy: null },
    { id: "BK-0004", seq: 4, targetType: "ROOM" as const, roomCode: "P.205", equipmentCode: null, requesterId: "u-sv1", date: today, startMin: 15 * 60, endMin: 18 * 60, purpose: "Họp nhóm thi thiết kế", attendees: 6, via: "PWA", status: "PENDING" as const, reviewedBy: null },
  ];
  await tx.insert(s.bookings).values(bookingRows);
  await tx.execute(sql`SELECT setval(pg_get_serial_sequence('bookings', 'seq'), ${bookingRows.length})`);

  const day = (offset: number) => new Date(now + offset * 86_400_000).toISOString().slice(0, 10);
  const plans = [
    { id: "MP-0001", groupName: "Máy chiếu", kind: "av" as const, deviceCount: 86, cycleDays: 90, cycleLabel: "3 tháng", nextDate: day(3), assigneeTeam: "KTV âm thanh – hình ảnh", progressPct: 50 },
    { id: "MP-0002", groupName: "Điều hoà", kind: "lanh" as const, deviceCount: 142, cycleDays: 180, cycleLabel: "6 tháng", nextDate: day(2), assigneeTeam: "Tổ điện lạnh", progressPct: 40 },
    { id: "MP-0003", groupName: "Bình chữa cháy", kind: "pccc" as const, deviceCount: 210, cycleDays: 180, cycleLabel: "6 tháng", nextDate: day(1), assigneeTeam: "Đội PCCC", progressPct: 100 },
    { id: "MP-0004", groupName: "Tủ điện tầng", kind: "dien" as const, deviceCount: 38, cycleDays: 30, cycleLabel: "1 tháng", nextDate: day(0), assigneeTeam: "Tổ điện", progressPct: 100 },
  ];
  await tx.insert(s.maintenancePlans).values(plans);

  const tasks = [
    { id: "MT-0001", seq: 1, planId: "MP-0004", title: "Kiểm tra tủ điện tầng 1–4", kind: "dien" as const, scheduledDate: day(0), scheduledTime: "08:00", assigneeTeam: "Tổ điện", status: "DONE" as const, source: "PLAN", completedAt: new Date(now) },
    { id: "MT-0002", seq: 2, planId: "MP-0003", title: "Bình chữa cháy khu xưởng", kind: "pccc" as const, scheduledDate: day(1), scheduledTime: "09:00", assigneeTeam: "Đội PCCC", status: "DONE" as const, source: "PLAN", completedAt: new Date(now) },
    { id: "MT-0003", seq: 3, planId: "MP-0002", title: "Vệ sinh điều hoà P.302–P.312", kind: "lanh" as const, scheduledDate: day(2), scheduledTime: "07:00", assigneeTeam: "Tổ điện lạnh", status: "SCHEDULED" as const, source: "PLAN" },
    { id: "MT-0004", seq: 4, planId: "MP-0001", title: "Máy chiếu tầng 3 (14)", kind: "av" as const, scheduledDate: day(3), scheduledTime: "13:30", assigneeTeam: "KTV âm thanh – hình ảnh", status: "SCHEDULED" as const, source: "PLAN" },
    { id: "MT-0005", seq: 5, planId: "MP-0001", title: "Bảo trì máy chiếu P.203", kind: "av" as const, scheduledDate: day(4), scheduledTime: "09:00", assigneeTeam: "KTV âm thanh – hình ảnh", status: "DONE" as const, source: "PLAN", completedAt: new Date(now) },
  ];
  await tx.insert(s.maintenanceTasks).values(tasks);
  await tx.execute(sql`SELECT setval(pg_get_serial_sequence('maintenance_tasks', 'seq'), ${tasks.length})`);
}

async function insertOutOfScopeSeed(tx: Tx, now: number) {
  const today = new Date(now).toISOString().slice(0, 10);
  const day = (offset: number) => new Date(now + offset * 86_400_000).toISOString().slice(0, 10);

  const evRows = [
    {
      id: "EV-0001",
      slug: "workshop-thiet-ke",
      type: "Workshop" as const,
      org: "Khoa Kiến trúc",
      title: "Workshop thiết kế kiến trúc",
      eventDate: today,
      timeLabel: "14:00 – 16:30",
      place: "P.308 · Tầng 3, khối nhà số 1",
      placeNote: "Đã đổi từ P.302 do sự cố thiết bị",
      capacity: 60,
      description: "Thực hành phát triển ý tưởng mặt bằng và khối công trình theo nhóm. Tham gia được ghi nhận hoạt động rèn luyện.",
      status: "ONGOING",
      aiSummary: "Phòng đã đổi từ P.302 sang P.308, người đăng ký đã nhận thông báo.",
      createdBy: "u-ql1",
    },
    {
      id: "EV-0002",
      slug: "trien-lam-do-an",
      type: "Triển lãm" as const,
      org: "Nhà trường",
      title: "Triển lãm đồ án tốt nghiệp K2021",
      eventDate: day(7),
      timeLabel: "Cả ngày",
      place: "Hội trường P.101 · Tầng 1",
      placeNote: null,
      capacity: 200,
      description: "Trưng bày đồ án tốt nghiệp xuất sắc của sinh viên khoá 2021 các ngành Kiến trúc, Quy hoạch và Nội thất.",
      status: "OPEN",
      aiSummary: "Đăng ký tăng mạnh từ sinh viên khoa Kiến trúc và Quy hoạch.",
      createdBy: "u-ql1",
    },
    {
      id: "EV-0003",
      slug: "kien-truc-xanh",
      type: "Hội thảo" as const,
      org: "Phòng KHCN",
      title: "Kiến trúc xanh và đô thị bền vững",
      eventDate: day(12),
      timeLabel: "08:00 – 11:30",
      place: "Hội trường P.101 · Tầng 1",
      placeNote: null,
      capacity: 300,
      description: "Hội thảo khoa học với báo cáo viên từ các hội nghề nghiệp về vật liệu xanh và quy hoạch thích ứng biến đổi khí hậu.",
      status: "OPEN",
      aiSummary: "Chủ đề nhận được nhiều quan tâm từ giảng viên và sinh viên năm cuối.",
      createdBy: "u-ql1",
    },
  ];
  await tx.insert(s.events).values(evRows);
  await tx.insert(s.eventRegistrations).values([
    { eventId: "EV-0001", userId: "u-sv1", status: "REGISTERED" },
    { eventId: "EV-0001", userId: "u-gv1", status: "CHECKED_IN", checkedInAt: new Date(now - 30 * 60_000) },
    { eventId: "EV-0002", userId: "u-gv1", status: "REGISTERED" },
  ]);

  await tx.insert(s.attendanceSessions).values([
    { id: "AS-0001", seq: 1, subject: "Đồ án kiến trúc 3", roomCode: "P.203", lecturerId: "u-gv1", sessionDate: today, timeLabel: "07:30 – 11:00", totalStudents: 45, requireGps: true, secret: "seed-secret-1", active: false, endedAt: new Date(now - 120 * 60_000) },
    { id: "AS-0002", seq: 2, subject: "Workshop thiết kế kiến trúc", roomCode: "P.308", lecturerId: "u-gv1", sessionDate: today, timeLabel: "14:00 – 16:30", totalStudents: 60, requireGps: true, secret: "seed-secret-2", active: true },
  ]);
  await tx.execute(sql`SELECT setval(pg_get_serial_sequence('attendance_sessions', 'seq'), 2)`);
  await tx.insert(s.attendanceRecords).values([
    { sessionId: "AS-0001", studentId: "u-sv1", status: "PRESENT", via: "QR", checkedInAt: new Date(now - 240 * 60_000) },
  ]);

  const lfRows = [
    { id: "LF-0001", seq: 1, kind: "FOUND" as const, title: "Thẻ sinh viên", place: "Thư viện, tầng 8", status: "KEEPING" as const, reporterId: "u-ql1" },
    { id: "LF-0002", seq: 2, kind: "FOUND" as const, title: "Bút kỹ thuật 0.3", place: "P. Studio, tầng 2", status: "KEEPING" as const, reporterId: "u-gv1" },
    { id: "LF-0003", seq: 3, kind: "FOUND" as const, title: "Thước T 60 cm", place: "Xưởng điêu khắc 2", status: "RETURNED" as const, reporterId: "u-ql1", resolvedBy: "u-ql1", resolvedAt: new Date(now - DAY) },
    { id: "LF-0004", seq: 4, kind: "SEEKING" as const, title: "Ổ cứng ngoài 1TB", place: "Có thể ở P.205", status: "SEEKING" as const, reporterId: "u-sv1" },
    { id: "LF-0005", seq: 5, kind: "SEEKING" as const, title: "Mô hình gỗ tỉ lệ 1:100", place: "Hội trường P.101", status: "SEEKING" as const, reporterId: "u-sv1" },
  ];
  await tx.insert(s.lostFoundItems).values(lfRows);
  await tx.execute(sql`SELECT setval(pg_get_serial_sequence('lost_found_items', 'seq'), ${lfRows.length})`);

  await tx.insert(s.deviceLoans).values([
    {
      room: "P.302 – Workshop thiết kế",
      receiveAt: "13:45 · 07/12",
      returnAt: "16:45 · 07/12",
      items: [
        { name: "Máy chiếu di động Epson", qty: 1 },
        { name: "Loa kéo + micro không dây", qty: 1 },
      ],
      requesterName: "TS. Đỗ Thanh Tùng",
      status: "approved",
    },
  ]);
}

/**
 * `history`: nạp thêm 109 sự cố đã đóng trong 120 ngày (SC-0001 … SC-0109) cho màn Hiệu quả vận hành.
 * `pnpm db:seed` bật mặc định (tắt bằng SEED_HISTORY=0); test gọi seed() không kèm lịch sử để số đếm ổn định.
 */
export async function seed(url?: string, opts: { history?: boolean } = {}) {
  const pool = createPool(url);
  const db = drizzle(pool, { schema: s });
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  try {
    await db.transaction(async (tx) => {
      await tx.execute(
        sql`TRUNCATE device_loans, lost_found_items, attendance_records, attendance_sessions, event_registrations, events, maintenance_tasks, maintenance_plans, bookings, alert_acks, alerts, audit_logs, outbox_events, idempotency_keys, messages, incident_status_events, incidents, equipment, rooms, staff, users, categories, sla_policies, app_settings RESTART IDENTITY CASCADE`,
      );
      await tx.insert(s.users).values(SEED_USERS.map((u) => ({ ...u, passwordHash: hash })));
      await tx.insert(s.staff).values(STAFF);
      await tx.insert(s.rooms).values(ROOMS);
      await tx.insert(s.equipment).values([...EQUIPMENT]);
      await tx.insert(s.categories).values(CATEGORIES.map((c) => ({ ...c, keywords: [...c.keywords] })));
      await tx.insert(s.slaPolicies).values([...SLA]);

      const now = Date.now();
      await insertIncidents(tx, now);
      await insertAlerts(tx, now);
      await insertBookingsAndMaintenance(tx, now);
      await insertOutOfScopeSeed(tx, now);
      if (opts.history) await insertHistory(tx, now);
    });
  } finally {
    await pool.end();
  }
}

// So sánh qua pathToFileURL như migrate.ts: chuỗi `file://${argv[1]}` sai trên Windows (C:\… → file:///C:/…) nên seed không chạy
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const history = process.env.SEED_HISTORY !== "0";
  await seed(undefined, { history });
  console.log(`Đã nạp dữ liệu demo${history ? " + lịch sử 120 ngày" : ""} · mật khẩu chung: ${DEMO_PASSWORD}`);
}
