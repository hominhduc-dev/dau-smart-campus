/**
 * Lịch sử sự cố đã đóng trong 120 ngày (SC-0001 … SC-0109) cho màn Hiệu quả vận hành (FR-ADM-07).
 * Tất định: cùng `seed` → cùng dữ liệu (không dùng Math.random). Dữ liệu mô phỏng, không phải số liệu thật của trường.
 *
 * Mỗi sự cố đi đủ vòng đời NEW → ASSIGNED → ACCEPTED → IN_PROGRESS (→ ON_HOLD) → AWAITING_CONFIRMATION → RESOLVED,
 * có một phần bị trả việc, bị người báo trả lại, hoặc quá hạn (OVERDUE đặt đúng lúc đồng hồ SLA vượt hạn,
 * đồng hồ dừng khi ON_HOLD và AWAITING_CONFIRMATION như SLA engine).
 * Không ghi outbox: relay sẽ phát lại hàng trăm sự kiện cũ khi khởi động.
 */
import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { ROOMS } from "./rooms.data.js";
import * as s from "./schema.js";
import type { CategoryCode, IncidentStatus, Priority } from "./schema.js";

type Tx = Parameters<Parameters<NodePgDatabase<typeof s>["transaction"]>[0]>[0];

export const HISTORY_COUNT = 109;
const HISTORY_DAYS = 120;
const SLA_MIN: Record<Priority, number> = { EMERGENCY: 30, HIGH: 240, MEDIUM: 1440, LOW: 4320 };
const RUNNING: IncidentStatus[] = ["NEW", "ASSIGNED", "ACCEPTED", "IN_PROGRESS"];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rng = () => number;
function pick<T>(r: Rng, items: [T, number][]): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let u = r() * total;
  for (const [v, w] of items) if ((u -= w) < 0) return v;
  return items[items.length - 1][0];
}
/** Log-normal quanh trung vị `median` (phút), độ phân tán sigma */
const around = (r: Rng, median: number, sigma = 0.5) => {
  const z = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  return Math.max(1, Math.round(median * Math.exp(sigma * z)));
};

/** Tiêu đề theo danh mục; thiết bị gắn kèm (mã thiết bị phải thuộc đúng phòng) */
const TITLES: Record<CategoryCode, string[]> = {
  AV: ["Máy chiếu không lên hình", "Loa trợ giảng rè", "Micro không dây mất tín hiệu", "Mất tín hiệu HDMI", "Máy chiếu lệch màu"],
  ELECTRIC: ["Đèn trần nhấp nháy", "Ổ cắm không có điện", "Aptomat phòng nhảy liên tục", "Công tắc đèn bị lỏng"],
  HVAC: ["Điều hoà không mát", "Điều hoà chảy nước", "Quạt trần kêu to", "Điều hoà báo lỗi đèn đỏ"],
  IT: ["Wifi phòng chập chờn", "Máy tính giảng viên không khởi động", "Máy in không nhận lệnh", "Mất mạng dây"],
  WATER: ["Vòi nước rò rỉ", "Bồn rửa bị tắc", "Ống nước dưới bồn rò", "Bồn cầu xả không ngừng"],
  FACILITY: ["Ghế sinh viên gãy chân", "Cửa phòng kẹt khoá", "Rèm cửa rách", "Máy in 3D kẹt sợi"],
  SAFETY: ["Mùi khét ở bảng điện", "Khói từ ổ cắm", "Bình chữa cháy hết hạn"],
};
const EQUIPMENT_BY_CAT: Partial<Record<CategoryCode, [string, string][]>> = {
  AV: [
    ["TB-P302-01", "P.302"],
    ["TB-P302-01", "P.302"],
    ["TB-P203-01", "P.203"],
    ["TB-P302-03", "P.302"],
  ],
  HVAC: [["TB-P302-02", "P.302"]],
  ELECTRIC: [["TB-P302-04", "P.302"]],
  FACILITY: [["TB-X1-3D02", "Xưởng điêu khắc 1"]],
};
/** KTV chính theo danh mục và người thay thế (theo kỹ năng ở bảng staff) */
const TECH: Record<CategoryCode, [string, string]> = {
  AV: ["u-ktv1", "s-g"],
  ELECTRIC: ["s-d", "u-ktv2"],
  HVAC: ["s-c", "s-d"],
  IT: ["s-g", "u-ktv1"],
  WATER: ["u-ktv2", "s-d"],
  FACILITY: ["s-e", "u-ktv2"],
  SAFETY: ["s-d", "s-c"],
};
/** Thời gian sửa trung vị (phút) theo danh mục */
const REPAIR_MIN: Record<CategoryCode, number> = { AV: 35, ELECTRIC: 45, HVAC: 70, IT: 40, WATER: 50, FACILITY: 55, SAFETY: 25 };
const MATERIALS: Record<CategoryCode, string[]> = {
  AV: ["Cáp HDMI 3 m", "Bóng đèn máy chiếu", "Pin micro AA"],
  ELECTRIC: ["Bóng LED tuýp 18 W", "Ổ cắm âm tường", "Aptomat 20 A"],
  HVAC: ["Gas R32", "Ống thoát nước 16 mm", "Tụ quạt 2 µF"],
  IT: ["Dây mạng Cat6 5 m", "Hạt mạng RJ45"],
  WATER: ["Gioăng cao su", "Vòi rửa inox", "Băng tan"],
  FACILITY: ["Ốc vít M6", "Ổ khoá cửa", "Sợi PLA 1 kg"],
  SAFETY: ["Bình bột ABC 4 kg"],
};
const CLASSROOMS = ROOMS.filter((r) => ["Phòng học lý thuyết", "Phòng máy tính", "Phòng thực hành", "Studio thiết kế", "Hội trường"].includes(r.kind)).map((r) => r.code);
const WC = ROOMS.filter((r) => r.kind === "Nhà vệ sinh").map((r) => r.code);
const WORKSHOPS = ROOMS.filter((r) => r.kind === "Xưởng thực hành").map((r) => r.code);

