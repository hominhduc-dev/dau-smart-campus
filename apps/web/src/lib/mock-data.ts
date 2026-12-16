/**
 * Dữ liệu giả lập cho demo. Kịch bản: máy chiếu P.302 hỏng trong buổi workshop,
 * KTV xử lý, lớp đổi sang P.308, sau đó có cảnh báo khói ở Xưởng điêu khắc 2.
 * Thời gian cố định (không dùng Date.now) để prerender ổn định.
 */
import type {
  AppNotification,
  Category,
  EmergencyAlert,
  Equipment,
  Incident,
  QueuedReport,
  Room,
  User,
} from "./types";
import { ROOM_CELLS } from "./floorplan";

export const DEMO_NOW = "14:24";

export const USERS: User[] = [
  { id: "u-sv1", name: "Nguyễn Minh Anh", email: "minhanh_230001@dau.edu.vn", role: "STUDENT", unit: "Lớp 23KT2 · Khoa Kiến trúc", initials: "MA" },
  { id: "u-sv-demo", name: "Nguyễn Bảo Minh", email: "sv1@dau.edu.vn", role: "STUDENT", unit: "Lớp 23CNTT1 · Khoa Công nghệ thông tin", initials: "BM" },
  { id: "u-gv1", name: "TS. Đỗ Thanh Tùng", email: "gv@dau.edu.vn", role: "LECTURER", unit: "Khoa Kiến trúc", initials: "TT" },
  { id: "u-ktv1", name: "Trần Văn B", email: "ktv1@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ kỹ thuật âm thanh – hình ảnh", initials: "TB" },
  { id: "u-ktv2", name: "Hoàng Văn F", email: "ktv2@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ điện nước", initials: "HF" },
  { id: "s-d", name: "Lê Văn D", email: "ktv3@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ điện", initials: "LD" },
  { id: "s-c", name: "Ngô Văn C", email: "ktv4@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ điện lạnh", initials: "NC" },
  { id: "s-e", name: "Phạm Văn E", email: "ktv6@dau.edu.vn", role: "TECHNICIAN", unit: "KTV xưởng", initials: "PE" },
  { id: "s-lc1", name: "Nguyễn Thị Lan", email: "lc1@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ vệ sinh – hậu cần", initials: "NL" },
  { id: "s-lc2", name: "Trần Thị Mai", email: "lc2@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ vệ sinh – hậu cần", initials: "TM" },
  { id: "s-lc3", name: "Lê Thị Hoa", email: "lc3@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ vệ sinh – hậu cần", initials: "LH" },
  { id: "u-ql1", name: "Phòng Quản trị", email: "ql1@dau.edu.vn", role: "MANAGER", unit: "Phòng Quản trị", initials: "QT" },
];

export const userById = (id?: string) => USERS.find((u) => u.id === id);

export const ROOMS: Room[] = [
  { slug: "p302", code: "P.302", floor: 3, block: "Khối nhà số 1", side: "dãy phía cổng", kind: "Phòng học lý thuyết", capacity: 60, inClass: { title: "Workshop thiết kế kiến trúc", time: "14:00 – 16:30" } },
  { slug: "p304", code: "P.304", floor: 3, block: "Khối nhà số 1", side: "dãy phía cổng", kind: "Phòng học lý thuyết", capacity: 60, inClass: { title: "Lịch sử kiến trúc", time: "13:30 – 15:30" } },
  { slug: "p308", code: "P.308", floor: 3, block: "Khối nhà số 1", side: "dãy phía cổng", kind: "Phòng học lý thuyết", capacity: 60 },
  { slug: "p203", code: "P.203", floor: 2, block: "Khối nhà số 1", side: "dãy phía sau", kind: "Phòng học lý thuyết", capacity: 80 },
  { slug: "studio", code: "P. Studio", floor: 2, block: "Khối nhà số 1", side: "dãy phía sau", kind: "Studio thiết kế", capacity: 30 },
  { slug: "hoi-truong-101", code: "Hội trường P.101", floor: 1, block: "Khối nhà số 2", side: "dãy phía cổng", kind: "Hội trường", capacity: 300 },
  { slug: "xuong-dieu-khac-2", code: "Xưởng điêu khắc 2", floor: 1, block: "Khối nhà số 2", side: "dãy phía sau", kind: "Xưởng thực hành" },
  { slug: "thu-vien", code: "Thư viện", floor: 8, block: "Khối nhà số 2", side: "dãy phía cổng", kind: "Thư viện" },
];

