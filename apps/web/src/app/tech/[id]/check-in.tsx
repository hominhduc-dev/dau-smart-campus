"use client";

import { useRef, useState } from "react";
import { Camera, ImageIcon, Keyboard, X } from "lucide-react";
import { useQrScanner } from "@/components/qr-scanner";
import { cn } from "@/lib/cn";
import { parseQr } from "@/lib/qr";
import { useApp } from "@/lib/store";

/**
 * KTV xác nhận có mặt tại phòng (FR-LIFE-07): quét QR ở cửa phòng hoặc trên thiết bị trong phòng.
 * Server kiểm tra mã thuộc đúng phòng của sự cố; sai phòng thì báo lỗi và cho quét lại.
 */
export function CheckInSheet({ id, roomCode, onClose }: { id: string; roomCode: string; onClose: () => void }) {
  const checkIn = useApp((s) => s.checkIn);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");

  async function submit(text: string) {
    setBusy(true);
    setError(null);
    try {
      await checkIn(id, text);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không gửi được – thử lại");
    } finally {
      setBusy(false);
    }
  }

  const { camera, start, stop, scanFile } = useQrScanner({
    regionId: "checkin-region",
    fileId: "checkin-file",
    onText: (text) => {
      if (busy) return false;
      if (!parseQr(text)) {
        setError("Đây không phải QR phòng/thiết bị của trường");
        return false;
      }
      void submit(text);
      return true;
    },
  });

  async function fromImage(file: File) {
    setError(null);
    const text = await scanFile(file);
    if (!text || !parseQr(text)) setError("Không đọc được QR phòng/thiết bị của trường trong ảnh này");
    else await submit(text);
  }

  /** Mã in dưới QR: "<tên miền>/r/p302", "r/p302" (phòng) hoặc "TB-P302-01" (thiết bị) */
  function submitTyped() {
    const t = typed.trim();
    if (!t) return;
    const text = parseQr(t) ? t : /^tb-/i.test(t) ? `/e/${t}` : `/r/${t}`;
    if (!parseQr(text)) return setError("Mã không hợp lệ – nhập đúng dòng chữ in dưới QR, ví dụ p302 hoặc TB-P302-01");
    void stop();
    void submit(text);
  }

  const status = busy
    ? "Đang xác nhận…"
    : camera === "starting"
      ? "Đang mở camera…"
      : camera === "on"
        ? "Đang quét…"
        : camera === "denied"
          ? "Không mở được camera – chọn ảnh QR bên dưới"
          : "Chạm khung để bật camera";

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="checkin-title" className="fixed inset-0 z-50 bg-[#0b1220] lg:flex lg:items-center lg:justify-center lg:bg-[#0b1220]/75 lg:p-6 lg:backdrop-blur-xs">
      <div className="mx-auto flex h-full max-w-(--app-w) flex-col text-white lg:h-auto lg:max-h-[90dvh] lg:w-full lg:max-w-[540px] lg:overflow-y-auto lg:rounded-[20px] lg:border lg:border-white/10 lg:bg-[#0b1220] lg:shadow-2xl">
        <div className="flex items-center justify-between p-4">
          <button
            type="button"
            aria-label="Đóng"
            onClick={() => {
              void stop();
              onClose();
            }}
            className="flex h-11 w-11 items-center justify-center rounded-control bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
          <h2 id="checkin-title" className="text-base font-semibold">
            Xác nhận có mặt
          </h2>
          <span className="w-11" />
        </div>

        <p className="mx-8 text-center text-sm leading-normal text-[#d6deea]">
          Quét QR dán ở cửa <b className="text-white">{roomCode}</b> hoặc trên một thiết bị trong phòng
        </p>

        <div className="mt-8 flex justify-center">
          <div className="relative h-[250px] w-[250px]">
            <div id="checkin-region" className="absolute inset-0 overflow-hidden rounded-2xl [&_video]:h-full [&_video]:w-full [&_video]:object-cover" />
            {(["left-0 top-0 border-l-4 border-t-4 rounded-tl-[14px]", "right-0 top-0 border-r-4 border-t-4 rounded-tr-[14px]", "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-[14px]", "bottom-0 right-0 border-b-4 border-r-4 rounded-br-[14px]"] as const).map((c) => (
              <span key={c} className={cn("absolute h-[34px] w-[34px] border-white", c)} />
            ))}
            {camera !== "on" && !busy && (
              <button type="button" onClick={() => void start()} disabled={camera === "starting"} aria-label="Bật camera để quét" className="absolute inset-0 flex items-center justify-center">
                <Camera className="h-10 w-10 text-white/60" aria-hidden />
              </button>
            )}
          </div>
        </div>
        <p className="mt-4 text-center text-[12px] text-[#93a3bc]" aria-live="polite">
          {status}
        </p>

        {error && (
          <div role="alert" className="mx-5 mt-4 rounded-card bg-[rgba(239,68,68,.15)] px-3.5 py-3 text-[13px] leading-snug text-[#fecaca]">
            {error}
            {camera !== "on" && <span className="mt-1 block text-[12px] text-[#fca5a5]">Chạm khung để quét lại.</span>}
          </div>
        )}

        <div className="mt-auto flex flex-col gap-2.5 px-5 pb-8">
          {typing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitTyped();
              }}
              className="flex gap-2"
            >
              <input
                autoFocus
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                aria-label="Mã in dưới QR"
                placeholder="p302 hoặc TB-P302-01"
                autoCapitalize="none"
                autoCorrect="off"
                className="h-12 min-w-0 flex-1 rounded-[14px] border border-white/20 bg-white/10 px-3 text-[14px] text-white placeholder:text-[#93a3bc]"
              />
              <button type="submit" disabled={busy || !typed.trim()} className="h-12 rounded-[14px] bg-success px-4 text-[14px] font-semibold text-white disabled:opacity-50">
                Xác nhận
              </button>
            </form>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => setTyping(true)}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-[14px] border border-white/20 text-[14px] font-semibold text-[#d6deea] disabled:opacity-50"
            >
              <Keyboard className="h-5 w-5" aria-hidden />
              Không quét được? Nhập mã in dưới QR
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-[14px] border border-white/20 text-[14px] font-semibold text-[#93c5fd] disabled:opacity-50"
          >
            <ImageIcon className="h-5 w-5" aria-hidden />
            Chọn ảnh QR
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            aria-label="Ảnh mã QR"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void fromImage(f);
            }}
          />
          <div id="checkin-file" className="hidden" />
        </div>
      </div>
    </div>
  );
}
