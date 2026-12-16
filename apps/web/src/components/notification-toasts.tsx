"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, Bell, CheckCircle2, Sparkles, TriangleAlert, X } from "lucide-react";
import { useEmergencyLock } from "@/components/emergency-takeover";
import { cn } from "@/lib/cn";
import { adminPathFor } from "@/lib/role-routes";
import { type AppToast, useApp } from "@/lib/store";

const TONE_STYLE: Record<NonNullable<AppToast["tone"]>, { box: string; iconBg: string; border: string; Icon: typeof Bell }> = {
  brand: { box: "text-brand", iconBg: "bg-brand-soft text-brand", border: "border-line", Icon: Bell },
  accent: { box: "text-accent-ink", iconBg: "bg-warn-soft text-accent-ink", border: "border-warn/40", Icon: AlertTriangle },
  danger: { box: "text-danger", iconBg: "bg-danger-soft text-danger", border: "border-danger/40", Icon: TriangleAlert },
  success: { box: "text-success", iconBg: "bg-success-soft text-success", border: "border-success/35", Icon: CheckCircle2 },
  violet: { box: "text-violet", iconBg: "bg-violet-soft text-violet", border: "border-violet/35", Icon: Sparkles },
};

function ToastItem({
  toast,
  targetHref,
  onOpen,
  onDismiss,
}: {
  toast: AppToast;
  targetHref: string;
  onOpen: (id: string) => void;
  onDismiss: (id: string) => void;
}) {
  const tone = toast.tone ?? "brand";
  const style = TONE_STYLE[tone];
  const { Icon } = style;

  useEffect(() => {
    const delay = tone === "danger" ? 10_000 : 6_000;
    const t = setTimeout(() => onDismiss(toast.id), delay);
    return () => clearTimeout(t);
  }, [toast.id, tone, onDismiss]);

  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      aria-live={tone === "danger" ? "assertive" : "polite"}
      className={cn(
        "pointer-events-auto flex items-start gap-2.5 rounded-card border bg-white p-3 shadow-xl transition-all",
        style.border,
      )}
    >
      <Link
        href={targetHref}
        onClick={() => onOpen(toast.id)}
        className="flex min-w-0 flex-1 items-start gap-2.5 rounded-[10px] p-0.5 hover:bg-canvas/60"
      >
        <span className={cn("mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]", style.iconBg)}>
          <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block text-[11px] font-bold uppercase tracking-wide", style.box)}>
            {toast.scope} · {toast.time}
          </span>
          <span className="mt-0.5 block line-clamp-2 text-[13px] font-semibold leading-snug text-ink">{toast.title}</span>
          {toast.body && <span className="mt-0.5 block line-clamp-2 text-[12px] leading-snug text-muted">{toast.body}</span>}
        </span>
      </Link>
      <button
        type="button"
        aria-label="Đóng pop-up thông báo"
        onClick={() => onDismiss(toast.id)}
        className="hit-44 -mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-muted hover:bg-canvas hover:text-ink"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

/** Cụm pop-up thông báo mới trong ứng dụng (góc trên bên phải desktop / đầu màn hình mobile) */
export function NotificationToasts() {
  const toasts = useApp((s) => s.toasts);
  const dismissToast = useApp((s) => s.dismissToast);
  const markNotificationRead = useApp((s) => s.markNotificationRead);
  const role = useApp((s) => s.role);
  const locked = useEmergencyLock();

  if (locked || toasts.length === 0) return null;

  const handleOpen = (id: string) => {
    markNotificationRead(id);
    dismissToast(id);
  };

  return (
    <aside
      aria-label="Thông báo mới"
      className="pointer-events-none fixed inset-x-3 top-3 z-[60] flex flex-col gap-2 lg:inset-x-auto lg:right-5 lg:top-20 lg:w-[380px]"
    >
      {toasts.map((t) => (
        <ToastItem
          key={t.id}
          toast={t}
          targetHref={role === "MANAGER" ? adminPathFor(t.href) : t.href}
          onOpen={handleOpen}
          onDismiss={dismissToast}
        />
      ))}
    </aside>
  );
}
