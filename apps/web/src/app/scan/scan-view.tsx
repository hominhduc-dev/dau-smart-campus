"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ImageIcon, X, Zap } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Nội dung mã QR in tại trường:
 *   https://dau.edu.vn/r/<roomSlug>        – QR phòng
 *   https://dau.edu.vn/e/<equipmentCode>   – QR thiết bị
 */
export function resolveQr(text: string): string | null {
  const m = text.match(/\/(r|e)\/([\w.-]+)/i);
  if (!m) return null;
  return m[1].toLowerCase() === "r" ? `/rooms/${m[2]}` : `/report/${m[2]}`;
}

const RECENT = [
  { code: "PH", title: "Phòng P.302", sub: "QR phòng học · 2 phút trước", href: "/rooms/p302", cls: "bg-[rgba(96,165,250,.15)] text-[#93c5fd]" },
  { code: "TB", title: "Máy chiếu TB-P302-01", sub: "QR thiết bị · 5 phút trước", href: "/report/TB-P302-01", cls: "bg-[rgba(251,146,60,.15)] text-[#fdba74]" },
  { code: "SK", title: "Workshop thiết kế kiến trúc", sub: "QR sự kiện · Hôm qua", href: "/events/workshop-thiet-ke", cls: "bg-[rgba(167,139,250,.15)] text-[#c4b5fd]" },
];

export function ScanView() {
  const router = useRouter();
  const [camera, setCamera] = useState<"idle" | "starting" | "on" | "denied">("idle");
  const [torch, setTorch] = useState(false);
  const scannerRef = useRef<{ stop: () => Promise<void> } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState(false);

  /** Quét mã QR từ ảnh có sẵn trong máy */
  async function scanImage(file: File) {
    setFileError(false);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const text = await new Html5Qrcode("qr-file").scanFile(file, false);
      const target = resolveQr(text);
      if (target) router.push(target);
      else setFileError(true);
    } catch {
      setFileError(true);
    }
  }

  useEffect(() => {
    return () => {
      scannerRef.current?.stop().catch(() => {});
    };
  }, []);

  async function startCamera() {
    setCamera("starting");
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = new Html5Qrcode("qr-region");
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: 220 },
        (text) => {
          const target = resolveQr(text);
          if (target) {
            scanner.stop().catch(() => {});
            router.push(target);
          }
        },
        () => {},
      );
      setCamera("on");
    } catch {
      setCamera("denied");
    }
  }

  return (
    <div className="min-h-dvh bg-[#0b1220]">
      <div className="relative mx-auto flex min-h-dvh max-w-(--app-w) flex-col bg-[#0b1220] text-white">
        <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,.025)_0_1px,transparent_1px_32px),repeating-linear-gradient(90deg,rgba(255,255,255,.025)_0_1px,transparent_1px_32px)]" />
        <div className="relative flex items-center justify-between p-4">
          <Link href="/home" aria-label="Đóng" className="flex h-11 w-11 items-center justify-center rounded-control bg-white/10">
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
        <p className="relative mx-8 mt-14 text-center text-sm leading-normal text-[#d6deea]">Đưa mã QR trên phòng học, thiết bị hoặc sự kiện vào khung hình</p>
        <div className="relative mt-5 flex justify-center gap-2">
          {["Phòng học", "Thiết bị", "Sự kiện", "Điểm danh"].map((k) => (
            <span key={k} className="rounded-full border border-white/[.18] px-2.5 py-1 text-[11.5px] text-[#d6deea]">
              {k}
            </span>
          ))}
        </div>

        <div className="relative mt-auto rounded-t-3xl bg-[#121b2d] px-5 pb-7 pt-[18px]">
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
          {RECENT.map((r, idx) => (
            <Link key={r.href} href={r.href} className={cn("flex items-center gap-3 py-2.5", idx < RECENT.length - 1 && "border-b border-white/[.08]")}>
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
  );
}
