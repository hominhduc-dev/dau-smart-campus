"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import { ImageIcon, Keyboard, X, Zap } from "lucide-react";
import { MobileShell } from "@/components/mobile/shell";
import { useQrScanner } from "@/components/qr-scanner";
import { api, apiMode } from "@/lib/api";
import { cn } from "@/lib/cn";
import { ALL_ROOMS, EQUIPMENT } from "@/lib/mock-data";
import { parseQr } from "@/lib/qr";
import { parseScans, recordScan, scanSnapshot, scanSnapshotServer, subscribeScans } from "@/lib/scan-history";
import { useApp } from "@/lib/store";

/**
 * Nội dung mã QR in tại trường (lib/qr.ts):
 *   <QR_BASE>/r/<roomSlug>        – QR phòng
 *   <QR_BASE>/e/<equipmentCode>   – QR thiết bị
 */
export function resolveQr(text: string): string | null {
  const t = parseQr(text);
  if (!t) return null;
  return t.kind === "room" ? `/rooms/${t.slug}` : `/report/${t.code}`;
}

const RECENT = [
  { code: "PH", title: "Phòng P.302", sub: "QR phòng học · 2 phút trước", href: "/rooms/p302", cls: "bg-[rgba(96,165,250,.15)] text-[#93c5fd]" },
  { code: "TB", title: "Máy chiếu TB-P302-01", sub: "QR thiết bị · 5 phút trước", href: "/report/TB-P302-01", cls: "bg-[rgba(251,146,60,.15)] text-[#fdba74]" },
  { code: "SK", title: "Workshop thiết kế kiến trúc", sub: "QR sự kiện · Hôm qua", href: "/events/workshop-thiet-ke", cls: "bg-[rgba(167,139,250,.15)] text-[#c4b5fd]" },
];

/**
 * Mã gõ tay (bản web, máy tính thường không có camera sau): "P.302" → trang phòng, "TB-P302-01" → báo hỏng thiết bị.
 * Phòng cố định theo sơ đồ (ALL_ROOMS khớp bảng rooms – D20). Thiết bị: chế độ API hỏi GET /equipment/:code (công khai).
 */
export async function resolveCode(raw: string): Promise<string | null> {
  const norm = (v: string) => v.toUpperCase().replace(/[\s.]/g, "");
  const code = norm(raw);
  if (!code) return null;
  const room = ALL_ROOMS.find((r) => norm(r.code) === code || norm(r.code) === `P${code}`);
  if (room) return `/rooms/${room.slug}`;
  if (!/^TB-/.test(code)) return null;
  if (!apiMode) {
    const eq = EQUIPMENT.find((e) => norm(e.code) === code);
    return eq ? `/report/${eq.code}` : null;
  }
  try {
    const eq = await api<{ code: string }>(`/equipment/${encodeURIComponent(raw.trim().toUpperCase())}`, { token: null });
    return `/report/${eq.code}`;
  } catch {
    return null;
  }
}

