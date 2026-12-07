"use client";

import { useEffect } from "react";
import { apiMode } from "@/lib/api";
import { captureInstallPrompt } from "@/lib/install-prompt";
import { loadAll, type QueueFailure, type SendResult } from "@/lib/offline-queue";
import { restoreSession, useApp } from "@/lib/store";

/**
 * Nối ứng dụng với môi trường thật của trình duyệt:
 * - đăng ký Service Worker (chỉ bản production, tránh cache khi đang dev),
 * - nạp hàng đợi còn lưu trong IndexedDB,
 * - nghe sự kiện online/offline và kết quả Background Sync từ Service Worker,
 * - giữ sự kiện cài PWA cho nút "Cài ứng dụng" ở Hồ sơ,
 * - chế độ API: khôi phục phiên đăng nhập (tải sự cố + mở Socket.IO), đếm ngược SLA.
 */
export function Pwa() {
  useEffect(() => {
    const { hydrateQueue, setOnline, applySent, applyFailed, flushQueue, startSession, tickSla } = useApp.getState();

    const releaseInstall = captureInstallPrompt();
    let slaTimer: ReturnType<typeof setInterval> | undefined;
    if (apiMode) {
      const saved = restoreSession();
      const path = window.location.pathname;
      if (saved) startSession(saved);
      else if (path !== "/" && path !== "/register" && path !== "/offline" && path !== "/install") window.location.replace("/");
      slaTimer = setInterval(tickSla, 30_000);
    }

    void loadAll().then(({ pending, sent }) => {
      hydrateQueue(pending, sent);
      if (navigator.onLine && pending.length) void flushQueue();
    });

    if (!navigator.onLine) setOnline(false);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);

    const onMsg = (e: MessageEvent<{ type?: string; results?: SendResult[]; failed?: QueueFailure[] }>) => {
      if (e.data?.type !== "QUEUE_SYNCED") return;
      if (e.data.results?.length) applySent(e.data.results);
      if (e.data.failed?.length) applyFailed(e.data.failed);
    };
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", onMsg);
      if (process.env.NODE_ENV === "production") {
        void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
      }
    }

    return () => {
      releaseInstall();
      clearInterval(slaTimer);
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      navigator.serviceWorker?.removeEventListener("message", onMsg);
    };
  }, []);

  return null;
}
