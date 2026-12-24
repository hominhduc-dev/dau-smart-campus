"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Bell, ChevronRight, DoorOpen, FileText, Home, LayoutGrid, MessageCircle, Monitor, QrCode, Search, TriangleAlert, User, WifiOff } from "lucide-react";
import { cn } from "@/lib/cn";
import { apiMode } from "@/lib/api";
import { ALL_ROOMS, EQUIPMENT, userById } from "@/lib/mock-data";
import { useApp } from "@/lib/store";

/** Mục đang chọn của menu web – trùng prop `active` của WebSideNav.dc.html trên canvas */
export type WebNavKey = "home" | "scan" | "utilities" | "requests" | "chat" | "notif" | "offline" | "me";

const ROLE_LABEL = { STUDENT: "Sinh viên", LECTURER: "Giảng viên", TECHNICIAN: "Kỹ thuật viên", MANAGER: "Quản lý" } as const;

const NAV: { key: WebNavKey; href: string; label: string; Icon: typeof Home }[] = [
  { key: "home", href: "/home", label: "Trang chủ", Icon: Home },
  { key: "scan", href: "/scan", label: "Quét QR phòng", Icon: QrCode },
  { key: "utilities", href: "/utilities", label: "Tiện ích", Icon: LayoutGrid },
  { key: "requests", href: "/incidents", label: "Yêu cầu của tôi", Icon: FileText },
  { key: "chat", href: "/messages", label: "Tin nhắn", Icon: MessageCircle },
  { key: "notif", href: "/notifications", label: "Thông báo", Icon: Bell },
  { key: "offline", href: "/offline", label: "Hàng đợi offline", Icon: WifiOff },
  { key: "me", href: "/profile", label: "Cá nhân", Icon: User },
];

/** Menu bên của bản web sinh viên/giảng viên (WebSideNav.dc.html). Chỉ hiện từ 1024 px; nhỏ hơn dùng TabBar mobile. */
export function WebSideNav({ active }: { active?: WebNavKey }) {
  const unread = useApp((s) => s.notifications.filter((n) => n.unread).length);
  const queued = useApp((s) => s.queue.filter((q) => !q.sentAs && !q.failed).length);
  const session = useApp((s) => s.session);
  const role = useApp((s) => s.role);
  const userId = useApp((s) => s.userId);
  const mock = userById(userId);
  const name = session?.user.name ?? mock?.name ?? "";
  const unit = session?.user.unit ?? mock?.unit ?? "";
  const initials = mock?.initials ?? name.split(" ").slice(-2).map((w) => w[0]).join("").toUpperCase();
  const badge: Partial<Record<WebNavKey, number>> = { notif: unread, offline: queued };

  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col gap-1 overflow-y-auto border-r border-line bg-white px-4 py-5 lg:flex">
      <Link href="/home" className="mb-4 flex items-center gap-2.5 px-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/dau-logo.png" alt="Logo Trường Đại học Kiến trúc Đà Nẵng" width={38} height={38} className="h-[38px] w-[38px] shrink-0 object-contain" />
        <span className="text-[15px] font-bold leading-tight">
          DAU Smart Campus
          <span className="block text-[11px] font-medium text-muted">ĐH Kiến trúc Đà Nẵng</span>
        </span>
      </Link>

      <nav aria-label="Điều hướng chính" className="flex flex-col gap-1">
        {NAV.map(({ key, href, label, Icon }) => {
          const itemHref = key === "utilities" && role === "LECTURER" ? "/teaching" : href;
          const itemLabel = key === "utilities" && role === "LECTURER" ? "Tiện ích giảng dạy" : label;
          return (
          <Link
            key={key}
            href={itemHref}
            aria-current={active === key ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-control px-3 text-[14px]",
              active === key ? "bg-brand-soft font-semibold text-brand" : "text-[#334155] hover:bg-canvas",
            )}
          >
            <Icon className="h-5 w-5 shrink-0" strokeWidth={1.8} aria-hidden />
            <span className="flex-1">{itemLabel}</span>
            {!!badge[key] && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-white">{badge[key]}</span>
            )}
          </Link>
          );
        })}
      </nav>

      <Link
        href="/scan"
        className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-control bg-accent text-[14px] font-semibold text-white hover:bg-accent-ink"
      >
        <TriangleAlert className="h-5 w-5" strokeWidth={1.8} aria-hidden />
        Báo sự cố
      </Link>

      <Link href="/profile" className="mt-auto flex items-center gap-3 rounded-control border border-line p-2.5 hover:bg-canvas">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-brand text-[13px] font-bold text-white">{initials}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-semibold">{name}</span>
          <span className="block truncate text-[12px] text-muted">
            {ROLE_LABEL[role]}
            {unit && ` · ${unit}`}
          </span>
        </span>
      </Link>
    </aside>
  );
}

type Hit = { key: string; href: string; label: string; sub: string; Icon: typeof Home };

/** Bỏ dấu, chữ thường, bỏ khoảng trắng và dấu chấm: "p 302" khớp "P.302", "may chieu" khớp "Máy chiếu" */
const fold = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[\s.]/g, "");

