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

export interface RoomRoute {
  floor: number;
  block: string;
  side: string;
  distanceMeters: number;
  minutes: number;
  steps: string[];
  /** Toạ độ điểm xuất phát (0–100 trên sơ đồ tầng đích: trục dọc y = dọc toà nhà, trục ngang x = trái/phải hành lang) */
  startPt: { x: number; y: number; label: string };
  /** Toạ độ phòng đích (0–100) */
  endPt: { x: number; y: number; label: string };
  /** Các điểm gấp khúc trên SVG 0–100 */
  waypoints: [number, number][];
}

const BUILDING_LENGTH_M = 110;

/**
 * Tính lộ trình di chuyển thực tế từ Phòng Thiết bị / Kỹ thuật (Tầng 1, cạnh lối vào)
 * tới bất kỳ phòng nào trên sơ đồ 8 tầng của toà nhà 566 Núi Thành.
 */
export function routeToRoom(roomCode: string, byStairs: boolean): RoomRoute | null {
  const info = locate(roomCode);
  if (!info) return null;
  const fData = FLOORS[info.floor];
  if (!fData) return null;

  let targetSide: "top" | "bot" | "extra" = "top";
  let targetPos = 50;
  let wc = 0;
  for (const key of ["top", "bot", "extra"] as const) {
    let pos = 0;
    for (const [name, w] of fData[key] ?? []) {
      const real = name.startsWith("#H:") ? name.slice(3) : name === "WC" ? `WC ${info.floor}.${++wc}` : name;
      if (real === roomCode) {
        targetSide = key;
        targetPos = pos + w / 2;
      }
      pos += w;
    }
  }

  // Tìm điểm vào trên tầng đích: tầng 1 xuất phát từ Thiết bị (pos ~44.5); tầng 2–8 từ thang máy (#L) hoặc cầu thang (#S) gần nhất
  let entrySide: "top" | "bot" = "top";
  let entryPos = 44.5;
  let entryLabel = "Phòng Thiết bị";
  if (info.floor > 1) {
    const candidates: { side: "top" | "bot"; pos: number; label: string }[] = [];
    for (const key of ["top", "bot"] as const) {
      let pos = 0;
      for (const [name, w] of fData[key] ?? []) {
        const mid = pos + w / 2;
        if (!byStairs && name === "#L") candidates.push({ side: key, pos: mid, label: "Thang máy" });
        if ((byStairs || info.floor === 1) && name === "#S") {
          const zone = mid < 20 ? "Khối 1" : mid < 65 ? "Khối nối" : "Khối 3";
          candidates.push({ side: key, pos: mid, label: `Cầu thang bộ (${zone})` });
        }
        pos += w;
      }
    }
    const pool = candidates.length ? candidates : [{ side: "bot" as const, pos: 46, label: "Cầu thang giữa" }];
    pool.sort((a, b) => Math.abs(a.pos - targetPos) - Math.abs(b.pos - targetPos));
    entrySide = pool[0].side;
    entryPos = pool[0].pos;
    entryLabel = pool[0].label;
  }

  const corridorMeters = Math.round((Math.abs(targetPos - entryPos) / 100) * BUILDING_LENGTH_M);
  const floor1Walk = info.floor === 1 ? 0 : 18;
  const verticalMeters = (info.floor - 1) * (byStairs ? 14 : 4);
  const distanceMeters = Math.max(15, floor1Walk + corridorMeters + verticalMeters);
  const minutes = Math.max(1, Math.round(distanceMeters / 70 + (info.floor > 1 && !byStairs ? 0.6 : 0)));

  // Hướng rẽ khi bước ra từ thang máy/cầu thang (trên sơ đồ dọc: #H ở trên/trái cổng chính; pos nhỏ = hướng Nam/đầu Khối 1, pos lớn = hướng Bắc/Khối 3)
  const delta = targetPos - entryPos;
  const sideText =
    targetSide === "extra"
      ? "ra khu xưởng phía sau"
      : targetSide === "top"
        ? "dãy phía cổng"
        : "dãy phía sau";
  const turnDir = Math.abs(delta) < 6 ? "Đi thẳng" : delta < 0 ? "Rẽ trái về phía Khối 1" : "Rẽ phải về phía Khối 3";

  const steps: string[] =
    info.floor === 1
      ? [
          "Xuất phát từ Phòng Thiết bị (Tầng 1, cạnh Sảnh chính)",
          `${turnDir} theo hành lang tầng 1 khoảng ${Math.max(10, corridorMeters)} m`,
          `Vào phòng ${roomCode} (${sideText}, ${info.block})`,
        ]
      : [
          `Từ Phòng Thiết bị tầng 1, đi tới ${entryLabel.toLowerCase()} (18 m)`,
          byStairs
            ? `Đi ${entryLabel.toLowerCase()} lên tầng ${info.floor}`
            : `Đi thang máy lên tầng ${info.floor}, bước ra sảnh hành lang`,
          `${turnDir} dọc hành lang ${Math.max(8, corridorMeters)} m tới ${roomCode} (${sideText})`,
        ];

  // Toạ độ trên sơ đồ dọc (cùng hệ trục FloorPlan: x = ngang 0..100, y = 100 - pos)
  const hasExtra = Boolean(fData.extra);
  const colCenterX = (s: "top" | "bot" | "extra") => (hasExtra ? (s === "top" ? 17 : s === "bot" ? 59 : 89) : s === "top" ? 22 : 78);
  const corrX = hasExtra ? 38 : 50;

  const startPt = { x: colCenterX(entrySide), y: 100 - entryPos, label: entryLabel };
  const endPt = { x: colCenterX(targetSide), y: 100 - targetPos, label: roomCode };
  const waypoints: [number, number][] = [
    [startPt.x, startPt.y],
    [corrX, startPt.y],
    [corrX, endPt.y],
    [endPt.x, endPt.y],
  ];

  return {
    floor: info.floor,
    block: info.block,
    side: info.side,
    distanceMeters,
    minutes,
    steps,
    startPt,
    endPt,
    waypoints,
  };
}
