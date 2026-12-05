"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera, X, Zap } from "lucide-react";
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
  { code: "PH", title: "Phòng P.203", sub: "QR phòng học · Hôm qua", href: "/rooms/p203", cls: "bg-[rgba(96,165,250,.15)] text-[#93c5fd]" },
];

export function ScanView() {
  const router = useRouter();
  const [camera, setCamera] = useState<"idle" | "starting" | "on" | "denied">("idle");
  const [torch, setTorch] = useState(false);
  const scannerRef = useRef<{ stop: () => Promise<void> } | null>(null);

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
      <div className="relative mx-auto flex min-h-dvh max-w-[430px] flex-col bg-[#0b1220] text-white">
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

        <div className="relative mt-6 flex justify-center">
          <div className="relative h-[250px] w-[250px]">
            <div id="qr-region" className="absolute inset-0 overflow-hidden rounded-2xl [&_video]:h-full [&_video]:w-full [&_video]:object-cover" />
            {(["left-0 top-0 border-l-4 border-t-4 rounded-tl-[14px]", "right-0 top-0 border-r-4 border-t-4 rounded-tr-[14px]", "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-[14px]", "bottom-0 right-0 border-b-4 border-r-4 rounded-br-[14px]"] as const).map((c) => (
              <span key={c} className={cn("absolute h-[34px] w-[34px] border-white", c)} />
            ))}
            {camera !== "on" && (
              <button
                type="button"
                onClick={startCamera}
                disabled={camera === "starting"}
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-[#d6deea]"
              >
                <Camera className="h-8 w-8" />
                {camera === "starting" ? "Đang mở camera…" : camera === "denied" ? "Không mở được camera – dùng mục bên dưới" : "Chạm để bật camera"}
              </button>
            )}
            <span className="absolute inset-x-[18px] top-[118px] h-0.5 bg-[#60a5fa] shadow-[0_0_14px_#60a5fa]" />
          </div>
        </div>
        <p className="relative mx-8 mt-8 text-center text-sm leading-relaxed text-[#d6deea]">
          Đưa mã QR trên phòng học hoặc thiết bị vào khung hình
        </p>

        <div className="relative mt-auto rounded-t-3xl bg-[#121b2d] px-5 pb-7 pt-4">
          <h2 className="mb-1 text-sm font-semibold">Quét gần đây · mô phỏng khi demo</h2>
          {RECENT.map((r, idx) => (
            <Link key={r.href} href={r.href} className={cn("flex items-center gap-3 py-2.5", idx < RECENT.length - 1 && "border-b border-white/10")}>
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
