/**
 * Dữ liệu giả lập cho các màn "Hướng phát triển" (ngoài phạm vi đồ án – quyết định D01, D07).
 * Chỉ dùng để trình diễn tầm nhìn sản phẩm; không có action trong store.
 * Mã phòng theo sơ đồ thật (P.xxx), cùng kịch bản với mock-data.ts: workshop P.302 đổi sang P.308.
 */
import type { Tone } from "./labels";

/* ---------- Tin nhắn ---------- */
export type ChatTag = "Sự cố" | "Lớp & khoa" | "Sự kiện" | "Hỗ trợ" | "Toàn trường";
export const CHAT_TAG_TONE: Record<ChatTag, Tone> = {
  "Sự cố": "accent",
  "Lớp & khoa": "brand",
  "Sự kiện": "violet",
  "Hỗ trợ": "success",
  "Toàn trường": "neutral",
};
export const CHATS: { av: string; title: string; last: string; time: string; unread: number; tag: ChatTag; href?: string }[] = [
  { av: "SC", title: "#SC-0128 · Máy chiếu P.302", last: "KTV: Đề xuất chuyển lớp sang P.308", time: "14:20", unread: 2, tag: "Sự cố", href: "/incidents/SC-0128" },
  { av: "KT2", title: "Lớp 23KT2", last: "Lớp trưởng: Nộp bản vẽ trước 17h nhé", time: "13:40", unread: 5, tag: "Lớp & khoa" },
  { av: "WS", title: "Workshop thiết kế kiến trúc", last: "BTC: Đổi sang phòng P.308, mọi người lưu ý", time: "14:26", unread: 0, tag: "Sự kiện", href: "/events/workshop-thiet-ke" },
  { av: "KT", title: "Khoa Kiến trúc", last: "Đã ghim: Lịch bảo vệ đồ án đợt 1", time: "Hôm qua", unread: 0, tag: "Lớp & khoa" },
  { av: "QT", title: "Phòng Quản trị thiết bị", last: "Yêu cầu mượn máy chiếu đã được duyệt", time: "T5", unread: 0, tag: "Hỗ trợ" },
  { av: "DAU", title: "Toàn trường", last: "Lịch nghỉ Tết Dương lịch 2027", time: "T4", unread: 0, tag: "Toàn trường", href: "/notifications" },
];

/* ---------- Yêu cầu khác (màn "Báo cáo & yêu cầu của tôi") ---------- */
export const OTHER_REQUESTS: { id: string; kind: string; status: string; tone: Tone; title: string; meta: string; href?: string }[] = [
  { id: "BK-2412-031", kind: "Đặt phòng", status: "Chờ duyệt", tone: "brand", title: "P. Studio · 14:00–16:00 · 5 người", meta: "Gửi qua Trợ lý AI · Thứ 7, 05/12", href: "/booking" },
  { id: "YC-0412", kind: "Hành chính", status: "Đã tiếp nhận", tone: "violet", title: "Xin giấy xác nhận sinh viên", meta: "Phòng Đào tạo · Dự kiến trả kết quả 08/12" },
];
export const CLOSED_REQUESTS = [
  { id: "#SC-0102 · Vệ sinh", t: "Thùng rác đầy – sảnh tầng 1", d: "28/11" },
  { id: "BK-2411-087 · Đặt phòng", t: "P.205 · 3 giờ", d: "25/11" },
  { id: "#SC-0094 · Điện", t: "Ổ cắm hỏng – P. Studio", d: "20/11" },
  { id: "YC-0388 · Hành chính", t: "Đăng ký mượn máy chiếu", d: "14/11" },
];

/* ---------- Điểm danh ---------- */
export const ATTENDANCE_TODAY = [
  { subject: "Đồ án kiến trúc 3", time: "07:30 – 11:00", room: "P.203", state: "present" as const, at: "07:28" },
  { subject: "Workshop thiết kế kiến trúc", time: "14:00 – 16:30", room: "P.308", state: "open" as const },
];
export const ATTENDANCE_SUBJECTS: [name: string, attended: number, total: number][] = [
  ["Đồ án kiến trúc 3", 10, 10],
  ["Lịch sử kiến trúc", 8, 9],
  ["Cấu tạo kiến trúc", 8, 8],
  ["Vẽ ghi công trình", 6, 7],
];
export const ATTENDANCE_RECENT = [
  { n: "Nguyễn Minh Anh · 23KT2", t: "14:03" },
  { n: "Lê Hoàng Phúc · 23KT2", t: "14:03" },
  { n: "Phạm Thu Hà · 23KT1", t: "14:02" },
];

