"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { BellOff, BellRing, CircleCheck, Smartphone, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { apiMode } from "@/lib/api";
import { cn } from "@/lib/cn";
import { detectPlatform, detectPlatformServer, isStandalone, readPerm, readPermServer, subscribeNever, subscribePerm, type Platform } from "@/lib/platform";
import { subscribeWebPush } from "@/lib/push";
import { useApp } from "@/lib/store";

/** "Để sau" ẩn lời nhắc 7 ngày trên thiết bị này */
const SNOOZE_KEY = "dau.notify-prompt.snooze-until";
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
const snoozeListeners = new Set<() => void>();
function subscribeSnooze(f: () => void) {
  snoozeListeners.add(f);
  window.addEventListener("storage", f);
  return () => {
    snoozeListeners.delete(f);
    window.removeEventListener("storage", f);
  };
}
const readSnoozed = () => Number(localStorage.getItem(SNOOZE_KEY) ?? 0) > Date.now();
function snooze() {
  localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_MS));
  snoozeListeners.forEach((f) => f());
}

/** Trạng thái chung của lời nhắc: quyền, nền tảng, iPhone chưa cài (Safari tab không có Web Push) */
function useNotifyState() {
  const perm = useSyncExternalStore(subscribePerm, readPerm, readPermServer);
  const platform = useSyncExternalStore(subscribeNever, detectPlatform, detectPlatformServer);
  const standalone = useSyncExternalStore(subscribeNever, isStandalone, () => false);
  const iosNeedsInstall = platform === "ios" && !standalone;
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const enable = async () => {
    setBusy(true);
    try {
      const res = await subscribeWebPush();
      setResult(res.ok ? { ok: true, msg: "Đã bật thông báo trên thiết bị này." } : { ok: false, msg: res.reason ?? "Không bật được thông báo." });
    } finally {
      setBusy(false);
    }
  };
  return { perm, platform, iosNeedsInstall, busy, result, enable };
}

const BODY = "Biết ngay khi kỹ thuật viên nhận việc, khi sự cố được xử lý xong và khi có cảnh báo khẩn ở khu vực của bạn.";

/**
 * Lời nhắc bật thông báo ở Trang chủ (FR-ALERT-07): chỉ hiện khi trình duyệt chưa được hỏi quyền.
 * iPhone mở bằng Safari (chưa cài) không có Web Push → nhắc cài ứng dụng trước, dẫn tới /install.
 */
