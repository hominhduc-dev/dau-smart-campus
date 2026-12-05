import { encode } from "uqr";

/** Mã QR thật (quét được), vẽ bằng SVG với màu ink của design system */
export function QrCode({ value, size = 120, className }: { value: string; size?: number; className?: string }) {
  const { data } = encode(value, { border: 2 });
  const n = data.length;
  let d = "";
  data.forEach((row, y) =>
    row.forEach((on, x) => {
      if (on) d += `M${x} ${y}h1v1h-1z`;
    }),
  );
  return (
    <svg
      role="img"
      aria-label={`Mã QR: ${value}`}
      viewBox={`0 0 ${n} ${n}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={className}
    >
      <rect width={n} height={n} fill="#fff" />
      <path d={d} fill="#0e1726" />
    </svg>
  );
}