export interface HistoryIncident {
  id: string;
  title: string;
  roomCode: string;
  equipmentCode: string | null;
  reporterId: string;
  assigneeId: string;
  category: CategoryCode;
  priority: Priority;
  aiSource: "LLM" | "RULE_FALLBACK";
  aiConfidence: number;
  createdAt: Date;
  resolvedAt: Date;
  slaDeadline: Date;
  slaWarnedAt: Date | null;
  escalationLevel: number;
  rating: number | null;
  /** [trạng thái, thời điểm, người thực hiện (id) hoặc null = hệ thống, ghi chú] */
  events: [IncidentStatus, Date, string | null, string?][];
  reports: { technicianId: string; outcome: "FIXED" | "ON_HOLD" | "RETURNED"; note: string; materials: { name: string; qty: number }[]; workMin: number | null; at: Date }[];
}

/** Sinh lịch sử – thuần, chỉ phụ thuộc `now` và `seed` */
export function generateHistory(now: number, seed = 20261207): HistoryIncident[] {
  const r = mulberry32(seed);
  const DAY = 86_400_000;
  // Thời điểm tạo: ngày bất kỳ trong 120 ngày (bỏ 2 ngày gần nhất để mọi sự cố đã đóng), Chủ nhật ít hơn, 07:00–20:00
  const starts: number[] = [];
  while (starts.length < HISTORY_COUNT) {
    // làm tròn xuống theo ngày có thể lùi thêm tới 1 ngày → lấy trong (HISTORY_DAYS − 3) ngày để không lọt ra ngoài kỳ "Học kỳ"
    const day = Math.floor(now / DAY - 2 - r() * (HISTORY_DAYS - 3));
    const weekday = new Date(day * DAY).getUTCDay();
    if (weekday === 0 && r() < 0.8) continue;
    // giờ Việt Nam = UTC+7
    const minuteOfDay = (7 + r() * 13) * 60;
    starts.push(day * DAY + (minuteOfDay - 7 * 60) * 60_000);
  }
  starts.sort((a, b) => a - b);

  return starts.map((start, n) => {
    const category = pick<CategoryCode>(r, [
      ["AV", 28],
      ["ELECTRIC", 18],
      ["HVAC", 15],
      ["IT", 14],
      ["WATER", 10],
      ["FACILITY", 12],
      ["SAFETY", 3],
    ]);
    const priority: Priority =
      category === "SAFETY" ? "EMERGENCY" : pick(r, [["HIGH", category === "ELECTRIC" ? 40 : 22], ["MEDIUM", 52], ["LOW", category === "FACILITY" ? 40 : 20]] as [Priority, number][]);
    const withEquipment = EQUIPMENT_BY_CAT[category] && r() < 0.45;
    const [equipmentCode, eqRoom] = withEquipment ? EQUIPMENT_BY_CAT[category]![Math.floor(r() * EQUIPMENT_BY_CAT[category]!.length)] : [null, null];
    const pool = category === "WATER" ? WC : category === "FACILITY" && r() < 0.3 ? WORKSHOPS : CLASSROOMS;
    const roomCode = eqRoom ?? pool[Math.floor(r() * pool.length)];
    const titles = TITLES[category];
    const title = equipmentCode === "TB-X1-3D02" ? "Máy in 3D kẹt sợi" : titles[Math.floor(r() * titles.length)];
    const [main, alt] = TECH[category];
    let tech = r() < 0.85 ? main : alt;

    // Dựng dòng thời gian, theo dõi đồng hồ SLA (chỉ chạy ở RUNNING)
    const events: HistoryIncident["events"] = [];
    const reports: HistoryIncident["reports"] = [];
    let t = start;
    let status: IncidentStatus = "NEW";
    let clock = 0;
    let overdueAt: number | null = null;
    let warnAt: number | null = null;
    let afterOverdue = 0;
    const sla = SLA_MIN[priority];
    const push = (to: IncidentStatus, who: string | null, note?: string) => {
      events.push([to, new Date(t), who, note]);
      if (to !== "OVERDUE") status = to;
    };
    /** Ở trạng thái hiện tại thêm `min` phút; đồng hồ vượt mốc 75% / hạn thì ghi lại đúng thời điểm */
    const stay = (min: number) => {
      if (RUNNING.includes(status)) {
        if (warnAt === null && clock + min >= 0.75 * sla) warnAt = t + (0.75 * sla - clock) * 60_000;
        if (overdueAt === null && clock + min > sla) {
          overdueAt = t + (sla - clock) * 60_000;
          events.push(["OVERDUE", new Date(overdueAt), null, "Quá hạn SLA – chuyển cấp trưởng tổ"]);
          afterOverdue += clock + min - sla;
        } else if (overdueAt !== null) afterOverdue += min;
        clock += min;
      }
      t += min * 60_000;
    };
    // Phần lớn do Phòng Quản trị ghi nhận qua điện thoại, để màn "Yêu cầu của tôi" của tài khoản demo không quá dài
    const reporterId = pick(r, [["u-ql1", 60], ["u-gv1", 25], ["u-sv1", 15]] as [string, number][]);
    push("NEW", reporterId);

    // Chờ điều phối: khẩn vài phút; báo sau 17:00 có thể chờ tới sáng hôm sau
    const hourVn = (new Date(start).getUTCHours() + 7) % 24;
    stay(priority === "EMERGENCY" ? around(r, 4, 0.4) : hourVn >= 17 && r() < 0.5 ? around(r, 14 * 60, 0.15) : around(r, 22, 0.7));
    push("ASSIGNED", "u-ql1", tech);
    // KTV trả việc (không đúng chuyên môn) → điều phối giao người khác
    if (r() < 0.05) {
      stay(around(r, 8));
      push("ACCEPTED", tech);
      stay(around(r, 15));
      reports.push({ technicianId: tech, outcome: "RETURNED", note: "Cần tổ khác xử lý, không đúng chuyên môn", materials: [], workMin: null, at: new Date(t) });
      push("NEW", tech, "Không đúng chuyên môn");
      tech = tech === main ? alt : main;
      stay(around(r, 12));
      push("ASSIGNED", "u-ql1", tech);
    }
    stay(priority === "EMERGENCY" ? around(r, 2, 0.4) : around(r, 8, 0.6));
    push("ACCEPTED", tech);
    stay(priority === "EMERGENCY" ? around(r, 5, 0.3) : around(r, 12, 0.5));
    push("IN_PROGRESS", tech);
    let repair = around(r, REPAIR_MIN[category], 0.55);
    const used = MATERIALS[category];
    // Tạm hoãn chờ linh kiện (không được từ OVERDUE – lúc đó KTV làm tiếp luôn)
    if (priority !== "EMERGENCY" && r() < 0.12) {
      const before = Math.round(repair * 0.4);
      stay(before);
      repair -= before;
      if (overdueAt === null) {
        const part = used[Math.floor(r() * used.length)];
        reports.push({ technicianId: tech, outcome: "ON_HOLD", note: `Chờ linh kiện: ${part}`, materials: [], workMin: before, at: new Date(t) });
        push("ON_HOLD", tech, `Chờ linh kiện: ${part}`);
        stay(around(r, 36 * 60, 0.5));
        push("IN_PROGRESS", tech);
      }
    }
    const fix = (workMin: number) => {
      stay(workMin);
      const mats = r() < 0.6 ? [{ name: used[Math.floor(r() * used.length)], qty: 1 + Math.floor(r() * 2) }] : [];
      reports.push({ technicianId: tech, outcome: "FIXED", note: "Đã kiểm tra và khắc phục, thiết bị hoạt động bình thường", materials: mats, workMin, at: new Date(t) });
      push("AWAITING_CONFIRMATION", tech);
    };
    fix(repair);
    // Người báo trả lại vì chưa đạt
    const reopen = r() < 0.08;
    if (reopen) {
      stay(around(r, 60, 0.6));
      push("IN_PROGRESS", reporterId, "Vẫn còn lỗi, nhờ kiểm tra lại");
      fix(around(r, 30, 0.5));
    }
    stay(around(r, 90, 0.9));
    push("RESOLVED", reporterId);

    const holdMs = events.reduce((acc, e, k) => (e[0] === "ON_HOLD" ? acc + (events[k + 1][1].getTime() - e[1].getTime()) : acc), 0);
    const breached = overdueAt !== null;
    return {
      id: `SC-${String(n + 1).padStart(4, "0")}`,
      title,
      roomCode,
      equipmentCode,
      reporterId,
      assigneeId: tech,
      category,
      priority,
      aiSource: r() < 0.85 ? "LLM" : "RULE_FALLBACK",
      aiConfidence: Math.round((0.6 + r() * 0.35) * 100) / 100,
      createdAt: new Date(start),
      resolvedAt: new Date(t),
      slaDeadline: new Date(start + sla * 60_000 + holdMs),
      slaWarnedAt: warnAt === null ? null : new Date(warnAt),
      escalationLevel: !breached ? 0 : afterOverdue > 120 ? 2 : 1,
      rating: r() < 0.15 ? null : breached || reopen ? 3 + Math.floor(r() * 2) : r() < 0.7 ? 5 : 4,
      events: events.sort((a, b) => a[1].getTime() - b[1].getTime()),
      reports,
    };
  });
}

