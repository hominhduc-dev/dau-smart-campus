"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { Bell, ChevronRight, ClipboardCheck, ListChecks, LogOut, Map as MapIcon, MessageCircle, QrCode, User } from "lucide-react";
import { PushToggleButton } from "@/components/push-toggle";
import { WebSearch } from "@/components/web/web-nav";
import { chatReadServer, chatReadSnapshot, parseChatRead, subscribeChatRead, unreadOf } from "@/lib/chat-read";
import { cn } from "@/lib/cn";
import { userById } from "@/lib/mock-data";
import { useApp } from "@/lib/store";

export type TechNavKey = "tasks" | "maintenance" | "chat" | "scan" | "map" | "notif" | "me";

const TECH_NAV: { key: TechNavKey; href: string; label: string; Icon: typeof ListChecks }[] = [
  { key: "tasks", href: "/tech", label: "Việc của tôi", Icon: ListChecks },
  { key: "maintenance", href: "/tech/maintenance", label: "Bảo trì định kỳ", Icon: ClipboardCheck },
  { key: "chat", href: "/messages", label: "Tin nhắn sự cố", Icon: MessageCircle },
  { key: "scan", href: "/scan", label: "Quét QR", Icon: QrCode },
  { key: "map", href: "/map", label: "Sơ đồ mặt bằng", Icon: MapIcon },
  { key: "notif", href: "/notifications", label: "Thông báo", Icon: Bell },
  { key: "me", href: "/profile", label: "Cá nhân", Icon: User },
];

/** Menu bên của bản web Kỹ thuật viên (≥ 1024 px); nhỏ hơn dùng TechNav mobile */
export function TechSideNav({ active }: { active?: TechNavKey }) {
  const router = useRouter();
  const userId = useApp((s) => s.userId);
  const session = useApp((s) => s.session);
  const incidents = useApp((s) => s.incidents);
  const notifications = useApp((s) => s.notifications);
  const techOnShift = useApp((s) => s.techOnShift);
  const setTechOnShift = useApp((s) => s.setTechOnShift);
  const signOut = useApp((s) => s.signOut);

  const read = parseChatRead(useSyncExternalStore(subscribeChatRead, chatReadSnapshot(userId), chatReadServer));

  const mine = incidents.filter((i) => i.assigneeId === userId);
  const openCount = mine.filter((i) => i.status !== "RESOLVED").length;
  const chatUnread = mine.filter((i) => unreadOf(i, userId, read) > 0).length;
  const notifUnread = notifications.filter((n) => n.unread).length;

  const mock = userById(userId);
  const name = session?.user.name ?? mock?.name ?? "";
  const unit = session?.user.unit ?? mock?.unit ?? "";
  const initials = mock?.initials ?? (name.split(" ").slice(-2).map((w) => w[0]).join("").toUpperCase() || "KT");

  const badge: Partial<Record<TechNavKey, number>> = {
    tasks: openCount,
    chat: chatUnread,
    notif: notifUnread,
  };

  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col gap-1 overflow-y-auto border-r border-line bg-white px-4 py-5 lg:flex">
      <Link href="/tech" className="mb-4 flex items-center gap-2.5 px-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/dau-logo.png" alt="Logo Trường Đại học Kiến trúc Đà Nẵng" width={38} height={38} className="h-[38px] w-[38px] shrink-0 object-contain" />
        <span className="text-[15px] font-bold leading-tight">
          DAU Smart Campus
          <span className="block text-[11px] font-semibold text-success">Cổng Kỹ thuật viên</span>
        </span>
      </Link>

      <nav aria-label="Điều hướng kỹ thuật viên" className="flex flex-col gap-1">
        {TECH_NAV.map(({ key, href, label, Icon }) => (
          <Link
            key={key}
            href={href}
            aria-current={active === key ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-control px-3 text-[14px]",
              active === key ? "bg-success-soft font-semibold text-success-ink" : "text-ink/80 hover:bg-canvas",
            )}
          >
            <Icon className="h-5 w-5 shrink-0" strokeWidth={1.8} aria-hidden />
            <span className="flex-1">{label}</span>
            {!!badge[key] && (
              <span
                className={cn(
                  "flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums",
                  key === "tasks" ? "bg-success text-white" : "bg-accent text-white",
                )}
              >
                {badge[key]}
              </span>
            )}
          </Link>
        ))}
      </nav>

      <div className="mt-4 rounded-card border border-line bg-canvas p-3">
        <div className="text-[11.5px] font-medium text-muted">Trạng thái ca trực</div>
        <button
          type="button"
          role="switch"
          aria-checked={techOnShift}
          onClick={() => setTechOnShift(!techOnShift)}
          className={cn(
            "mt-2 flex min-h-11 w-full items-center justify-between rounded-control px-3 text-[13px] font-semibold transition-colors",
            techOnShift ? "bg-success-soft text-success-ink" : "bg-line text-ink/80",
          )}
        >
          <span>{techOnShift ? "● Đang trực" : "○ Ngoài ca"}</span>
          <span className="text-[11.5px] font-normal opacity-80">{techOnShift ? "Nhận điều phối" : "Tạm nghỉ"}</span>
        </button>
      </div>

      <Link
        href="/scan"
        className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-control bg-success text-[14px] font-semibold text-white hover:bg-success-ink"
      >
        <QrCode className="h-5 w-5" strokeWidth={1.8} aria-hidden />
        Quét QR tại phòng
      </Link>

      <div className="mt-auto pt-4">
        <div className="rounded-card border border-line bg-white p-2.5">
          <Link href="/profile" className="flex items-center gap-2.5 rounded-control p-1 hover:bg-canvas">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-success text-[13px] font-bold text-white">{initials}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13.5px] font-semibold">{name}</div>
              <div className="truncate text-[12px] text-muted">
                Kỹ thuật viên{unit ? ` · ${unit}` : ""}
              </div>
            </div>
          </Link>
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-2.5">
            <PushToggleButton className="border border-line bg-canvas text-ink hover:bg-line/40" />
            <button
              type="button"
              onClick={() => {
                signOut();
                router.push("/");
              }}
              className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-control border border-line bg-canvas px-3 text-[13px] font-semibold text-ink hover:bg-line/40"
            >
              <LogOut className="h-4 w-4" aria-hidden />
              Đăng xuất
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

