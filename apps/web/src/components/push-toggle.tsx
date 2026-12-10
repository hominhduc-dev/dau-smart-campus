"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Bell, BellOff } from "lucide-react";
import { cn } from "@/lib/cn";
import { apiMode } from "@/lib/api";
import { subscribeWebPush, unsubscribeWebPush } from "@/lib/push";

type Perm = NotificationPermission | "unsupported";
const noSubscribe = () => () => {};
const readPerm = (): Perm => ("Notification" in window ? Notification.permission : "unsupported");

/** Nút bật/tắt Web Push nhỏ gọn (44x44 px) dùng chung cho thanh KTV và Quản trị viên */
export function PushToggleButton({ className }: { className?: string }) {
  const perm = useSyncExternalStore(noSubscribe, readPerm, (): Perm => "default");
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (perm !== "granted" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => {
        if (!alive) return;
        if (sub) {
          setSubscribed(true);
          if (apiMode) void subscribeWebPush().catch(() => {});
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [perm]);

  const active = subscribed && perm === "granted";
  const label =
    perm === "unsupported"
      ? "Trình duyệt không hỗ trợ thông báo đẩy"
      : perm === "denied"
        ? "Trình duyệt đang chặn thông báo đẩy"
        : active
          ? "Tắt thông báo đẩy"
          : "Bật thông báo đẩy";

  const toggle = async () => {
    if (busy || perm === "unsupported" || perm === "denied") return;
    setBusy(true);
    setHint(null);
    try {
      if (active) {
        await unsubscribeWebPush();
        setSubscribed(false);
        setHint("Đã tắt thông báo đẩy");
      } else {
        const res = await subscribeWebPush();
        if (res.ok) {
          setSubscribed(true);
          setHint("Đã bật thông báo đẩy");
        } else {
          setHint(res.reason ?? "Không bật được thông báo đẩy");
        }
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      disabled={busy || perm === "unsupported"}
      aria-label={label}
      aria-pressed={active}
      title={hint ?? label}
      onClick={() => void toggle()}
      className={cn(
        "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-control transition-colors disabled:opacity-50",
        className,
      )}
    >
      {active ? <Bell className="h-[18px] w-[18px]" aria-hidden /> : <BellOff className="h-[18px] w-[18px]" aria-hidden />}
      {active && <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-success" aria-hidden />}
    </button>
  );
}