export function NotifyPrompt({ className }: { className?: string }) {
  const { perm, iosNeedsInstall, busy, result, enable } = useNotifyState();
  const snoozed = useSyncExternalStore(subscribeSnooze, readSnoozed, () => true);
  const [closed, setClosed] = useState(false);

  if (closed || (snoozed && !result)) return null;
  if (!result && !iosNeedsInstall && perm !== "default") return null;

  if (result?.ok) {
    return (
      <div role="status" className={cn("flex items-center gap-3 rounded-card border border-line bg-white p-3.5", className)}>
        <CircleCheck className="h-[22px] w-[22px] shrink-0 text-success" aria-hidden />
        <p className="flex-1 text-[13.5px] font-medium">{result.msg}</p>
        <button type="button" aria-label="Đóng" onClick={() => setClosed(true)} className="flex h-11 w-11 items-center justify-center rounded-control text-muted hover:bg-canvas">
          <X className="h-[18px] w-[18px]" aria-hidden />
        </button>
      </div>
    );
  }

  return (
    <section aria-label="Gợi ý bật thông báo" className={cn("relative rounded-card border border-line bg-white p-4", className)}>
      <button
        type="button"
        aria-label="Để sau"
        onClick={snooze}
        className="absolute right-1.5 top-1.5 flex h-11 w-11 items-center justify-center rounded-control text-subtle hover:bg-canvas hover:text-muted"
      >
        <X className="h-[18px] w-[18px]" aria-hidden />
      </button>
      <div className="flex gap-3 pr-8">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-brand-soft text-brand">
          {iosNeedsInstall ? <Smartphone className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden /> : <BellRing className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold">{iosNeedsInstall ? "Cài ứng dụng để nhận thông báo" : "Bật thông báo đẩy"}</h2>
          <p className="mt-1 text-[13px] leading-normal text-muted">
            {iosNeedsInstall ? "Trên iPhone, thông báo đẩy chỉ hoạt động khi mở DAU Smart Campus từ màn hình chính. Mất chưa tới 1 phút." : BODY}
          </p>
        </div>
      </div>
      {result && !result.ok && (
        <p role="alert" className="mt-2.5 rounded-[10px] bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
          {result.msg}
        </p>
      )}
      <div className="mt-3.5 flex gap-2">
        {iosNeedsInstall ? (
          <Link href="/install" className={buttonVariants({ className: "flex-1" })}>
            Xem hướng dẫn cài
          </Link>
        ) : (
          <Button className="flex-1" disabled={busy} onClick={() => void enable()}>
            <BellRing className="h-[18px] w-[18px]" aria-hidden />
            {busy ? "Đang bật…" : "Bật thông báo"}
          </Button>
        )}
        <Button variant="outline" onClick={snooze}>
          Để sau
        </Button>
      </div>
    </section>
  );
}

/** Hướng dẫn mở lại quyền khi trình duyệt đã chặn */
const UNBLOCK: Record<Platform, string> = {
  ios: "Mở Cài đặt của iPhone → Thông báo → DAU Smart Campus → bật Cho phép thông báo.",
  android: "Chạm và giữ biểu tượng DAU Smart Campus → Thông tin ứng dụng → Thông báo → bật. Nếu dùng trong Chrome: ⋮ → Cài đặt → Cài đặt trang web → Thông báo.",
  desktop: "Bấm biểu tượng ổ khoá cạnh thanh địa chỉ → Thông báo → Cho phép, rồi tải lại trang.",
};

/** Bước bật thông báo ở cuối màn /install: đủ mọi trạng thái quyền */
export function NotifySetup({ platform }: { platform: Platform | null }) {
  const { perm, iosNeedsInstall, busy, result, enable } = useNotifyState();
  const target = platform ?? "android";
  const granted = result?.ok || perm === "granted";

  return (
    <section aria-labelledby="notify-setup" className="rounded-card border border-line bg-white p-4 lg:p-5">
      <div className="flex gap-3">
        <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-control", granted ? "bg-success-soft text-success" : perm === "denied" ? "bg-danger-soft text-danger" : "bg-brand-soft text-brand")}>
          {granted ? <CircleCheck className="h-[22px] w-[22px]" aria-hidden /> : perm === "denied" ? <BellOff className="h-[22px] w-[22px]" aria-hidden /> : <BellRing className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="notify-setup" className="text-[15px] font-bold">
            {granted ? "Đã bật thông báo" : perm === "denied" ? "Thông báo đang bị chặn" : "Bước cuối: bật thông báo"}
          </h2>
          <p className="mt-1 text-[13px] leading-normal text-muted">
            {granted
              ? "Bạn sẽ nhận cập nhật sự cố và cảnh báo khẩn kể cả khi đã đóng ứng dụng."
              : perm === "denied"
                ? UNBLOCK[target]
                : iosNeedsInstall
                  ? "Làm xong các bước cài ở trên, mở DAU Smart Campus từ màn hình chính rồi quay lại đây để bật thông báo (cần iOS 16.4 trở lên)."
                  : perm === "unsupported"
                    ? "Trình duyệt này không hỗ trợ thông báo đẩy. Hãy mở bằng Chrome, Edge hoặc Safari bản mới."
                    : BODY}
          </p>
        </div>
      </div>
      {result && !result.ok && (
        <p role="alert" className="mt-2.5 rounded-[10px] bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
          {result.msg}
        </p>
      )}
      {!granted && perm === "default" && !iosNeedsInstall && (
        <Button className="mt-3.5 w-full" disabled={busy} onClick={() => void enable()}>
          <BellRing className="h-[18px] w-[18px]" aria-hidden />
          {busy ? "Đang bật…" : "Bật thông báo"}
        </Button>
      )}
    </section>
  );
}

const ROLE_NOTIFY_BODY = {
  STUDENT: BODY,
  LECTURER: BODY,
  TECHNICIAN: "Nhận thông báo tức thì khi được phân công sự cố mới, sắp đến hạn SLA và khi có cảnh báo khẩn cấp.",
  MANAGER: "Nhận thông báo tức thì khi có sự cố khẩn cấp, quá hạn SLA cần chuyển cấp và phản hồi từ hiện trường.",
} as const;

/** Popup nhắc bật thông báo ngay sau khi đăng nhập / đăng ký thành công nếu người dùng chưa bật */
export function PostLoginNotifyModal() {
  const notifyPromptNonce = useApp((s) => s.notifyPromptNonce);
  const clearNotifyPrompt = useApp((s) => s.clearNotifyPrompt);
  const role = useApp((s) => s.role);
  // Cảnh báo khẩn chưa phản hồi đang chiếm màn hình (EmergencyTakeover): popup nhường chỗ, hiện lại sau khi báo an toàn / cần hỗ trợ
  const emergencyActive = useApp((s) => s.emergencyActive);
  const emergencyAck = useApp((s) => s.emergencyAck);
  const emergencyUp = apiMode && role !== "MANAGER" && emergencyActive && emergencyAck === "none";
  const { perm, platform, iosNeedsInstall } = useNotifyState();

  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [promptOutcome, setPromptOutcome] = useState<{ ok: boolean; warn?: boolean; msg: string } | null>(null);

  useEffect(() => {
    if (notifyPromptNonce === 0) return;
    let cancelled = false;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const check = () => {
      if (cancelled) return;
      const path = window.location.pathname;
      if (path === "/" || path === "/register") {
        attempts += 1;
        if (attempts < 100) timer = setTimeout(check, 150);
        return;
      }

      const currentPerm = readPerm();
      const needsInstall = detectPlatform() === "ios" && !isStandalone();
      if (currentPerm === "granted") {
        clearNotifyPrompt();
        if (apiMode) void subscribeWebPush().catch(() => {});
        return;
      }
      if (needsInstall || currentPerm === "default" || currentPerm === "denied") {
        setPromptOutcome(null);
        setOpen(true);
        return;
      }
      clearNotifyPrompt();
    };

    timer = setTimeout(check, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [notifyPromptNonce, clearNotifyPrompt]);

  const close = () => {
    setOpen(false);
    setPromptOutcome(null);
    clearNotifyPrompt();
  };

  const enableFromModal = async () => {
    setBusy(true);
    try {
      const res = await subscribeWebPush();
      const afterPerm = readPerm();
      if (res.ok) {
        setPromptOutcome({ ok: true, msg: "Đã bật thông báo ứng dụng trên thiết bị này." });
      } else if (afterPerm === "granted") {
        setPromptOutcome({
          ok: true,
          warn: true,
          msg: "Đã cấp quyền thông báo trên trình duyệt. Web Push nền sẽ tự kích hoạt khi máy chủ cấu hình VAPID key.",
        });
      } else {
        setPromptOutcome({ ok: false, msg: res.reason ?? "Không bật được thông báo." });
      }
    } finally {
      setBusy(false);
    }
  };

  const isTech = role === "TECHNICIAN";
  const body = ROLE_NOTIFY_BODY[role];
  const blocked = perm === "denied";

  return (
    <Modal open={open && notifyPromptNonce > 0 && !emergencyUp} onClose={close} label="Bật thông báo ứng dụng" panelClassName="max-w-[440px] p-6">
      {promptOutcome?.ok ? (
        <div className="flex flex-col items-center gap-3 pt-1 text-center">
          <span
            className={cn(
              "flex h-12 w-12 items-center justify-center rounded-card",
              promptOutcome.warn ? "bg-warn-soft text-accent-ink" : "bg-success-soft text-success",
            )}
          >
            <CircleCheck className="h-6 w-6" aria-hidden />
          </span>
          <h2 className="text-lg font-bold text-ink">{promptOutcome.warn ? "Đã cấp quyền trình duyệt" : "Đã bật thông báo"}</h2>
          <p className="text-[13.5px] leading-relaxed text-muted">{promptOutcome.msg}</p>
          <Button variant={isTech ? "success" : "primary"} size="lg" className="mt-2 w-full" onClick={close}>
            Tiếp tục
          </Button>
        </div>
      ) : iosNeedsInstall ? (
        <>
          <div className="flex items-start gap-3 pr-8">
            <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-control", isTech ? "bg-success-soft text-success" : "bg-brand-soft text-brand")}>
              <Smartphone className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[17px] font-bold text-ink">Cài ứng dụng để nhận thông báo</h2>
              <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
                Trên iPhone, thông báo đẩy chỉ hoạt động khi mở DAU Smart Campus từ màn hình chính. Mất chưa tới 1 phút.
              </p>
            </div>
          </div>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <Link
              href="/install"
              onClick={close}
              className={buttonVariants({ variant: isTech ? "success" : "primary", className: "flex-1" })}
            >
              Xem hướng dẫn cài
            </Link>
            <Button variant="outline" onClick={close}>
              Để sau
            </Button>
          </div>
        </>
      ) : blocked ? (
        <>
          <div className="flex items-start gap-3 pr-8">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-danger-soft text-danger">
              <BellOff className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[17px] font-bold text-ink">Thông báo đang bị chặn</h2>
              <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{body}</p>
            </div>
          </div>
          <div className="rounded-control border border-line bg-canvas p-3 text-[13px] leading-relaxed text-ink">
            {UNBLOCK[platform ?? "desktop"]}
          </div>
          {promptOutcome && !promptOutcome.ok && (
            <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
              {promptOutcome.msg}
            </p>
          )}
          <Button variant="outline" size="lg" className="w-full" onClick={close}>
            Đã hiểu, để sau
          </Button>
        </>
      ) : (
        <>
          <div className="flex items-start gap-3 pr-8">
            <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-control", isTech ? "bg-success-soft text-success" : "bg-brand-soft text-brand")}>
              <BellRing className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[17px] font-bold text-ink">Bật thông báo ứng dụng</h2>
              <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{body}</p>
            </div>
          </div>
          {promptOutcome && !promptOutcome.ok && (
            <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
              {promptOutcome.msg}
            </p>
          )}
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <Button variant={isTech ? "success" : "primary"} className="flex-1" disabled={busy} onClick={() => void enableFromModal()}>
              <BellRing className="h-[18px] w-[18px]" aria-hidden />
              {busy ? "Đang bật…" : "Bật thông báo"}
            </Button>
            <Button variant="outline" onClick={close}>
              Để sau
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
}