const NAMES: Record<string, string> = {
  "u-ql1": "Phòng Quản trị",
  "u-gv1": "TS. Đỗ Thanh Tùng",
  "u-sv1": "Nguyễn Minh Anh",
  "u-ktv1": "Trần Văn B",
  "u-ktv2": "Hoàng Văn F",
  "s-d": "Lê Văn D",
  "s-c": "Ngô Văn C",
  "s-g": "Võ Văn G",
  "s-e": "Phạm Văn E",
};
const SYS = "Hệ thống SLA";

/** Ghi lịch sử vào DB (trong transaction seed): sự cố, lịch sử trạng thái, báo cáo KTV, nhật ký */
export async function insertHistory(tx: Tx, now: number) {
  for (const h of generateHistory(now)) {
    await tx.insert(s.incidents).values({
      id: h.id,
      seq: Number(h.id.slice(3)),
      title: h.title,
      description: h.title,
      roomCode: h.roomCode,
      equipmentCode: h.equipmentCode,
      reporterId: h.reporterId,
      assigneeId: h.assigneeId,
      category: h.category,
      priority: h.priority,
      status: "RESOLVED",
      aiSource: h.aiSource,
      aiConfidence: h.aiConfidence,
      aiNote: "",
      photos: 1,
      rating: h.rating,
      createdAt: h.createdAt,
      updatedAt: h.resolvedAt,
      resolvedAt: h.resolvedAt,
      slaDeadline: h.slaDeadline,
      slaWarnedAt: h.slaWarnedAt,
      escalationLevel: h.escalationLevel,
      version: h.events.length - 1,
    });
    let prev: IncidentStatus | null = null;
    for (const [to, at, who, note] of h.events) {
      const label = who ? NAMES[who] : SYS;
      await tx.insert(s.incidentStatusEvents).values({ incidentId: h.id, from: prev, to, actorId: who, actorLabel: label, note, at });
      await tx.insert(s.auditLogs).values({
        actorId: who,
        actorLabel: label,
        action: to === "NEW" && !prev ? "incident.create" : to === "ASSIGNED" ? "incident.assign" : to === "OVERDUE" ? "sla.breach" : "incident.status_change",
        objectType: "incident",
        objectId: h.id,
        diff: to === "NEW" && !prev ? { roomCode: h.roomCode, category: h.category, priority: h.priority } : { status: [prev, to] },
        at,
      });
      // OVERDUE là trạng thái thật trong DB: chuyển tiếp sau đó đi ra từ OVERDUE
      prev = to;
    }
    for (const w of h.reports) {
      await tx.insert(s.workReports).values({ incidentId: h.id, technicianId: w.technicianId, outcome: w.outcome, note: w.note, materials: w.materials, photos: w.outcome === "FIXED" ? 1 : 0, workMin: w.workMin, createdAt: w.at });
    }
  }
  // Sự cố seed khác dùng mã lớn hơn (SC-0110 trở lên) – giữ sequence ở mức lớn nhất
  await tx.execute(sql`SELECT setval(pg_get_serial_sequence('incidents', 'seq'), GREATEST((SELECT max(seq) FROM incidents), 1))`);
}
