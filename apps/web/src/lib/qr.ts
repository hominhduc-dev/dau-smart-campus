/**
 * Nội dung QR phòng/thiết bị và xuất ảnh PNG (FR-ROOM-05).
 * Định dạng cố định – màn Quét đọc được, camera điện thoại mở thẳng được:
 *   <QR_BASE>/r/<slug phòng>     → /rooms/<slug>
 *   <QR_BASE>/e/<mã thiết bị>    → /report/<mã>
 * QR_BASE = NEXT_PUBLIC_QR_BASE_URL (địa chỉ web khi triển khai); không đặt thì lấy origin của web đang chạy,
 * để QR in ra luôn mở đúng hệ thống này (không trỏ sang tên miền của trường khi chưa cấu hình).
 */
import { useSyncExternalStore } from "react";
import { encode } from "uqr";

const ENV_BASE = (process.env.NEXT_PUBLIC_QR_BASE_URL || "").replace(/\/+$/, "");
const noSubscribe = () => () => {};

/**
 * Gốc URL in trên QR. Lúc prerender chưa có origin → chuỗi rỗng (đường dẫn tương đối);
 * hydrate xong đổi sang URL đầy đủ – useSyncExternalStore nên không lệch hydrate.
 */
export function useQrBase(): string {
  return useSyncExternalStore(noSubscribe, () => ENV_BASE || window.location.origin, () => ENV_BASE);
}

export const roomQrUrl = (base: string, slug: string) => `${base}/r/${slug}`;
export const equipmentQrUrl = (base: string, code: string) => `${base}/e/${encodeURIComponent(code)}`;

export type QrTarget = { kind: "room"; slug: string } | { kind: "equipment"; code: string };

/**
 * Đọc nội dung QR của hệ thống (URL đầy đủ, đường dẫn tương đối, hoặc "r/<slug>") – cùng luật với
 * apps/api/src/domain/presence.ts#parseQr. Null nếu không phải QR phòng/thiết bị.
 */
export function parseQr(text: string): QrTarget | null {
  const m = text.trim().match(/(?:^|\/)(r|e)\/([A-Za-z0-9][A-Za-z0-9.-]{0,79})\/?(?:[?#].*)?$/);
  if (!m) return null;
  return m[1].toLowerCase() === "r" ? { kind: "room", slug: m[2].toLowerCase() } : { kind: "equipment", code: m[2].toUpperCase() };
}

/** Bỏ "https://" khi in chữ dưới QR */
export const shortUrl = (url: string) => url.replace(/^https?:\/\//, "");

/**
 * Ma trận điểm của QR (viền 2 ô) – dùng chung cho SVG và canvas.
 * Mức sửa lỗi M: nhãn dán chịu được trầy xước/bẩn tốt hơn mức L mặc định, và bộ đọc html5-qrcode trong app
 * đọc được mọi mã phòng/thiết bị (mức L bỏ sót ~20 % mã có mã thiết bị viết hoa – D22).
 */
export const qrMatrix = (value: string) => encode(value, { border: 2, ecc: "M" }).data;

/** Màu QR: ink của design system trên nền trắng (cùng màu với components/qr-code.tsx) */
const INK = "#0e1726";

/**
 * Tải QR thành PNG kèm 1–2 dòng chữ bên dưới (mã phòng/thiết bị) để dán nhãn.
 * Vẽ trực tiếp lên canvas từ ma trận – không cần thư viện, không gửi dữ liệu ra ngoài.
 */
export function downloadQrPng(value: string, lines: string[], filename: string) {
  const matrix = qrMatrix(value);
  const scale = 12;
  const qr = matrix.length * scale;
  const lineH = 34;
  const canvas = document.createElement("canvas");
  canvas.width = qr;
  canvas.height = qr + lines.length * lineH + (lines.length ? 16 : 0);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = INK;
  matrix.forEach((row, y) => row.forEach((on, x) => on && ctx.fillRect(x * scale, y * scale, scale, scale)));
  ctx.textAlign = "center";
  const family = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  lines.forEach((t, i) => {
    ctx.font = `${i === 0 ? "700 26px" : "400 20px"} ${family}`;
    ctx.fillText(t, qr / 2, qr + 8 + (i + 1) * lineH - 10, qr - 16);
  });
  canvas.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}

/** Tên file an toàn: "QR-P302.png", "QR-TB-P302-01.png" */
export const pngName = (id: string) => `QR-${id.replace(/[^\w-]+/g, "")}.png`;