/**
 * Mọi phòng của toà nhà – cố định theo sơ đồ mặt bằng (D20), khớp bảng `rooms` của API.
 * Phòng có trong ROOMS bổ sung dữ liệu demo (loại phòng, sức chứa, lớp đang học).
 */
export const ALL_ROOMS: Room[] = ROOM_CELLS.map((c) => {
  const demo = ROOMS.find((r) => r.code === c.code);
  // Vị trí luôn theo sơ đồ; loại phòng, sức chứa, lớp đang học theo dữ liệu demo nếu có
  return { kind: c.kind, ...demo, slug: c.slug, code: c.code, floor: c.floor, block: c.block, side: c.side };
});

export const roomByCode = (code: string) => ALL_ROOMS.find((r) => r.code === code);
export const roomBySlug = (slug: string) => ALL_ROOMS.find((r) => r.slug === slug);

export const EQUIPMENT: Equipment[] = [
  { code: "TB-P302-01", name: "Máy chiếu Epson EB-X51", roomCode: "P.302", status: "BROKEN", failures90d: 5 },
  { code: "TB-P302-02", name: "Điều hoà Daikin 2 HP", roomCode: "P.302", status: "OK", failures90d: 1 },
  { code: "TB-P302-03", name: "Loa trợ giảng", roomCode: "P.302", status: "OK", failures90d: 0 },
  { code: "TB-P302-04", name: "Bộ đèn LED trần (12)", roomCode: "P.302", status: "OK", failures90d: 2 },
  { code: "TB-P203-01", name: "Máy chiếu Panasonic PT-LB", roomCode: "P.203", status: "OK", failures90d: 0 },
];

export const equipmentByCode = (code?: string) => EQUIPMENT.find((e) => e.code === code);

export const CATEGORIES: Category[] = [
  { code: "ELECTRIC", name: "Điện", team: "Tổ điện", defaultPriority: "HIGH", keywords: ["chập", "cháy", "tia lửa", "mất điện", "ổ cắm"] },
  { code: "WATER", name: "Nước", team: "Tổ điện nước", defaultPriority: "MEDIUM", keywords: ["rò", "tràn", "tắc", "vòi", "ống"] },
  { code: "AV", name: "Âm thanh – hình ảnh", team: "KTV AV", defaultPriority: "MEDIUM", keywords: ["máy chiếu", "loa", "micro", "màn hình"] },
  { code: "HVAC", name: "Điện lạnh", team: "Tổ điện lạnh", defaultPriority: "MEDIUM", keywords: ["điều hoà", "quạt", "nóng", "kêu to"] },
  { code: "IT", name: "Mạng & CNTT", team: "Tổ CNTT", defaultPriority: "MEDIUM", keywords: ["wifi", "mạng", "máy tính", "máy in"] },
  { code: "SAFETY", name: "An toàn", team: "Đội PCCC", defaultPriority: "EMERGENCY", keywords: ["khói", "cháy", "mùi khét", "sập", "điện giật"] },
  { code: "FACILITY", name: "Nội thất & vệ sinh", team: "Tổ vệ sinh – hậu cần", defaultPriority: "LOW", keywords: ["bàn", "ghế", "cửa", "rác", "bẩn"] },
];

export const categoryByCode = (code: string) => CATEGORIES.find((c) => c.code === code);

/** SLA mặc định theo mức ưu tiên (giờ) – chỉnh ở màn Cấu hình SLA */
export const SLA_HOURS = { EMERGENCY: 0.5, HIGH: 4, MEDIUM: 24, LOW: 72 } as const;