/** Ô tìm kiếm của WebTopBar: lọc ngay trên máy trong sự cố của tôi, phòng và thiết bị – không gọi API */
export function WebSearch({ tech = false }: { tech?: boolean }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const listId = useId();
  const userId = useApp((s) => s.userId);
  const role = useApp((s) => s.role);
  const incidents = useApp((s) => s.incidents);
  const isTech = tech || role === "TECHNICIAN";

  const term = fold(q);
  const hits: Hit[] = [];
  if (term) {
    for (const i of incidents) {
      const mine = isTech ? i.assigneeId === userId : i.reporterId === userId;
      if (mine && (fold(i.id).includes(term) || fold(i.title).includes(term) || fold(i.roomCode).includes(term)))
        hits.push({
          key: `i-${i.id}`,
          href: isTech ? `/tech/${i.id}` : `/incidents/${i.id}`,
          label: `#${i.id} · ${i.title}`,
          sub: `Sự cố · ${i.roomCode}`,
          Icon: FileText,
        });
    }
    // Mọi phòng theo sơ đồ mặt bằng (135 phòng, khớp bảng rooms – D20)
    for (const r of ALL_ROOMS)
      if (fold(r.code).includes(term) || fold(r.kind).includes(term))
        hits.push({ key: `r-${r.slug}`, href: `/rooms/${r.slug}`, label: /^P\.\d/.test(r.code) ? `Phòng ${r.code}` : r.code, sub: `${r.kind} · Tầng ${r.floor}`, Icon: DoorOpen });
    if (apiMode) {
      // Chế độ API: không có danh sách thiết bị công khai – gõ đúng mã in dưới QR thì mở trang báo sự cố, trang đó tra GET /equipment/:code
      const code = q.trim().toUpperCase();
      if (/^TB-[A-Z0-9-]{2,60}$/.test(code))
        hits.push({ key: `e-${code}`, href: `/report/${code}`, label: `Thiết bị ${code}`, sub: "Mở trang báo sự cố của thiết bị", Icon: Monitor });
    } else
      for (const e of EQUIPMENT)
        if (fold(e.code).includes(term) || fold(e.name).includes(term))
          hits.push({ key: `e-${e.code}`, href: `/report/${e.code}`, label: `${e.name} ${e.code}`, sub: `Thiết bị · ${e.roomCode}`, Icon: Monitor });
  }
  const shown = hits.slice(0, 8);

  return (
    <div
      className="relative w-[240px] shrink-0 xl:w-[300px]"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <label className="flex h-11 items-center gap-2 rounded-control border border-line bg-white px-3 focus-within:border-brand">
        <Search className="h-[18px] w-[18px] shrink-0 text-subtle" strokeWidth={1.8} aria-hidden />
        <span className="sr-only">Tìm sự cố, phòng, thiết bị</span>
        <input
          type="search"
          role="combobox"
          aria-autocomplete="list"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={isTech ? "Tìm sự cố được giao, phòng, thiết bị…" : "Tìm sự cố, phòng, thiết bị…"}
          aria-expanded={open && !!term}
          aria-controls={listId}
          className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-subtle"
        />
      </label>
      {open && term && (
        <div id={listId} className="absolute right-0 top-[calc(100%+6px)] z-30 w-[360px] overflow-hidden rounded-card border border-line bg-white shadow-[0_12px_32px_rgba(14,23,38,0.12)]">
          {shown.length === 0 ? (
            <p className="px-4 py-3.5 text-[13.5px] text-muted">Không tìm thấy kết quả cho “{q.trim()}”.</p>
          ) : (
            <ul>
              {shown.map(({ key, href, label, sub, Icon }) => (
                <li key={key}>
                  <Link href={href} onClick={() => setOpen(false)} className="flex min-h-12 items-center gap-3 px-3.5 py-2 hover:bg-canvas focus:bg-canvas focus:outline-none">
                    <Icon className="h-[18px] w-[18px] shrink-0 text-muted" strokeWidth={1.8} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold">{label}</span>
                      <span className="block truncate text-[12px] text-muted">{sub}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {hits.length > shown.length && <p className="border-t border-line px-4 py-2 text-[12px] text-muted">Còn {hits.length - shown.length} kết quả – gõ thêm để lọc.</p>}
        </div>
      )}
    </div>
  );
}

/** Thanh trên của bản web (WebTopBar.dc.html): đường dẫn, tiêu đề trang, ô tìm kiếm, chuông thông báo, nút báo sự cố */
export function WebTopBar({ title, sub, back, backLabel }: { title: React.ReactNode; sub?: React.ReactNode; back?: string; backLabel?: string }) {
  const hasUnread = useApp((s) => s.notifications.some((n) => n.unread));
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
      <WebSearch />
      <Link
        href="/notifications"
        aria-label="Thông báo"
        className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-line bg-white hover:bg-canvas"
      >
        <Bell className="h-5 w-5" strokeWidth={1.8} aria-hidden />
        {hasUnread && <span className="absolute right-2.5 top-[9px] h-2 w-2 rounded-full border-2 border-white bg-accent" />}
      </Link>
      <Link href="/scan" className="flex min-h-11 shrink-0 items-center gap-2 rounded-control bg-accent px-4 text-[14px] font-semibold text-white hover:bg-accent-ink">
        <TriangleAlert className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
        Báo sự cố
      </Link>
    </header>
  );
}
