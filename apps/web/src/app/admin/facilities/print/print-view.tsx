"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, Printer } from "lucide-react";
import { EnsureRole } from "@/components/ensure-role";
import { QrCode } from "@/components/qr-code";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { ROOM_CELLS } from "@/lib/floorplan";
import { equipmentQrUrl, roomQrUrl, shortUrl, useQrBase } from "@/lib/qr";
import { useEquipment } from "../use-equipment";

const FLOORS = [...new Set(ROOM_CELLS.map((c) => c.floor))];
/** 3 cột × 5 hàng trên A4 (lề 10 mm) */
const PER_PAGE = 15;
const KINDS = [
  { value: "rooms", label: "QR phòng" },
  { value: "both", label: "Phòng + thiết bị" },
  { value: "equipment", label: "Chỉ thiết bị" },
] as const;
type Kind = (typeof KINDS)[number]["value"];

interface Label {
  key: string;
  url: string;
  title: string;
  sub: string;
}

const chip = "flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line bg-white px-3 text-[13px] font-medium has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:text-brand-ink";

/**
 * In nhãn QR hàng loạt (FR-ROOM-05): chọn tầng và loại nhãn, in bằng trình duyệt (A4, cắt theo viền).
 * Dữ liệu thiết bị cùng nguồn với màn Cơ sở vật chất (API hoặc giả lập).
 */
export function PrintView() {
  const [floors, setFloors] = useState<number[]>([3]);
  const [kind, setKind] = useState<Kind>("both");
  const { rows, loading } = useEquipment();
  const qrBase = useQrBase();

  const toggleFloor = (f: number) => setFloors((s) => (s.includes(f) ? s.filter((x) => x !== f) : [...s, f].sort((a, b) => a - b)));

  const labels: Label[] = ROOM_CELLS.filter((c) => floors.includes(c.floor)).flatMap((c) => [
    ...(kind !== "equipment" ? [{ key: c.slug, url: roomQrUrl(qrBase, c.slug), title: c.code, sub: `Tầng ${c.floor} · ${c.kind}` }] : []),
    ...(kind !== "rooms"
      ? rows.filter((e) => e.roomCode === c.code).map((e) => ({ key: e.code, url: equipmentQrUrl(qrBase, e.code), title: e.code, sub: `${e.name} · ${c.code}` }))
      : []),
  ]);
  const pages = Math.ceil(labels.length / PER_PAGE);

  return (
    <div className="min-h-dvh bg-canvas print:bg-white">
      <EnsureRole role="MANAGER" />
      <div className="sticky top-0 z-10 flex flex-col gap-3 border-b border-line bg-white px-5 py-4 print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/facilities" aria-label="Quay lại Cơ sở vật chất" className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-canvas">
            <ChevronLeft size={20} aria-hidden />
          </Link>
          <div className="flex-1">
            <h1 className="text-lg font-bold">In nhãn QR hàng loạt</h1>
            <p className="text-[12.5px] text-muted" aria-live="polite">
              {labels.length} nhãn · {pages} trang A4 (3 × 5){loading && kind !== "rooms" ? " · đang tải thiết bị…" : ""}
            </p>
          </div>
          <Button onClick={() => window.print()} disabled={labels.length === 0}>
            <Printer size={16} aria-hidden />
            In nhãn
          </Button>
        </div>
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mb-1.5 text-[12px] font-semibold text-muted">Tầng</legend>
          {FLOORS.map((f) => (
            <label key={f} className={chip}>
              <input type="checkbox" className="h-4 w-4 accent-brand" checked={floors.includes(f)} onChange={() => toggleFloor(f)} />
              Tầng {f}
            </label>
          ))}
          <button type="button" className="min-h-11 px-2 text-[13px] font-semibold text-brand" onClick={() => setFloors(floors.length === FLOORS.length ? [] : FLOORS)}>
            {floors.length === FLOORS.length ? "Bỏ chọn tất cả" : "Chọn tất cả"}
          </button>
        </fieldset>
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mb-1.5 text-[12px] font-semibold text-muted">Loại nhãn</legend>
          {KINDS.map((k) => (
            <label key={k.value} className={chip}>
              <input type="radio" name="kind" className="h-4 w-4 accent-brand" checked={kind === k.value} onChange={() => setKind(k.value)} />
              {k.label}
            </label>
          ))}
        </fieldset>
      </div>

      {labels.length === 0 ? (
        <p className="p-8 text-center text-[13px] text-muted print:hidden">Chọn ít nhất một tầng có nhãn để in.</p>
      ) : (
        <ul aria-label="Nhãn QR" className="mx-auto grid max-w-[210mm] grid-cols-3 gap-0 bg-white p-[10mm] print:max-w-none print:p-0">
          {labels.map((l, i) => (
            <li
              key={l.key}
              className={cn(
                "flex h-[55mm] flex-col items-center justify-center gap-1 border border-dashed border-line-strong px-2 text-center [break-inside:avoid]",
                i % PER_PAGE === PER_PAGE - 1 && "print:[break-after:page]",
              )}
            >
              <QrCode value={l.url} size={128} className="h-[34mm] w-[34mm]" />
              <b className="max-w-full truncate text-[13px] leading-tight">{l.title}</b>
              <span className="line-clamp-1 max-w-full text-[10.5px] leading-tight text-muted">{l.sub}</span>
              <span className="text-[9.5px] leading-tight text-muted">Quét để báo sự cố · {shortUrl(l.url)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
