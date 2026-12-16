"use client";

import Link from "next/link";
import { useState } from "react";
import { Trash2, TriangleAlert } from "lucide-react";
import { MobileShell, TabBar, TechNav } from "@/components/mobile/shell";
import { ChipGroup, EmptyState } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { useApp } from "@/lib/store";
import type { NotificationScope } from "@/lib/types";

const FILTERS = ["Tất cả", "Cá nhân", "Lớp", "Khoa", "Khu vực", "Toàn trường"] as const;
const TECH_FILTERS: readonly (typeof FILTERS)[number][] = ["Tất cả", "Cá nhân", "Khu vực", "Toàn trường"];
const TECH_SCOPES: NotificationScope[] = ["Cá nhân", "Khu vực", "Toàn trường"];
const SCOPE: Record<NotificationScope, { code: string; cls: string }> = {
  "Cá nhân": { code: "CN", cls: "bg-brand-soft text-brand" },
  Lớp: { code: "LỚP", cls: "bg-violet-soft text-violet" },
  Khoa: { code: "KHOA", cls: "bg-[#e3f4ee] text-success" },
  "Khu vực": { code: "KV", cls: "bg-warn-soft text-accent-ink" },
  "Toàn trường": { code: "DAU", cls: "bg-ink text-white" },
};

export function NotificationsView() {
  const role = useApp((s) => s.role);
  const items = useApp((s) => s.notifications);
  const markAllRead = useApp((s) => s.markAllRead);
  const markNotificationRead = useApp((s) => s.markNotificationRead);
  const deleteNotification = useApp((s) => s.deleteNotification);
  const clearNotifications = useApp((s) => s.clearNotifications);
  const emergency = useApp((s) => s.emergencyActive);
  const emergencyAck = useApp((s) => s.emergencyAck);
  const alert = useApp((s) => s.emergency);
  const [f, setF] = useState<(typeof FILTERS)[number]>("Tất cả");
  const isTech = role === "TECHNICIAN";
  const list = items.filter((n) => (f === "Tất cả" || n.scope === f) && (!isTech || n.scope === "Cá nhân" || n.scope === "Khu vực" || n.scope === "Toàn trường"));

  return (
    <MobileShell
      nav={isTech ? <TechNav active="notif" /> : <TabBar active="notif" />}
      web={{ active: "notif", techActive: "notif", title: "Thông báo", sub: isTech ? "Phân công việc, nhắc hạn SLA và cảnh báo khu vực." : "Tin cá nhân, lớp, khoa, khu vực và toàn trường ở cùng một nơi." }}
    >
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-6">
      <div className="lg:overflow-hidden lg:rounded-card lg:border lg:border-line lg:bg-white">
      <div className="flex flex-col gap-3 border-b border-line bg-white px-5 pb-3 pt-5 lg:flex-row-reverse lg:items-center lg:justify-between lg:py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight lg:sr-only">Thông báo</h1>
          <div className="flex items-center gap-3">
            <button type="button" onClick={markAllRead} className={cn("min-h-11 text-[13px] font-semibold", isTech ? "text-success" : "text-brand")}>
              Đánh dấu đã đọc
            </button>
            {items.length > 0 && (
              <button type="button" onClick={clearNotifications} className="min-h-11 text-[13px] font-semibold text-danger hover:underline">
                Xoá tất cả
              </button>
            )}
          </div>
        </div>
        <ChipGroup options={isTech ? TECH_FILTERS : FILTERS} value={f} onChange={setF} />
      </div>

      <div className="flex flex-col gap-2 p-4 lg:p-3">
        {emergency && emergencyAck !== "safe" && (
          <Link href="/emergency" className="flex items-center gap-3 rounded-[14px] bg-danger px-3.5 py-3 text-white">
            <TriangleAlert className="h-6 w-6 shrink-0" strokeWidth={1.8} aria-hidden />
            <span className="flex-1">
              <span className="block text-[11px] font-bold tracking-wide">CẢNH BÁO KHẨN · {alert.tag}</span>
              <span className="block text-[13.5px] font-semibold">{alert.headline}</span>
            </span>
            <span className="text-[11.5px] opacity-90">{alert.at}</span>
          </Link>
        )}
        {list.length === 0 && <EmptyState title="Không có thông báo" hint="Thử chọn bộ lọc khác." />}
        {list.map((n, idx) => (
          <div key={n.id}>
            {(idx === 0 || list[idx - 1].day !== n.day) && <div className="mx-1 mb-2 mt-1.5 text-xs font-semibold text-muted">{n.day}</div>}
            <div className={cn("flex items-center gap-1 rounded-[14px] border bg-white pr-1.5", n.unread ? "border-[#c7d2fe]" : "border-line")}>
              <Link
                href={n.href}
                onClick={() => markNotificationRead(n.id)}
                className="flex min-w-0 flex-1 items-start gap-3 py-3 pl-3 pr-1"
              >
                <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[10.5px] font-bold", SCOPE[n.scope].cls)}>{SCOPE[n.scope].code}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-semibold leading-snug">{n.title}</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {n.scope} · {n.time}
                  </span>
                </span>
                {n.unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" aria-label="Chưa đọc" />}
              </Link>
              <button
                type="button"
                aria-label={`Xoá thông báo: ${n.title}`}
                onClick={() => deleteNotification(n.id)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-muted hover:bg-danger-soft hover:text-danger"
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>
        ))}
      </div>
      </div>

      <aside className="hidden flex-col gap-4 lg:flex">
        <section className="rounded-card border border-line bg-white p-[18px]">
          <h2 className="text-[16px] font-bold">Phạm vi nhận tin</h2>
          <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
            {isTech ? "Thông báo phân công mới, nhắc hạn SLA và cảnh báo khẩn theo khu vực." : "Thông báo đến theo lớp, khoa và khu vực anh/chị vừa quét QR. Cảnh báo khẩn luôn bật."}
          </p>
          <ul className="mt-3">
            {(isTech ? TECH_SCOPES : (Object.keys(SCOPE) as NotificationScope[])).map((k) => (
              <li key={k} className="flex items-center gap-3 border-t border-[#eef1f4] py-2.5 text-[14px]">
                <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-[10px] font-bold", SCOPE[k].cls)}>{SCOPE[k].code}</span>
                <span className="flex-1">{k}</span>
                <span className="text-[12.5px] font-semibold text-success">Đang bật</span>
              </li>
            ))}
          </ul>
        </section>
        <Link
          href="/profile"
          className={cn(
            "flex min-h-11 items-center justify-center rounded-control border bg-white text-[14px] font-semibold",
            isTech ? "border-success text-success hover:bg-success-soft" : "border-brand text-brand hover:bg-brand-soft",
          )}
        >
          Cài đặt thông báo
        </Link>
      </aside>
      </div>
    </MobileShell>
  );
}
