"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useSyncExternalStore } from "react";
import { ChevronLeft, Home, ListChecks, MessageCircle, Bell, QrCode, User, WifiOff, RefreshCw } from "lucide-react";
import { TechSideNav, TechTopBar, type TechNavKey } from "@/components/web/tech-web-nav";
import { WebSideNav, WebTopBar, type WebNavKey } from "@/components/web/web-nav";
import { apiMode } from "@/lib/api";
import { chatReadServer, chatReadSnapshot, parseChatRead, subscribeChatRead, unreadOf } from "@/lib/chat-read";
import { cn } from "@/lib/cn";
import { CHATS } from "@/lib/future-data";
import { roleRedirect } from "@/lib/role-routes";
import { useApp } from "@/lib/store";

/** Thông tin bản web (≥ 1024 px) của một trang SV/GV hoặc KTV */
export interface WebFrame {
  active?: WebNavKey;
  variant?: "default" | "tech";
  techActive?: TechNavKey;
  title: React.ReactNode;
  sub?: React.ReactNode;
  back?: string;
  backLabel?: string;
  right?: React.ReactNode;
}

const DEFAULT_TECH_TAB: Partial<Record<WebNavKey, TechNavKey>> = {
  scan: "scan",
  chat: "chat",
  requests: "chat",
  notif: "notif",
  me: "me",
};

/** true khi trang đang dùng bản web: PageHeader tự ẩn từ 1024 px vì WebTopBar đã có tiêu đề */
const WebContext = createContext(false);

/**
 * Chế độ API: trang PWA không thuộc vai trò đang đăng nhập (Quản lý mở trang SV, KTV mở Trang chủ SV) → chuyển về trang đúng vai trò.
 * Chế độ demo không chặn: vai trò đổi theo URL (`EnsureRole`), người xem demo phải đi được mọi trang.
 * Đọc window.location trong useEffect (không dùng usePathname ở component dùng chung – AGENTS.md mục 4).
 */
function RoleGuard() {
  const router = useRouter();
  const role = useApp((s) => s.role);
  const signedIn = useApp((s) => s.session !== null);
  useEffect(() => {
    if (!apiMode || !signedIn) return;
    const target = roleRedirect(role, window.location.pathname);
    if (target) router.replace(target);
  }, [role, signedIn, router]);
  return null;
}

/**
 * Khung mobile: căn giữa, rộng tối đa --app-w (430 px trên điện thoại, 640 px từ máy tính bảng trở lên).
 * Truyền `web` để từ 1024 px trở lên trang thành bản web: menu bên + thanh trên + nội dung rộng tối đa 1240 px.
 */
export function MobileShell({
  children,
  className,
  nav,
  banner = true,
  web,
}: {
  children: React.ReactNode;
  className?: string;
  nav?: React.ReactNode;
  /** Ẩn banner mạng chung khi trang tự hiển thị trạng thái (màn Hàng đợi) */
  banner?: boolean;
  web?: WebFrame;
}) {
  const role = useApp((s) => s.role);
  if (!web) {
    return (
      <div className="min-h-dvh bg-[#e9edf2]">
        <div className={cn("relative mx-auto flex min-h-dvh max-w-(--app-w) flex-col bg-canvas", nav && "pb-24", className)}>
          <RoleGuard />
          {banner && <ConnectionBanner />}
          {children}
          {nav}
        </div>
      </div>
    );
  }
  const isTechWeb = web.variant === "tech" || role === "TECHNICIAN";
  const resolvedTechActive = web.techActive ?? (web.active ? DEFAULT_TECH_TAB[web.active] : undefined) ?? "tasks";
  return (
    <WebContext value={true}>
      <div className="min-h-dvh bg-[#e9edf2] lg:flex lg:bg-canvas">
        {isTechWeb ? <TechSideNav active={resolvedTechActive} /> : <WebSideNav active={web.active} />}
        <div
          className={cn(
            "relative mx-auto flex min-h-dvh max-w-(--app-w) flex-col bg-canvas lg:mx-0 lg:min-w-0 lg:max-w-none lg:flex-1 lg:bg-canvas lg:pb-0",
            nav && "pb-24",
            className,
          )}
        >
          <RoleGuard />
          {banner && <ConnectionBanner />}
          <div className="flex min-h-0 flex-1 flex-col lg:mx-auto lg:w-full lg:max-w-[1240px] lg:px-8 lg:pb-10">
            {isTechWeb ? (
              <TechTopBar title={web.title} sub={web.sub} back={web.back} backLabel={web.backLabel} right={web.right} />
            ) : (
              <WebTopBar title={web.title} sub={web.sub} back={web.back} backLabel={web.backLabel} />
            )}
            {children}
          </div>
          {nav && <div className="lg:hidden">{nav}</div>}
        </div>
      </div>
    </WebContext>
  );
}

