/**
 * Sơ đồ mặt bằng toà nhà chính DAU (8 tầng), số hoá từ bảng "Sơ đồ mặt bằng" tại trường.
 * Mỗi dãy là danh sách [tên ô, % chiều dài toà nhà]. Tổng mỗi dãy = 100.
 * "top" = dãy phía cổng, "bot" = dãy phía sau, "extra" = khu xưởng phía sau tầng 1.
 * Ký hiệu: #S cầu thang, #L thang máy, #G khoảng trống, #C phần nối của phòng lớn, #H: sảnh/lối vào.
 */
export type Cell = [name: string, length: number];
export interface Floor {
  top: Cell[];
  bot: Cell[];
  extra?: Cell[];
}

export const FLOORS: Record<number, Floor> = {
  1: {
    top: [["#S", 5], ["Phòng CTSV", 11], ["P. TCNS", 6], ["P. HCTH", 6], ["P. Đào tạo", 8.5], ["Y tế", 4.5], ["#H:Lối vào", 5], ["Thiết bị", 5], ["Hội trường P.101", 26], ["P.105 TN Điện", 23]],
    bot: [["WC", 6], ["P. HTQT", 6], ["H. Phó", 4.5], ["H. Trưởng", 5], ["CT. HĐT", 5.5], ["Tài chính – Kế toán", 10], ["#L", 2.5], ["#S", 8], ["#L", 2.5], ["P.102 TN VLXD", 10], ["P.103 TN Lý", 8], ["P.104 Xưởng đồ hoạ", 9], ["WC", 4.5], ["Khách 1", 6], ["Khách 2", 6], ["Khách 3", 6.5]],
    extra: [["Xưởng điêu khắc 1", 39], ["#G", 12], ["Xưởng điêu khắc 2", 49]],
  },
  2: {
    top: [["#S", 5], ["P.202", 13], ["P.204", 16], ["#H:Sảnh · lối vào", 13], ["P.206", 9], ["P.208", 9], ["P.210", 9], ["#S", 6], ["Phòng họp", 20]],
    bot: [["WC", 5], ["P. Studio", 10], ["P.203", 10], ["Khoa Kiến trúc", 10], ["#L", 2.5], ["#S", 8], ["#L", 2.5], ["Tổ CNTT", 10], ["P.205", 8], ["P.207", 9], ["WC", 5], ["P. Thanh tra", 10], ["P. ĐBCL", 10]],
  },
  3: {
    top: [["#S", 4], ["P.302", 4], ["P.304", 4], ["P.306", 4], ["P.308", 4], ["P.310", 4], ["P.312", 4], ["#H:Sảnh", 18], ["P.314", 4], ["P.316", 4], ["P.318", 4], ["P.320", 4], ["P.322", 4], ["P.324", 4], ["#S", 6], ["P.326", 24]],
    bot: [["WC", 5], ["P.301", 12], ["P.303", 12], ["Khoa Ngoại ngữ", 10], ["#L", 2.5], ["#S", 8], ["#L", 2.5], ["Khoa Kinh tế", 9], ["P.305", 9], ["P.307", 7], ["WC", 5], ["P. GS – PGS", 18]],
  },
  4: {
    top: [["#S", 5], ["P.402", 10], ["P.404", 9], ["P.406", 9], ["#G", 5], ["Đoàn TN", 12], ["P.408", 9], ["P.410", 9], ["P.412", 8], ["#S", 6], ["P.414", 18]],
    bot: [["WC", 5], ["P.401", 10], ["P.403", 10], ["Khoa Cầu đường", 10], ["#L", 2.5], ["#S", 8], ["#L", 2.5], ["Khoa Học CN", 10], ["P.405", 9], ["P.407", 9], ["WC", 6], ["P.409", 18]],
  },
  5: {
    top: [["#G", 3], ["P.502", 11], ["P.504", 9], ["P.506", 10], ["BM LLCT", 5], ["BM TN", 5], ["BM TC & CĐ", 5], ["P.508", 10], ["P.510", 9], ["P.512", 8], ["#S", 6], ["P.514", 19]],
    bot: [["WC", 5], ["P.501", 10], ["P.503", 10], ["Khoa Xây dựng", 10], ["#L", 2.5], ["#S", 8], ["#L", 2.5], ["Khoa Du lịch", 10], ["P.507", 9], ["P.509", 9], ["WC", 6], ["P.511", 18]],
  },
  6: {
    top: [["#S", 5], ["P.602", 9], ["P.604", 9], ["P.606", 10], ["P.608", 15], ["P.610", 9], ["P.612", 8], ["P.614", 9], ["#S", 6], ["P.616", 20]],
    bot: [["WC", 5], ["P.601", 10], ["P.603", 10], ["Khoa Đ-ĐT · Khoa CNTT", 10], ["#L", 2.5], ["#S", 8], ["#L", 2.5], ["P.605", 10], ["P.607", 8], ["P.609", 8], ["WC", 6], ["P.611", 20]],
  },
  7: {
    top: [["#S", 5], ["P.702", 14], ["P.704", 14], ["P.706", 12], ["P.708", 14], ["P.710", 14], ["#S", 6], ["P.712", 21]],
    bot: [["WC", 5], ["P.701", 13], ["P.703", 15], ["#L", 2.5], ["#S", 8], ["#L", 2.5], ["P.705", 13], ["P.707", 14], ["WC", 6], ["P.709", 21]],
  },
  8: {
    top: [["#S", 5], ["Khu thực hành mỹ thuật", 30], ["Phòng Lab", 12], ["Thư viện", 26], ["#S", 6], ["TH Lễ tân", 10], ["TH Bar", 11]],
    bot: [["#C", 35], ["#L", 2.5], ["#S", 8], ["#L", 2.5], ["#C", 25], ["WC", 6], ["TH Buồng", 10], ["P.803", 11]],
  },
};

