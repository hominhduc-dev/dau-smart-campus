/** Số ngẫu nhiên tất định (cùng seed → cùng kết quả), không phụ thuộc Math.random */

/** mulberry32: dòng số đều trong [0, 1) */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Trộn nhiều số nguyên thành một seed 32 bit (dùng cho nhiễu theo cặp sự cố × KTV) */
export function hashSeed(...parts: number[]): number {
  let h = 0x811c9dc5;
  for (const p of parts) {
    h = Math.imul(h ^ (p >>> 0), 0x01000193) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995) >>> 0;
    h ^= h >>> 15;
  }
  return h >>> 0;
}

/** Thời gian giữa hai lần đến của quá trình Poisson cường độ λ */
export const exponential = (u: number, rate: number) => -Math.log(1 - u) / rate;

/** Chuẩn tắc N(0,1) bằng Box–Muller từ hai số đều */
export const normal = (u1: number, u2: number) => Math.sqrt(-2 * Math.log(1 - u1)) * Math.cos(2 * Math.PI * u2);

/** Log-normal có trung bình 1 */
export const lognormalMean1 = (z: number, sigma: number) => Math.exp(sigma * z - (sigma * sigma) / 2);

/** Chọn theo trọng số */
export function pick<T>(u: number, items: [T, number][]): T {
  let acc = 0;
  for (const [v, w] of items) {
    acc += w;
    if (u < acc) return v;
  }
  return items[items.length - 1][0];
}