export function ScanView() {
  const router = useRouter();
  /** Mở phòng/thiết bị vừa quét và ghi vào "Quét gần đây" */
  const go = (target: string) => {
    recordScan(target);
    router.push(target);
  };
  const role = useApp((s) => s.role);
  const isTech = role === "TECHNICIAN";
  const [torch, setTorch] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState(false);
  const { camera, start: startCamera, scanFile } = useQrScanner({
    regionId: "qr-region",
    fileId: "qr-file",
    onText: (text) => {
      const target = resolveQr(text);
      if (target) go(target);
      return !!target;
    },
  });
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState(false);

  /** Quét mã QR từ ảnh có sẵn trong máy */
  async function scanImage(file: File) {
    setFileError(false);
    const text = await scanFile(file);
    const target = text ? resolveQr(text) : null;
    if (target) go(target);
    else setFileError(true);
  }

  // Chế độ API: lịch sử quét thật trên máy này (localStorage); chế độ giả lập giữ danh sách trình diễn
  const scans = parseScans(useSyncExternalStore(subscribeScans, scanSnapshot, scanSnapshotServer));
  const recent = apiMode
    ? scans.map((s) => ({
        code: s.kind === "room" ? "PH" : "TB",
        title: s.title,
        sub: s.kind === "room" ? "QR phòng học" : "QR thiết bị",
        href: s.href,
        cls: s.kind === "room" ? RECENT[0].cls : RECENT[1].cls,
      }))
    : isTech || role === "MANAGER"
      ? RECENT.filter((r) => r.code !== "SK")
      : RECENT;
  const backHref = role === "MANAGER" ? "/admin" : role === "TECHNICIAN" ? "/tech" : "/home";

  return (
    <MobileShell
      className="bg-[#0b1220] text-white lg:text-ink"
      web={{
        active: "scan",
        techActive: "scan",
        title: "Quét QR phòng",
        sub: isTech
          ? "Quét mã QR dán ở cửa phòng hoặc trên thiết bị – hoặc gõ mã in dưới QR."
          : "Quét mã trên phòng học, thiết bị hoặc sự kiện – hoặc gõ mã nếu máy không có camera.",
      }}
    >
      {/* Từ 1024 px: khung camera tối bên trái, nhập mã + quét gần đây bên phải */}
      <div className="relative flex flex-1 flex-col lg:grid lg:flex-none lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-6">
      <div className="contents lg:relative lg:flex lg:min-h-[560px] lg:flex-col lg:overflow-hidden lg:rounded-[20px] lg:bg-[#0b1220] lg:pb-10 lg:text-white">
        <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,.025)_0_1px,transparent_1px_32px),repeating-linear-gradient(90deg,rgba(255,255,255,.025)_0_1px,transparent_1px_32px)]" />
        <div className="relative flex items-center justify-between p-4 lg:hidden">
          <Link href={backHref} aria-label="Đóng" className="flex h-11 w-11 items-center justify-center rounded-control bg-white/10">
            <X className="h-5 w-5" />
          </Link>
          <h1 className="text-base font-semibold">Quét mã QR</h1>
          <button
            type="button"
            aria-label="Bật đèn flash"
            aria-pressed={torch}
            onClick={() => setTorch((t) => !t)}
            className={cn("flex h-11 w-11 items-center justify-center rounded-control", torch ? "bg-[#fde68a] text-[#0b1220]" : "bg-white/10")}
          >
            <Zap className="h-5 w-5" />
          </button>
        </div>

        <div className="relative mt-9 flex justify-center">
          <div className="relative h-[250px] w-[250px]">
            <div id="qr-region" className="absolute inset-0 overflow-hidden rounded-2xl [&_video]:h-full [&_video]:w-full [&_video]:object-cover" />
            {(["left-0 top-0 border-l-4 border-t-4 rounded-tl-[14px]", "right-0 top-0 border-r-4 border-t-4 rounded-tr-[14px]", "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-[14px]", "bottom-0 right-0 border-b-4 border-r-4 rounded-br-[14px]"] as const).map((c) => (
              <span key={c} className={cn("absolute h-[34px] w-[34px] border-white", c)} />
            ))}
            {camera !== "on" && (
              <button type="button" onClick={startCamera} disabled={camera === "starting"} aria-label="Bật camera để quét" className="absolute inset-0" />
            )}
            <span className="pointer-events-none absolute inset-x-[18px] top-[118px] h-0.5 bg-[#60a5fa] shadow-[0_0_14px_#60a5fa]" />
            <span className="absolute inset-x-0 -bottom-[34px] text-center text-[11.5px] text-[#93a3bc]">
              {camera === "starting" ? "Đang mở camera…" : camera === "denied" ? "Không mở được camera – chọn ảnh hoặc mục bên dưới" : camera === "on" ? "Đang quét…" : "Chạm khung để bật camera"}
            </span>
          </div>
        </div>
        <p className="relative mx-8 mt-14 text-center text-sm leading-normal text-[#d6deea]">
          {isTech ? "Đưa mã QR trên cửa phòng hoặc thiết bị vào khung hình" : "Đưa mã QR trên phòng học, thiết bị hoặc sự kiện vào khung hình"}
        </p>
        <div className="relative mt-5 flex justify-center gap-2">
          {(isTech ? ["Phòng học", "Thiết bị"] : ["Phòng học", "Thiết bị", "Sự kiện", "Điểm danh"]).map((k) => (
            <span key={k} className="rounded-full border border-white/[.18] px-2.5 py-1 text-[11.5px] text-[#d6deea]">
              {k}
            </span>
          ))}
        </div>

      </div>

      <div className="contents lg:flex lg:flex-col lg:gap-4">
        <form
          className="hidden rounded-card border border-line bg-white p-[18px] lg:block"
          onSubmit={async (e) => {
            e.preventDefault();
            const target = await resolveCode(code);
            setCodeError(!target);
            if (target) go(target);
          }}
        >
          <label htmlFor="qr-code-input" className="flex items-center gap-2 text-[15px] font-bold">
            <Keyboard className="h-[18px] w-[18px] text-brand" strokeWidth={1.8} aria-hidden />
            Nhập mã in dưới QR
          </label>
          <p className="mt-1 text-[13px] text-muted">Ví dụ: P.302 hoặc TB-P302-01</p>
          <div className="mt-3 flex gap-2">
            <input
              id="qr-code-input"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              aria-invalid={codeError}
              aria-describedby={codeError ? "qr-code-error" : undefined}
              placeholder="Mã phòng hoặc thiết bị"
              className="h-11 min-w-0 flex-1 rounded-control border border-line-strong px-3 text-[14px] outline-none focus:border-brand"
            />
            <button type="submit" className="h-11 shrink-0 rounded-control bg-brand px-4 text-[14px] font-semibold text-white hover:bg-brand-ink">
              Mở
            </button>
          </div>
          {codeError && (
            <p id="qr-code-error" role="alert" className="mt-2 text-[12.5px] text-danger">
              Không tìm thấy phòng hoặc thiết bị có mã này. Kiểm tra lại mã in dưới QR.
            </p>
          )}
        </form>
        <div className="relative mt-auto rounded-t-3xl bg-[#121b2d] px-5 pb-7 pt-[18px] lg:mt-0 lg:rounded-card lg:pb-4 lg:text-white">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Quét gần đây</h2>
            <button type="button" onClick={() => fileRef.current?.click()} className="flex min-h-11 items-center gap-1.5 text-[12.5px] font-medium text-[#93c5fd]">
              <ImageIcon className="h-4 w-4" aria-hidden />
              Chọn ảnh
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && scanImage(e.target.files[0])} />
            <div id="qr-file" className="hidden" />
          </div>
          {fileError && <p role="alert" className="mb-1 text-xs text-[#fca5a5]">Không đọc được mã QR của trường trong ảnh này.</p>}
          {recent.length === 0 && <p className="py-2.5 text-xs text-[#93a3bc]">Chưa quét mã nào trên thiết bị này.</p>}
          {recent.map((r, idx) => (
            <Link key={r.href} href={r.href} className={cn("flex items-center gap-3 py-2.5", idx < recent.length - 1 && "border-b border-white/[.08]")}>
              <span className={cn("flex h-[38px] w-[38px] items-center justify-center rounded-[10px] text-[11px] font-bold", r.cls)}>{r.code}</span>
              <span className="flex-1">
                <span className="block text-[13.5px] font-semibold">{r.title}</span>
                <span className="block text-xs text-[#93a3bc]">{r.sub}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
      </div>
    </MobileShell>
  );
}