export const INCIDENTS: Incident[] = [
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
    ai: { category: "AV", priority: "HIGH", confidence: 0.91, source: "LLM", note: "Thiết bị hỏng 5 lần/3 tháng — đề xuất thay thế. Đã gộp 2 báo cáo trùng.", hint: "đèn đỏ nhấp nháy thường do bóng đèn hết tuổi thọ. Mang theo bóng thay thế ELPLP97." },
    createdAt: "14:06",
    slaDeadline: "15:06",
    slaRemainingMin: 42,
    duplicates: 2,
    photos: 2,
    history: [
      { status: "NEW", at: "14:06", by: "Nguyễn Minh Anh" },
      { status: "ASSIGNED", at: "14:07", by: "Hệ thống điều phối", note: "Trần Văn B · điểm 0,86" },
    ],
    messages: [
      { id: "m1", kind: "system", text: "Hệ thống đã tạo luồng trao đổi cho sự cố #SC-0128", at: "14:06" },
      { id: "m2", kind: "user", authorId: "u-sv1", text: "Máy chiếu không lên hình, lớp đang workshop ạ.", at: "14:06", photo: true },
      { id: "m3", kind: "user", authorId: "u-ql1", authorLabel: "Điều phối · Phòng Quản trị", text: "Đã phân công KTV Trần Văn B, dự kiến có mặt trong 15 phút.", at: "14:07" },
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
    ai: { category: "WATER", priority: "HIGH", confidence: 0.88, source: "LLM", note: "Gần ổ điện hành lang — cần ngắt điện khu vực trước khi xử lý." },
    createdAt: "13:52",
    slaDeadline: "17:52",
    slaRemainingMin: 75,
    duplicates: 0,
    photos: 1,
    history: [{ status: "NEW", at: "13:52", by: "TS. Đỗ Thanh Tùng" }],
    messages: [{ id: "m1", kind: "system", text: "Hệ thống đã tạo luồng trao đổi cho sự cố #SC-0127", at: "13:52" }],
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
    ai: { category: "ELECTRIC", priority: "HIGH", confidence: 0.94, source: "LLM", note: "Quá hạn SLA 20 phút — đã tự động chuyển cấp cho trưởng tổ điện." },
    createdAt: "09:10",
    slaDeadline: "14:04",
    slaRemainingMin: -20,
    duplicates: 0,
    photos: 1,
    history: [
      { status: "NEW", at: "09:10", by: "TS. Đỗ Thanh Tùng" },
      { status: "ASSIGNED", at: "09:12", by: "Hệ thống điều phối", note: "Lê Văn D" },
      { status: "OVERDUE", at: "14:04", by: "SLA engine", note: "Chuyển cấp bậc 2" },
    ],
    messages: [],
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
    createdAt: "08:30",
    slaDeadline: "Ngày mai 08:30",
    slaRemainingMin: 1086,
    duplicates: 1,
    photos: 1,
    history: [
      { status: "NEW", at: "08:30", by: "Nguyễn Minh Anh" },
      { status: "ASSIGNED", at: "08:32", by: "Hệ thống điều phối" },
      { status: "IN_PROGRESS", at: "12:40", by: "Trần Văn B" },
      { status: "AWAITING_CONFIRMATION", at: "13:10", by: "Trần Văn B", note: "Đã thay 2 bóng LED" },
    ],
    messages: [],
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
    createdAt: "Hôm qua",
    slaDeadline: "—",
    slaRemainingMin: 0,
    duplicates: 0,
    photos: 1,
    history: [{ status: "RESOLVED", at: "Hôm qua", by: "Hoàng Văn F" }],
    messages: [],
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
    createdAt: "11:20",
    slaDeadline: "17:29",
    slaRemainingMin: 185,
    duplicates: 0,
    photos: 0,
    history: [
      { status: "NEW", at: "11:20", by: "TS. Đỗ Thanh Tùng" },
      { status: "ASSIGNED", at: "11:22", by: "Hệ thống điều phối" },
      { status: "IN_PROGRESS", at: "13:45", by: "Trần Văn B" },
    ],
    messages: [],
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
    ai: { category: "HVAC", priority: "MEDIUM", confidence: 0.82, source: "LLM", note: "Lịch bảo trì định kỳ dự kiến 09/12 — có thể gộp xử lý." },
    createdAt: "11:40",
    slaDeadline: "17:54",
    slaRemainingMin: 210,
    duplicates: 0,
    photos: 1,
    history: [
      { status: "NEW", at: "11:40", by: "TS. Đỗ Thanh Tùng" },
      { status: "ASSIGNED", at: "11:42", by: "Hệ thống điều phối", note: "Ngô Văn C" },
    ],
    messages: [],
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
    ai: { category: "FACILITY", priority: "LOW", confidence: 0.77, source: "LLM", note: "Ưu tiên thấp, có thể xếp vào đợt sửa chữa nội thất cuối tuần." },
    createdAt: "Hôm qua",
    slaDeadline: "Ngày mai 12:24",
    slaRemainingMin: 1320,
    duplicates: 0,
    photos: 1,
    history: [{ status: "NEW", at: "Hôm qua", by: "TS. Đỗ Thanh Tùng" }],
    messages: [],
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
    ai: { category: "FACILITY", priority: "LOW", confidence: 0.85, source: "LLM", note: "Đã tự khoá lịch đặt thiết bị; 2 người đặt đã được thông báo." },
    createdAt: "Hôm qua",
    slaDeadline: "20:29",
    slaRemainingMin: 365,
    duplicates: 0,
    photos: 1,
    history: [
      { status: "NEW", at: "Hôm qua", by: "TS. Đỗ Thanh Tùng" },
      { status: "ASSIGNED", at: "Hôm qua", by: "Hệ thống điều phối", note: "Phạm Văn E" },
      { status: "IN_PROGRESS", at: "09:20", by: "Phạm Văn E" },
    ],
    messages: [],
  },
  // Việc KTV Trần Văn B đã xong hôm nay (màn "Đã xong hôm nay")
  ...(
    [
      ["SC-0120", "Loa trợ giảng mất tiếng", "P.203", "MEDIUM", "AV", "08:10", 5],
      ["SC-0118", "Máy chiếu lệch màu", "P. Studio", "LOW", "AV", "08:40", 5],
      ["SC-0116", "Ổ cắm bục lỏng", "P.304", "MEDIUM", "ELECTRIC", "09:30", 4],
      ["SC-0113", "Mất tín hiệu HDMI", "P.308", "MEDIUM", "AV", "10:15", 5],
      ["SC-0110", "Đèn bàn giảng viên không sáng", "P.203", "LOW", "ELECTRIC", "11:00", 5],
    ] as const
  ).map(
    ([id, title, roomCode, priority, category, at, rating]): Incident => ({
      id,
      title,
      description: title,
      roomCode,
      reporterId: "u-gv1",
      assigneeId: "u-ktv1",
      priority,
      status: "RESOLVED",
      category,
      createdAt: at,
      slaDeadline: "—",
      slaRemainingMin: 0,
      duplicates: 0,
      photos: 1,
      rating,
      history: [{ status: "RESOLVED", at, by: "Trần Văn B" }],
      messages: [],
    }),
  ),
];