/** Chỉ hiện ở bản mobile (< 1024 px) khi trang có bản web – dùng cho phần đầu trang riêng của mobile */
export function useWebFrame() {
  return useContext(WebContext);
}

export function PageHeader({
  title,
  subtitle,
  back,
  right,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  back?: string;
  right?: React.ReactNode;
  className?: string;
}) {
  const web = useWebFrame();
  return (
    <header className={cn("sticky top-0 z-20 flex items-center gap-1.5 border-b border-line bg-white px-3 py-2.5", className, web && "lg:hidden")}>
      {back && (
        <Link href={back} aria-label="Quay lại" className="flex h-11 w-11 items-center justify-center rounded-control hover:bg-canvas">
          <ChevronLeft className="h-5 w-5" />
        </Link>
      )}
      <div className={cn("min-w-0 flex-1", !back && "pl-2")}>
        {subtitle && <div className="truncate text-xs text-muted">{subtitle}</div>}
        <h1 className="truncate text-lg font-bold">{title}</h1>
      </div>
      {right}
    </header>
  );
}

/** Thanh tab sinh viên/giảng viên (TabBar.dc.html) – active truyền từ trang, không dùng usePathname để giữ prerender */
export function TabBar({ active }: { active?: "home" | "chat" | "notif" | "me" }) {
  // Badge Chat = số hội thoại có tin chưa đọc (cùng cách đếm với màn Tin nhắn, FR-CHAT-04)
  const userId = useApp((s) => s.userId);
  const incidents = useApp((s) => s.incidents);
  const read = parseChatRead(useSyncExternalStore(subscribeChatRead, chatReadSnapshot(userId), chatReadServer));
  const incidentUnread = incidents.filter(
    (i) => (i.reporterId === userId || i.assigneeId === userId || i.followerIds?.includes(userId)) && unreadOf(i, userId, read) > 0,
  ).length;
  // Hội thoại lớp/khoa/sự kiện chỉ có ở chế độ demo (D07)
  const chatUnread = incidentUnread + (apiMode ? 0 : CHATS.filter((c) => c.tag !== "Sự cố" && c.unread > 0).length);
  const item = (key: NonNullable<typeof active>, href: string, label: string, Icon: typeof Home, badge?: number) => (
    <Link
      href={href}
      className={cn("relative flex min-w-14 flex-col items-center gap-1 py-1.5 text-[11px]", active === key ? "font-semibold text-brand" : "text-muted")}
      aria-current={active === key ? "page" : undefined}
    >
      <Icon className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden />
      {label}
      {!!badge && (
        <span className="absolute right-3 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
          <span className="sr-only">Chưa đọc: </span>
          {badge}
        </span>
      )}
    </Link>
  );
  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed bottom-0 left-1/2 z-30 flex h-20 w-full max-w-(--app-w) -translate-x-1/2 items-start justify-around border-t border-line bg-white pt-2"
    >
      {item("home", "/home", "Trang chủ", Home)}
      {item("chat", "/messages", "Chat", MessageCircle, chatUnread)}
      <Link
        href="/scan"
        aria-label="Quét QR"
        className="-mt-[26px] flex h-[60px] w-[60px] items-center justify-center rounded-[20px] bg-brand text-white shadow-[0_8px_20px_rgba(30,64,175,.3)]"
      >
        <QrCode className="h-[26px] w-[26px]" strokeWidth={1.8} aria-hidden />
      </Link>
      {item("notif", "/notifications", "Thông báo", Bell)}
      {item("me", "/profile", "Cá nhân", User)}
    </nav>
  );
}

