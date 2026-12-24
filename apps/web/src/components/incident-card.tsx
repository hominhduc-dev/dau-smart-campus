"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ProgressBar, StatusBadge } from "@/components/incident-bits";
import { chatReadServer, chatReadSnapshot, parseChatRead, subscribeChatRead, unreadOf } from "@/lib/chat-read";
import { cn } from "@/lib/cn";
import { categoryOf, useCategories } from "@/lib/categories";
import { useApp } from "@/lib/store";
import type { Incident } from "@/lib/types";

export const kindOf = (i: Incident) => (i.equipmentCode ? "Sự cố thiết bị" : (categoryOf(i.category)?.name ?? "Sự cố"));

const lastUpdate = (i: Incident) => {
  const h = i.history.at(-1);
  if (!h) return "";
  if (h.status === "IN_PROGRESS") return `KTV đã có mặt · ${h.at}`;
  if (h.status === "ASSIGNED") return `Đã phân công KTV · ${h.at}`;
  return `Cập nhật ${h.at} · ${h.by}`;
};

/**
 * Thẻ sự cố dùng chung (IncidentCard.dc.html): mã, loại, trạng thái, tiêu đề, tiến độ, cập nhật gần nhất.
 * Dùng ở Trang chủ, Phòng và Yêu cầu của tôi. `children` là phần thao tác riêng của từng màn (xác nhận, chấm sao).
 * "Tin nhắn mới" = tin người khác gửi sau lần mở luồng cuối trên máy này (FR-CHAT-04, lib/chat-read.ts).
 */
export function IncidentCard({
  incident: i,
  href,
  className,
  children,
}: {
  incident: Incident;
  href: string;
  className?: string;
  children?: React.ReactNode;
}) {
  useCategories(); // vẽ lại khi danh mục từ API về hoặc quản lý sửa danh mục
  const open = i.status !== "RESOLVED";
  const userId = useApp((s) => s.userId);
  const unread = unreadOf(i, userId, parseChatRead(useSyncExternalStore(subscribeChatRead, chatReadSnapshot(userId), chatReadServer)));
  return (
    <div className={cn("rounded-card border border-line bg-white p-3.5", className)}>
      <Link href={href} className="block">
        <div className="flex justify-between gap-2">
          <span className="text-xs text-muted">
            #{i.id} · {kindOf(i)}
          </span>
          <StatusBadge s={i.status} />
        </div>
        <div className="mt-1 text-[14.5px] font-semibold">
          {i.title} – {i.roomCode}
        </div>
        {open && (
          <>
            <div className="mt-2.5">
              <ProgressBar s={i.status} />
            </div>
            <div className="mt-2 flex justify-between gap-2 text-xs text-muted">
              <span>{lastUpdate(i)}</span>
              {unread > 0 && <span className="shrink-0 font-semibold text-brand">{unread} tin nhắn mới</span>}
            </div>
          </>
        )}
      </Link>
      {children}
    </div>
  );
}