export const NOTIFICATIONS: AppNotification[] = [
  { id: "n1", scope: "Lớp", title: "Workshop đổi sang phòng P.308", day: "Hôm nay", time: "14:25", href: "/incidents/SC-0128", unread: true },
  { id: "n2", scope: "Cá nhân", title: "Sự cố #SC-0128 đã được phân công kỹ thuật viên", day: "Hôm nay", time: "14:07", href: "/incidents/SC-0128", unread: true },
  { id: "n3", scope: "Khu vực", title: "Tạm ngắt điện khối nhà số 1, tầng 2–3, 13:00–15:00", day: "Hôm nay", time: "08:00", href: "/map", unread: false },
  { id: "n4", scope: "Cá nhân", title: "Yêu cầu đặt P. Studio đang chờ duyệt", day: "Hôm nay", time: "11:21", href: "/incidents", unread: false },
  { id: "n5", scope: "Khoa", title: "Lịch bảo vệ đồ án đợt 1 đã được công bố", day: "Hôm qua", time: "16:40", href: "/notifications", unread: false },
  { id: "n6", scope: "Toàn trường", title: "Lịch nghỉ Tết Dương lịch 2027", day: "Hôm qua", time: "09:15", href: "/notifications", unread: false },
];

export const EMERGENCY: EmergencyAlert = {
  id: "ALERT-0042",
  tag: "KHU XƯỞNG",
  headline: "Phát hiện khói tại Xưởng điêu khắc 2",
  zone: "Xưởng điêu khắc 2 · Tầng 1",
  title: "Phát hiện khói tại Xưởng điêu khắc 2. Sơ tán khu xưởng ngay.",
  steps: [
    "Rời khu xưởng bằng lối ra gần nhất, không quay lại lấy đồ.",
    "Không sử dụng thang máy.",
    "Tập trung tại sân trước cổng chính và chờ hướng dẫn.",
  ],
  confirmedBy: "Phòng Quản trị",
  at: "14:32",
};

export const SEED_QUEUE: QueuedReport[] = [
  { idempotencyKey: "a3f1c9e2-5b7d-4e11-9a0c-2f6d8b1477c2", title: "Máy cắt laser không khởi động", roomCode: "Xưởng điêu khắc 1", photos: 2, sizeMb: 3.4, createdAt: "14:41" },
  { idempotencyKey: "5d0e7b21-9c4a-4f3e-b8d1-6a2c90f3e415", title: "Ổ cắm bàn số 3 có tia lửa điện", roomCode: "Xưởng điêu khắc 1", photos: 1, sizeMb: 1.2, createdAt: "14:43" },
];