/** Thanh điều hướng kỹ thuật viên (kế thừa bố cục 5 ô của TabBar, dùng màu nhận diện KTV) */
export function TechNav({ active }: { active?: "tasks" | "chat" | "notif" | "me" }) {
  const userId = useApp((s) => s.userId);
  const incidents = useApp((s) => s.incidents);
  const notifications = useApp((s) => s.notifications);
  const read = parseChatRead(useSyncExternalStore(subscribeChatRead, chatReadSnapshot(userId), chatReadServer));
  const chatUnread = incidents.filter((i) => i.assigneeId === userId && unreadOf(i, userId, read) > 0).length;
  const notifUnread = notifications.filter((n) => n.unread).length;

  const item = (key: NonNullable<typeof active>, href: string, label: string, Icon: typeof ListChecks, badge?: number) => (
    <Link
      href={href}
      className={cn("relative flex min-w-14 flex-col items-center gap-1 py-1.5 text-[11px]", active === key ? "font-semibold text-success" : "text-muted")}
      aria-current={active === key ? "page" : undefined}
    >
      <Icon className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden />
      {label}
      {!!badge && (
        <span className="absolute right-3 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
          <span className="sr-only">Chưa đọc: </span>
          {badge}
        </span>
      )}
    </Link>
  );

  return (
    <nav
      aria-label="Điều hướng kỹ thuật viên"
      className="fixed bottom-0 left-1/2 z-30 flex h-20 w-full max-w-(--app-w) -translate-x-1/2 items-start justify-around border-t border-line bg-white pt-2"
    >
      {item("tasks", "/tech", "Việc", ListChecks)}
      {item("chat", "/messages", "Chat", MessageCircle, chatUnread)}
      <Link
        href="/scan"
        aria-label="Quét QR"
        className="-mt-[26px] flex h-[60px] w-[60px] items-center justify-center rounded-[20px] bg-success text-white shadow-[0_8px_20px_rgba(4,120,87,.3)]"
      >
        <QrCode className="h-[26px] w-[26px]" strokeWidth={1.8} aria-hidden />
      </Link>
      {item("notif", "/notifications", "Thông báo", Bell, notifUnread)}
      {item("me", "/profile", "Cá nhân", User)}
    </nav>
  );
}

/** Banner trạng thái mạng & realtime – minh hoạ luận điểm độ tin cậy */
export function ConnectionBanner() {
  const realtime = useApp((s) => s.realtime);
  const queued = useApp((s) => s.queue.filter((q) => !q.sentAs && !q.failed).length);
  if (realtime === "connected") return null;
  return (
    <div
      role="status"
      className={cn(
        "sticky top-0 z-40 flex items-center gap-2 px-4 py-2.5 text-[13px] text-white",
        realtime === "offline" ? "bg-[#334155]" : "bg-brand",
      )}
    >
      {realtime === "offline" ? <WifiOff className="h-4 w-4 shrink-0" /> : <RefreshCw className="h-4 w-4 shrink-0 animate-spin" />}
      <span className="flex-1">
        {realtime === "offline" ? (
          <>
            <b>Đang ngoại tuyến</b> · {queued > 0 ? `${queued} báo cáo chờ gửi` : "báo cáo mới sẽ được lưu trên máy"}
          </>
        ) : (
          <>
            <b>Đang kết nối lại</b> · đồng bộ các cập nhật bị lỡ…
          </>
        )}
      </span>
      {realtime === "offline" && (
        <Link href="/offline" className="font-semibold underline underline-offset-2">
          Xem
        </Link>
      )}
    </div>
  );
}
