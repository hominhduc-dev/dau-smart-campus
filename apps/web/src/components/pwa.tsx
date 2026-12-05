"use client";

import { useEffect } from "react";
import { loadAll, type SendResult } from "@/lib/offline-queue";
import { useApp } from "@/lib/store";

/**
 * Nối ứng dụng với môi trường thật của trình duyệt:
 * - đăng ký Service Worker (chỉ bản production, tránh cache khi đang dev),
 * - nạp hàng đợi còn lưu trong IndexedDB,
 * - nghe sự kiện online/offline và kết quả Background Sync từ Service Worker.
 */
export function Pwa() {
  useEffect(() => {
    const { hydrateQueue, setOnline, applySent, flushQueue } = useApp.getState();

    void loadAll().then(({ pending, sent }) => {
      hydrateQueue(pending, sent);
      if (navigator.onLine && pending.length) void flushQueue();
    });

    if (!navigator.onLine) setOnline(false);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);

    const onMsg = (e: MessageEvent<{ type?: string; results?: SendResult[] }>) => {
      if (e.data?.type === "QUEUE_SYNCED" && e.data.results) applySent(e.data.results);
    };
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", onMsg);
      if (process.env.NODE_ENV === "production") {
        void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
      }
    }

    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      navigator.serviceWorker?.removeEventListener("message", onMsg);
    };
  }, []);

  return null;
}
