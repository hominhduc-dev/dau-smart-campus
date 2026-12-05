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

export const DEMO_NOW = "14:24";

export const USERS: User[] = [
  { id: "u-sv1", name: "Nguyễn Minh Anh", email: "minhanh@st.dau.edu.vn", role: "STUDENT", unit: "Lớp 23KT2 · Khoa Kiến trúc", initials: "MA" },
  { id: "u-gv1", name: "TS. Đỗ Thanh Tùng", email: "tung.dt@dau.edu.vn", role: "LECTURER", unit: "Khoa Kiến trúc", initials: "TT" },
  { id: "u-ktv1", name: "Trần Văn B", email: "b.tv@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ kỹ thuật âm thanh – hình ảnh", initials: "TB" },
  { id: "u-ktv2", name: "Hoàng Văn F", email: "f.hv@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ điện nước", initials: "HF" },
  { id: "u-ql1", name: "Phòng Quản trị", email: "quantri@dau.edu.vn", role: "MANAGER", unit: "Phòng Quản trị", initials: "QT" },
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

export const roomByCode = (code: string) => ROOMS.find((r) => r.code === code);
export const roomBySlug = (slug: string) => ROOMS.find((r) => r.slug === slug);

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
  { code: "FACILITY", name: "Nội thất & vệ sinh", team: "Tổ hậu cần", defaultPriority: "LOW", keywords: ["bàn", "ghế", "cửa", "rác", "bẩn"] },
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
    ai: { category: "AV", priority: "HIGH", confidence: 0.91, source: "LLM", note: "Đèn đỏ nhấp nháy thường do bóng đèn hết tuổi thọ. Thiết bị hỏng 5 lần/90 ngày – đề xuất thay thế." },
    createdAt: "14:06",
    slaDeadline: "18:06",
    slaRemainingMin: 222,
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
    ai: { category: "WATER", priority: "HIGH", confidence: 0.88, source: "LLM", note: "Gần ổ điện hành lang – nên ngắt điện khu vực trước khi xử lý." },
    createdAt: "13:52",
    slaDeadline: "17:52",
    slaRemainingMin: 208,
    duplicates: 0,
    photos: 1,
    history: [{ status: "NEW", at: "13:52", by: "TS. Đỗ Thanh Tùng" }],
    messages: [{ id: "m1", kind: "system", text: "Hệ thống đã tạo luồng trao đổi cho sự cố #SC-0127", at: "13:52" }],
  },
  {
    id: "SC-0126",
    title: "Ổ cắm cháy xém",
    description: "Ổ cắm dãy bàn cuối cháy xém, có mùi khét nhẹ.",
    roomCode: "P.304",
    reporterId: "u-gv1",
    assigneeId: "u-ktv2",
    priority: "HIGH",
    status: "OVERDUE",
    category: "ELECTRIC",
    ai: { category: "ELECTRIC", priority: "HIGH", confidence: 0.94, source: "LLM", note: "Quá hạn SLA – đã tự động chuyển cấp cho tổ trưởng tổ điện." },
    createdAt: "09:10",
    slaDeadline: "13:10",
    slaRemainingMin: -74,
    duplicates: 0,
    photos: 1,
    history: [
      { status: "NEW", at: "09:10", by: "TS. Đỗ Thanh Tùng" },
      { status: "ASSIGNED", at: "09:12", by: "Hệ thống điều phối", note: "Hoàng Văn F" },
      { status: "OVERDUE", at: "13:10", by: "SLA engine", note: "Chuyển cấp bậc 2" },
    ],
    messages: [],
  },
  {
    id: "SC-0124",
    title: "Bóng đèn nhấp nháy",
    description: "Hai bóng đèn dãy giữa nhấp nháy liên tục.",
    roomCode: "Thư viện",
    reporterId: "u-sv1",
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
];

export const NOTIFICATIONS: AppNotification[] = [
  { id: "n1", scope: "Lớp", title: "Workshop đổi sang phòng P.308", day: "Hôm nay", time: "14:25", href: "/incidents/SC-0128", unread: true },
  { id: "n2", scope: "Cá nhân", title: "Sự cố #SC-0128 đã được phân công kỹ thuật viên", day: "Hôm nay", time: "14:07", href: "/incidents/SC-0128", unread: true },
  { id: "n3", scope: "Khu vực", title: "Tạm ngắt điện khối nhà số 1, tầng 2–3, 13:00–15:00", day: "Hôm nay", time: "08:00", href: "/map", unread: false },
  { id: "n4", scope: "Cá nhân", title: "#SC-0124 đã xử lý xong – mời bạn xác nhận", day: "Hôm nay", time: "13:10", href: "/incidents", unread: false },
  { id: "n5", scope: "Khoa", title: "Lịch bảo vệ đồ án đợt 1 đã được công bố", day: "Hôm qua", time: "16:40", href: "/notifications", unread: false },
  { id: "n6", scope: "Toàn trường", title: "Lịch nghỉ Tết Dương lịch 2027", day: "Hôm qua", time: "09:15", href: "/notifications", unread: false },
];

export const EMERGENCY: EmergencyAlert = {
  id: "ALERT-0042",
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
];