/* ---------- Sự kiện ---------- */
export type EventType = "Workshop" | "Triển lãm" | "Hội thảo" | "Cuộc thi";
export type EventState = "reg" | "open" | "wait";
export interface CampusEvent {
  slug: string;
  type: EventType;
  org: string;
  day: string;
  date: string;
  dateLong: string;
  time: string;
  title: string;
  place: string;
  placeNote?: string;
  registered: number;
  capacity: number;
  state: EventState;
  desc: string;
}
export const EVENTS: CampusEvent[] = [
  {
    slug: "workshop-thiet-ke",
    type: "Workshop",
    org: "Khoa Kiến trúc",
    day: "05",
    date: "05/12",
    dateLong: "Thứ 7, 05/12/2026",
    time: "14:00 – 16:30",
    title: "Workshop thiết kế kiến trúc",
    place: "P.308 · Tầng 3, khối nhà số 1",
    placeNote: "Đã đổi từ P.302 do sự cố thiết bị",
    registered: 42,
    capacity: 60,
    state: "reg",
    desc: "Thực hành phát triển ý tưởng mặt bằng và khối công trình theo nhóm. Mang theo laptop, bút vẽ và giấy can. Tham gia được ghi nhận hoạt động rèn luyện.",
  },
  {
    slug: "trien-lam-do-an",
    type: "Triển lãm",
    org: "Nhà trường",
    day: "12",
    date: "12/12",
    dateLong: "Thứ 7, 12/12/2026",
    time: "Cả ngày",
    title: "Triển lãm đồ án tốt nghiệp K2021",
    place: "Hội trường P.101 · Tầng 1",
    registered: 180,
    capacity: 200,
    state: "open",
    desc: "Trưng bày đồ án tốt nghiệp xuất sắc của sinh viên khoá 2021 các ngành Kiến trúc, Quy hoạch và Nội thất.",
  },
  {
    slug: "kien-truc-xanh",
    type: "Hội thảo",
    org: "Phòng KHCN",
    day: "18",
    date: "18/12",
    dateLong: "Thứ 6, 18/12/2026",
    time: "08:00 – 11:30",
    title: "Kiến trúc xanh và đô thị bền vững",
    place: "Hội trường P.101 · Tầng 1",
    registered: 300,
    capacity: 300,
    state: "wait",
    desc: "Hội thảo khoa học với báo cáo viên từ các hội nghề nghiệp về vật liệu xanh và quy hoạch thích ứng biến đổi khí hậu.",
  },
  {
    slug: "nha-o-xa-hoi",
    type: "Cuộc thi",
    org: "Khoa Kiến trúc",
    day: "30",
    date: "30/12",
    dateLong: "Thứ 4, 30/12/2026",
    time: "Hạn nộp bài 17:00",
    title: "Thiết kế nhà ở xã hội 2027",
    place: "Nộp trực tuyến · Khoa Kiến trúc",
    registered: 38,
    capacity: 100,
    state: "open",
    desc: "Cuộc thi ý tưởng thiết kế nhà ở xã hội cho người lao động tại Đà Nẵng, giải thưởng do doanh nghiệp đồng hành tài trợ.",
  },
];
export const eventBySlug = (slug: string) => EVENTS.find((e) => e.slug === slug);
export const EVENT_STATE: Record<EventState, { label: string; tone: Tone }> = {
  reg: { label: "Đã đăng ký", tone: "success" },
  open: { label: "Còn chỗ", tone: "brand" },
  wait: { label: "Danh sách chờ", tone: "warn" },
};