/** Thanh trên của bản web Kỹ thuật viên (≥ 1024 px) */
export function TechTopBar({
  title,
  sub,
  back,
  backLabel,
  right,
}: {
  title: React.ReactNode;
  sub?: React.ReactNode;
  back?: string;
  backLabel?: string;
  right?: React.ReactNode;
}) {
  const notifications = useApp((s) => s.notifications);
  const hasUnread = notifications.some((n) => n.unread);

  return (
    <header className="hidden items-center gap-3 py-6 lg:flex">
      <div className="min-w-0 flex-1">
        {back && (
          <nav aria-label="Đường dẫn" className="mb-1 flex items-center gap-1 text-[13px] text-muted">
            <Link href={back} className="font-medium hover:text-ink">
              {backLabel ?? "Quay lại"}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span aria-current="page" className="truncate">
              {title}
            </span>
          </nav>
        )}
        <h1 className="truncate text-[26px] font-bold tracking-[-0.02em]">{title}</h1>
        {sub && <p className="mt-0.5 truncate text-[14px] text-muted">{sub}</p>}
      </div>
      <WebSearch tech />
      <Link
        href="/notifications"
        aria-label="Thông báo"
        className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-line bg-white hover:bg-canvas"
      >
        <Bell className="h-5 w-5" strokeWidth={1.8} aria-hidden />
        {hasUnread && <span className="absolute right-2.5 top-[9px] h-2 w-2 rounded-full border-2 border-white bg-accent" />}
      </Link>
      {right}
      <Link
        href="/scan"
        className="flex min-h-11 shrink-0 items-center gap-2 rounded-control bg-success px-4 text-[14px] font-semibold text-white hover:bg-success-ink"
      >
        <QrCode className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
        Quét QR
      </Link>
    </header>
  );
}
