"use client";

import { useEffect, useRef, useState } from "react";

export type CameraState = "idle" | "starting" | "on" | "denied";

/** Dùng bộ đọc mã vạch có sẵn của trình duyệt (Chrome Android…) khi có – nhanh và chính xác hơn bộ đọc JS */
const READER = { verbose: false, experimentalFeatures: { useBarCodeDetectorIfSupported: true } };

/**
 * Quét QR bằng camera sau hoặc từ ảnh trong máy (html5-qrcode, nạp động khi cần).
 * Dùng chung cho màn Quét (/scan) và bước KTV xác nhận có mặt tại phòng (FR-LIFE-07).
 * `onText` trả về true → đã nhận mã, dừng camera; false → bỏ qua, quét tiếp.
 */
export function useQrScanner({ regionId, fileId, onText }: { regionId: string; fileId: string; onText: (text: string) => boolean }) {
  const [camera, setCamera] = useState<CameraState>("idle");
  const scannerRef = useRef<{ stop: () => Promise<void> } | null>(null);
  const handler = useRef(onText);

  useEffect(() => {
    handler.current = onText;
  });

  useEffect(() => {
    return () => {
      scannerRef.current?.stop().catch(() => {});
      scannerRef.current = null;
    };
  }, []);

  async function stop() {
    const s = scannerRef.current;
    scannerRef.current = null;
    setCamera("idle");
    await s?.stop().catch(() => {});
  }

  async function start() {
    if (scannerRef.current) return;
    setCamera("starting");
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = new Html5Qrcode(regionId, READER);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: 220 },
        (text) => {
          if (handler.current(text)) void stop();
        },
        () => {},
      );
      setCamera("on");
    } catch {
      scannerRef.current = null;
      setCamera("denied");
    }
  }

  /** Đọc QR từ ảnh; null nếu ảnh không có mã */
  async function scanFile(file: File): Promise<string | null> {
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      return await new Html5Qrcode(fileId, READER).scanFile(file, false);
    } catch {
      return null;
    }
  }

  return { camera, start, stop, scanFile };
}