/* ---------- Đặt phòng ---------- */
export type ResourceState = "free" | "busy" | "fix";
export const RESOURCES: { name: string; meta: string; kind: "Studio" | "Phòng máy" | "Thiết bị" | "Phòng học"; state: ResourceState }[] = [
  { name: "P. Studio", meta: "30 chỗ · Tầng 2", kind: "Studio", state: "free" },
  { name: "Phòng Lab", meta: "45 máy · Tầng 8", kind: "Phòng máy", state: "busy" },
  { name: "Máy in 3D số 02", meta: "Xưởng điêu khắc 1", kind: "Thiết bị", state: "fix" },
  { name: "P.205", meta: "40 chỗ · Tầng 2", kind: "Phòng học", state: "free" },
];
export const RESOURCE_STATE: Record<ResourceState, { label: string; tone: Tone }> = {
  free: { label: "Còn trống", tone: "success" },
  busy: { label: "Đã được đặt", tone: "brand" },
  fix: { label: "Đang bảo trì", tone: "warn" },
};
export const SLOTS = ["08:00", "09:00", "10:00", "13:00", "14:00", "15:00", "16:00", "17:00"];
export const TAKEN_SLOTS = ["09:00", "10:00"];

/* ---------- Đồ thất lạc ---------- */
export type LostState = "keep" | "back" | "lost";
export const LOST_STATE: Record<LostState, { label: string; tone: Tone }> = {
  keep: { label: "Giữ tại P. CTSV", tone: "brand" },
  back: { label: "Đã trả", tone: "success" },
  lost: { label: "Đang tìm", tone: "warn" },
};
export const FOUND_ITEMS: { t: string; p: string; d: string; s: LostState }[] = [
  { t: "Thẻ sinh viên", p: "Thư viện, tầng 8", d: "Hôm nay 10:20", s: "keep" },
  { t: "Bút kỹ thuật 0.3", p: "P. Studio, tầng 2", d: "Hôm nay 09:05", s: "keep" },
  { t: "Ô màu đen", p: "Sảnh tầng 1", d: "Hôm qua", s: "keep" },
  { t: "Thước T 60 cm", p: "Xưởng điêu khắc 2", d: "03/12", s: "back" },
  { t: "Tai nghe không dây", p: "Phòng Lab, tầng 8", d: "02/12", s: "keep" },
  { t: "Bình nước", p: "Sân trước cổng chính", d: "01/12", s: "back" },
];
export const SEEKING_ITEMS: { t: string; p: string; d: string; s: LostState }[] = [
  { t: "Ổ cứng ngoài 1TB", p: "Có thể ở P.205", d: "Đăng 2 giờ trước", s: "lost" },
  { t: "Mô hình gỗ tỉ lệ 1:100", p: "Hội trường P.101", d: "Đăng hôm qua", s: "lost" },
  { t: "Kính cận gọng đen", p: "P.304", d: "Đăng 03/12", s: "lost" },
  { t: "Chìa khoá xe máy", p: "Nhà xe sinh viên", d: "Đăng 02/12", s: "back" },
];

/* ---------- Admin: bảo trì ---------- */
export type MaintKind = "dien" | "lanh" | "av" | "pccc" | "it";
export const MAINT_WEEK: [label: string, tasks: [title: string, who: string, kind: MaintKind][]][] = [
  ["T2 · 07/12", [["Kiểm tra tủ điện tầng 1–4", "Tổ điện · 08:00", "dien"]]],
  ["T3 · 08/12", [["Bình chữa cháy khu xưởng", "Đội PCCC · 09:00", "pccc"], ["Router tầng 8 thư viện", "Tổ CNTT · 14:00", "it"]]],
  ["T4 · 09/12", [["Vệ sinh điều hoà P.302–P.312", "Tổ điện lạnh · 07:00", "lanh"]]],
  ["T5 · 10/12", [["Máy chiếu tầng 3 (14)", "KTV AV · 13:30", "av"], ["Thang máy khối nhà số 1", "Nhà thầu · 15:00", "dien"]]],
  ["T6 · 11/12", [["Máy in 3D xưởng", "KTV xưởng · 09:00", "av"]]],
  ["T7 · 12/12", [["Hệ thống báo khói", "Đội PCCC · 07:30", "pccc"]]],
  ["CN · 13/12", []],
];
export const MAINT_PLANS: [group: string, count: number, cycle: string, next: string, who: string, pct: number][] = [
  ["Máy chiếu", 86, "3 tháng", "10/12", "KTV âm thanh – hình ảnh", 64],
  ["Điều hoà", 142, "6 tháng", "09/12", "Tổ điện lạnh", 40],
  ["Bình chữa cháy", 210, "6 tháng", "08/12", "Đội PCCC", 92],
  ["Tủ điện tầng", 38, "1 tháng", "07/12", "Tổ điện", 100],
  ["Máy in 3D / CNC", 9, "1 tháng", "11/12", "KTV xưởng", 33],
];
export const MAINT_AI = [
  { t: "Thay máy chiếu P.302", why: "Hỏng 5 lần trong 90 ngày, chi phí sửa đã vượt 60% giá máy mới." },
  { t: "Kiểm tra sớm điều hoà P. Studio", why: "Studio dùng 87% công suất, 2 báo cáo tiếng ồn trong 2 tuần." },
  { t: "Rà soát ổ cắm Phòng Lab tầng 8", why: "Sự cố ổ cắm cháy xém hôm nay; 3 sự cố điện cùng phòng trong học kỳ." },
];