export const BLOCKS = [
  { label: "Khối 1", full: "Khối nhà số 1", from: 0, to: 39, bg: "#E6ECFA", fg: "#1E3A8A" },
  { label: "Nối", full: "Khối nhà nối", from: 39, to: 51, bg: "#FEF3E2", fg: "#92400E" },
  { label: "Khối 2", full: "Khối nhà số 2", from: 51, to: 86.5, bg: "#E3F4EE", fg: "#065F46" },
  { label: "Khối 3", full: "Khối nhà số 3", from: 86.5, to: 100, bg: "#EDE9FB", fg: "#5B21B6" },
] as const;

export function blockAt(pos: number) {
  return BLOCKS.find((b) => pos >= b.from && pos < b.to) ?? BLOCKS[BLOCKS.length - 1];
}

export function isRoomCell(name: string) {
  return !name.startsWith("#");
}

export interface RoomCell {
  /** Mã phòng – trùng với `rooms.code` trong DB */
  code: string;
  /** Đường dẫn /rooms/<slug>, nằm trong QR phòng – không đổi khi đã in */
  slug: string;
  floor: number;
  block: (typeof BLOCKS)[number]["full"];
  side: (typeof SIDE_LABEL)[keyof typeof SIDE_LABEL];
  /** Loại phòng suy từ tên ô (DB có thể ghi chi tiết hơn cho vài phòng) */
  kind: string;
}

/** Slug đã in QR trước khi có quy tắc chung – giữ nguyên */
const SLUG_FIXED: Record<string, string> = { "P. Studio": "studio", "Hội trường P.101": "hoi-truong-101" };

/** "P.302" → "p302", "WC 3.1" → "wc-3-1", "Thư viện" → "thu-vien" */
export function roomSlug(code: string) {
  return (
    SLUG_FIXED[code] ??
    code
      .replace(/^WC (\d)\.(\d)$/, "wc-$1-$2")
      .replace(/\./g, "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/gi, "d")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
  );
}

export function roomKind(code: string) {
  if (/^WC /.test(code)) return "Nhà vệ sinh";
  if (/^P\.\d+$/.test(code)) return "Phòng học lý thuyết";
  if (/Xưởng/.test(code)) return "Xưởng thực hành";
  if (/^P\.\d+ TN /.test(code)) return "Phòng thí nghiệm";
  if (/^(TH |Khu thực hành)/.test(code)) return "Phòng thực hành";
  if (/^(Khoa |BM )/.test(code)) return "Văn phòng khoa – bộ môn";
  if (code === "Phòng họp") return "Phòng họp";
  if (/^Khách/.test(code)) return "Phòng khách";
  return "Phòng chức năng";
}

const SIDE_LABEL = { top: "dãy phía cổng", bot: "dãy phía sau", extra: "khu xưởng phía sau" } as const;

/**
 * Danh sách phòng cố định của toà nhà, đúng thứ tự trên sơ đồ (tầng 1→8; dãy phía cổng → phía sau → khu xưởng; trái → phải).
 * Ô "WC" trùng tên nên được đánh số `WC <tầng>.<thứ tự>` theo cùng thứ tự đó.
 * Seed của API (`apps/api/src/db/rooms.data.ts`) phải khớp danh sách này – có test kiểm tra.
 */
export const ROOM_CELLS: RoomCell[] = Object.entries(FLOORS).flatMap(([f, floor]) => {
  let wc = 0;
  return (["top", "bot", "extra"] as const).flatMap((key) => {
    let x = 0;
    return (floor[key] ?? []).flatMap(([name, w]) => {
      const mid = x + w / 2;
      x += w;
      if (!isRoomCell(name)) return [];
      const code = name === "WC" ? `WC ${f}.${++wc}` : name;
      return [{ code, slug: roomSlug(code), floor: Number(f), block: blockAt(mid).full, side: SIDE_LABEL[key], kind: roomKind(code) }];
    });
  });
});

/** Tìm tầng/khối/dãy của một phòng theo mã */
export function locate(name: string) {
  return ROOM_CELLS.find((c) => c.code === name) ?? null;
}
