/**
 * Phòng cố định (D20): seed của API phải khớp sơ đồ mặt bằng của web, slug hợp lệ và không trùng.
 */
import { describe, expect, it } from "vitest";
import { ROOMS } from "../src/db/rooms.data.js";

interface RoomCell {
  code: string;
  slug: string;
  floor: number;
  block: string;
  side: string;
  kind: string;
}

// Đường dẫn để trong biến: tsc của API không kéo file của web vào (rootDir), vitest vẫn nạp được
const FLOORPLAN = new URL("../../web/src/lib/floorplan.ts", import.meta.url).href;

describe("Danh sách phòng cố định", () => {
  it("khớp ROOM_CELLS của sơ đồ: cùng mã, thứ tự, slug, tầng/khối/dãy", async () => {
    const { ROOM_CELLS } = (await import(FLOORPLAN)) as { ROOM_CELLS: RoomCell[] };
    expect(ROOMS.map(({ code, slug, floor, block, side }) => ({ code, slug, floor, block, side }))).toEqual(
      ROOM_CELLS.map(({ code, slug, floor, block, side }) => ({ code, slug, floor, block, side })),
    );
  });

  it("mã và slug không trùng, slug đúng định dạng route /rooms/:slug", () => {
    expect(new Set(ROOMS.map((r) => r.code)).size).toBe(ROOMS.length);
    expect(new Set(ROOMS.map((r) => r.slug)).size).toBe(ROOMS.length);
    for (const r of ROOMS) expect(r.slug).toMatch(/^[a-z0-9-]{1,60}$/);
  });

  it("giữ slug của các phòng đã in QR", () => {
    const slug = (code: string) => ROOMS.find((r) => r.code === code)?.slug;
    expect(slug("P.302")).toBe("p302");
    expect(slug("P. Studio")).toBe("studio");
    expect(slug("Hội trường P.101")).toBe("hoi-truong-101");
    expect(slug("WC 3.1")).toBe("wc-3-1");
  });
});