/* ---------- Admin: duyệt đặt phòng ---------- */
export type LaneKind = "ok" | "pending" | "locked";
export const BOOKING_LANES: { n: string; sub: string; blocks: [from: number, to: number, text: string, kind: LaneKind, id?: string][] }[] = [
  { n: "P. Studio", sub: "30 chỗ", blocks: [[8, 11, "Đồ án 3 · 23KT1", "ok"], [14, 16, "BK-2412-031 · 5 người", "pending", "BK-2412-031"]] },
  { n: "P.302", sub: "Phòng học", blocks: [[7.5, 11, "Lịch học", "ok"], [14, 16.5, "Bị khoá · sự cố #SC-0128", "locked"]] },
  { n: "P.308", sub: "Phòng học", blocks: [[14, 16.5, "Workshop (chuyển từ P.302)", "ok"]] },
  { n: "Phòng Lab", sub: "45 máy", blocks: [[8, 12, "Tin học ứng dụng", "ok"], [13, 17, "BK-2412-034 · CLB BIM", "pending", "BK-2412-034"]] },
  { n: "P.205", sub: "Phòng nhóm", blocks: [[15, 18, "BK-2412-035 · 6 người", "pending", "BK-2412-035"]] },
  { n: "Máy in 3D số 02", sub: "Xưởng", blocks: [[7, 18, "Khoá đặt lịch · đang bảo trì", "locked"]] },
];
export const BOOKING_REQUESTS = [
  { id: "BK-2412-031", via: "Trợ lý AI", res: "P. Studio", time: "14:00–16:00", who: "Nguyễn Minh Anh", purpose: "Làm đồ án nhóm 5 người", check: "Không trùng lịch · trong sức chứa", ok: true },
  { id: "BK-2412-034", via: "Web", res: "Phòng Lab", time: "13:00–17:00", who: "CLB BIM", purpose: "Workshop Revit", check: "Không trùng lịch", ok: true },
  { id: "BK-2412-035", via: "PWA", res: "P.205", time: "15:00–18:00", who: "Lê Hoàng Phúc", purpose: "Họp nhóm thi thiết kế", check: "Không trùng lịch", ok: true },
  { id: "BK-2412-036", via: "PWA", res: "Máy in 3D số 02", time: "09:00–11:00", who: "Phạm Thu Hà", purpose: "In mô hình 1:200", check: "Thiết bị đang bảo trì — đề xuất máy số 01", ok: false },
];

/* ---------- Admin: sự kiện ---------- */
export const ADMIN_EVENTS = [
  { t: "Workshop thiết kế kiến trúc", org: "Khoa Kiến trúc", d: "05/12", place: "P.308", n: 42, cap: 60, s: "Đang diễn ra", chk: 38, fb: 0, ai: "Chưa có phản hồi. Phòng đã đổi từ P.302 sang P.308 lúc 14:25, 42 người đã nhận thông báo." },
  { t: "Triển lãm đồ án tốt nghiệp K2021", org: "Nhà trường", d: "12/12", place: "Hội trường P.101", n: 180, cap: 200, s: "Mở đăng ký", chk: 0, fb: 0, ai: "Đăng ký tăng mạnh sau khi AI gợi ý cho sinh viên khoa Kiến trúc và Quy hoạch." },
  { t: "Kiến trúc xanh và đô thị bền vững", org: "Phòng KHCN", d: "18/12", place: "Hội trường P.101", n: 300, cap: 300, s: "Hết chỗ", chk: 0, fb: 0, ai: "64 người trong danh sách chờ — cân nhắc phát trực tuyến hoặc mở thêm phòng." },
  { t: "Workshop dựng hình BIM cơ bản", org: "CLB BIM", d: "28/11", place: "Phòng Lab", n: 45, cap: 45, s: "Đã kết thúc", chk: 41, fb: 33, ai: "Đánh giá 4,8/5. Nhiều ý kiến muốn thêm buổi nâng cao; một số phàn nàn máy Phòng Lab chạy chậm." },
] as const;
export const ADMIN_EVENT_STATE: Record<(typeof ADMIN_EVENTS)[number]["s"], Tone> = {
  "Đang diễn ra": "success",
  "Mở đăng ký": "brand",
  "Hết chỗ": "warn",
  "Đã kết thúc": "neutral",
};

