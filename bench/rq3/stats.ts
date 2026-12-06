/** Thống kê mô tả + khoảng tin cậy 95 % (phân phối t) – không thêm thư viện */

export const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;

/** Độ lệch chuẩn tổng thể (dùng cho độ lệch tải giữa các KTV) */
export function std(xs: number[]) {
  const m = mean(xs);
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
}

/** Độ lệch chuẩn mẫu (n − 1) – dùng cho khoảng tin cậy giữa các lần chạy */
export function sampleStd(xs: number[]) {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1));
}

/** Phân vị (nội suy tuyến tính) */
export function percentile(xs: number[], q: number) {
  const s = [...xs].sort((a, b) => a - b);
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (pos - lo);
}

/** t(0,975; df) – khai triển Cornish–Fisher, sai số < 0,002 khi df ≥ 10 (df = 29 → 2,045) */
export function t975(df: number) {
  const z = 1.959964;
  return z + (z ** 3 + z) / (4 * df) + (5 * z ** 5 + 16 * z ** 3 + 3 * z) / (96 * df ** 2);
}

/** Trung bình và nửa độ rộng khoảng tin cậy 95 % (bỏ giá trị NaN) */
export function ci95(xs: number[]): { mean: number; half: number; n: number } {
  const v = xs.filter((x) => !Number.isNaN(x));
  if (v.length < 2) return { mean: v.length ? v[0] : NaN, half: NaN, n: v.length };
  return { mean: mean(v), half: (t975(v.length - 1) * sampleStd(v)) / Math.sqrt(v.length), n: v.length };
}