/* ---------- Tiện ích SV & GV ---------- */
export const UTILITIES_UPCOMING: {
  dow: string;
  day: string;
  title: string;
  meta: string;
  badge: string;
  tone: Tone;
  href: string;
}[] = [
  { dow: "T3", day: "08", title: "Phòng tự học T.4-02", meta: "18:00 – 20:00 · nhóm 4 người", badge: "Chờ duyệt", tone: "warn", href: "/booking" },
  { dow: "T5", day: "10", title: "Talk: Kiến trúc xanh đô thị", meta: "15:00 · Hội trường P.101", badge: "Đã đăng ký", tone: "success", href: "/events" },
  { dow: "T6", day: "11", title: "Nhận lại thẻ sinh viên", meta: "Phòng Công tác SV · trước 16:30", badge: "Đồ thất lạc", tone: "brand", href: "/lost-found" },
  { dow: "T7", day: "12", title: "Triển lãm đồ án tốt nghiệp K2021", meta: "Cả ngày · Hội trường P.101", badge: "Còn chỗ", tone: "neutral", href: "/events/trien-lam-do-an" },
];

export const LECTURER_SCHEDULE: {
  day: string;
  title: string;
  meta: string;
  badge: string;
  tone: Tone;
  href?: string;
}[] = [
  { day: "T7 · 05/12", title: "Đồ án kiến trúc 3", meta: "07:30 – 11:00 · P.203", badge: "Đã điểm danh", tone: "success", href: "/attendance/session" },
  { day: "T7 · 05/12", title: "Workshop thiết kế kiến trúc", meta: "14:00 – 16:30 · P.302", badge: "Thiết bị đang sửa", tone: "warn", href: "/incidents/SC-0128" },
  { day: "T3 · 08/12", title: "Cấu tạo kiến trúc – N04", meta: "09:30 – 11:30 · P.204", badge: "Phòng sẵn sàng", tone: "success" },
  { day: "T5 · 10/12", title: "Học bù Đồ án 3", meta: "13:30 – 16:30 · P. Studio", badge: "Chờ duyệt phòng", tone: "violet", href: "/booking" },
];

export const BORROW_DEVICES: {
  id: string;
  name: string;
  avail: number;
  total: number;
  status: string;
  initialQty: number;
}[] = [
  { id: "dev-epson", name: "Máy chiếu di động Epson", avail: 2, total: 3, status: "Tốt", initialQty: 1 },
  { id: "dev-loa", name: "Loa kéo + micro không dây", avail: 1, total: 2, status: "Tốt", initialQty: 1 },
  { id: "dev-wacom", name: "Bảng vẽ điện tử Wacom", avail: 6, total: 6, status: "1 chiếc thiếu bút", initialQty: 0 },
  { id: "dev-hdmi", name: "Bộ chuyển HDMI / USB-C", avail: 12, total: 12, status: "Tốt", initialQty: 0 },
  { id: "dev-dslr", name: "Máy ảnh DSLR", avail: 0, total: 1, status: "Đang mượn tới 09/12", initialQty: 0 },
];

export const ATTENDANCE_CLASS_LIST: {
  mssv: string;
  name: string;
  time: string;
  status: "Có mặt" | "Đi muộn" | "Chưa có mặt";
}[] = [
  { mssv: "2351220011", name: "Nguyễn Minh Anh", time: "14:03", status: "Có mặt" },
  { mssv: "2351220027", name: "Lê Hoàng Phúc", time: "14:03", status: "Có mặt" },
  { mssv: "2351220034", name: "Phạm Thu Hà", time: "14:02", status: "Có mặt" },
  { mssv: "2351220046", name: "Võ Quốc Huy", time: "14:11", status: "Đi muộn" },
  { mssv: "2351220052", name: "Trần Bảo Ngọc", time: "—", status: "Chưa có mặt" },
  { mssv: "2351220068", name: "Đặng Gia Khang", time: "—", status: "Chưa có mặt" },
];

/* ---------- KTV: Checklist bảo trì ---------- */
export const KTV_MAINT_STEPS = [
  { id: "s1", label: "Vệ sinh lưới lọc gió", done: true },
  { id: "s2", label: "Kiểm tra giờ bóng đèn", done: true },
  { id: "s3", label: "Hiệu chỉnh màu và độ nét", done: false },
  { id: "s4", label: "Thử cổng HDMI và USB-C", done: false },
  { id: "s5", label: "Kiểm tra remote, thay pin", done: false },
];

export const KTV_MAINT_NEXT = [
  { room: "P.306", note: "Trống tới 15:00", tone: "success" as Tone },
  { room: "P.308", note: "Đang có lớp, làm sau 16:30", tone: "warn" as Tone },
  { room: "P.310", note: "Trống", tone: "success" as Tone },
];

/* ---------- Admin: Đồ thất lạc ---------- */
export const ADMIN_LOST_ITEMS: {
  id: string;
  item: string;
  place: string;
  date: string;
  poster: string;
  kind: "Nhặt được" | "Báo mất";
  status: "Đang giữ" | "Báo mất" | "Đã trả";
  tone: Tone;
  action: string;
}[] = [
  { id: "TL-0412", item: "Thẻ sinh viên – Nguyễn T. Hà", place: "Thư viện, tầng 2", date: "05/12", poster: "Bảo vệ ca sáng", kind: "Nhặt được", status: "Đang giữ", tone: "brand", action: "Hẹn trả" },
  { id: "TL-0411", item: "Ví da màu nâu", place: "Căn tin", date: "05/12", poster: "SV Lê Minh", kind: "Báo mất", status: "Báo mất", tone: "warn", action: "Xem" },
  { id: "TL-0409", item: "Tai nghe không dây trắng", place: "P.302", date: "04/12", poster: "GV Phạm Thu", kind: "Nhặt được", status: "Đang giữ", tone: "brand", action: "Hẹn trả" },
  { id: "TL-0405", item: "Bình nước inox xanh", place: "Sân bóng", date: "02/12", poster: "SV Trần Khoa", kind: "Báo mất", status: "Báo mất", tone: "warn", action: "Xem" },
  { id: "TL-0398", item: "Ô gấp màu đen", place: "Hội trường P.101", date: "28/11", poster: "Bảo vệ ca chiều", kind: "Nhặt được", status: "Đã trả", tone: "success", action: "Chi tiết" },
];

export const ADMIN_LOST_AI_MATCHES = [
  {
    id: "m1",
    pair: "TL-0409 ↔ TL-0407",
    score: "92%",
    title: "Tai nghe không dây trắng",
    reason: "Cùng mẫu, cùng tầng 3, báo mất 1 giờ trước khi nhặt được.",
  },
  {
    id: "m2",
    pair: "TL-0412 ↔ tài khoản SV",
    score: "100%",
    title: "Thẻ sinh viên",
    reason: "Mã số trên thẻ khớp tài khoản. Có thể gửi thông báo trực tiếp.",
  },
];

/* ---------- Admin: Thống kê điểm danh ---------- */
export const ATTENDANCE_WEEKLY = [
  { week: "T9", pct: 93 },
  { week: "T10", pct: 92 },
  { week: "T11", pct: 92 },
  { week: "T12", pct: 90 },
  { week: "T13", pct: 89 },
  { week: "T14", pct: 86, alert: true },
  { week: "T15", pct: 88 },
  { week: "T16", pct: 90 },
];

export const ATTENDANCE_CLASSES = [
  { cls: "Vẽ ghi công trình – N02", lecturer: "ThS. Lê Hoàng", rate: 78, absent20: 9, suspect: 2 },
  { cls: "Cấu tạo kiến trúc – N04", lecturer: "TS. Nguyễn An", rate: 83, absent20: 6, suspect: 0 },
  { cls: "Lịch sử kiến trúc – N01", lecturer: "ThS. Phạm Thu", rate: 86, absent20: 4, suspect: 1 },
  { cls: "Toán cao cấp – N07", lecturer: "TS. Võ Minh", rate: 88, absent20: 3, suspect: 0 },
  { cls: "Đồ án kiến trúc 3 – N02", lecturer: "KTS. Trần Duy", rate: 95, absent20: 0, suspect: 0 },
];
