"use client";

import Link from "next/link";
import { useState } from "react";
import { MessageCircle, PenSquare, Search } from "lucide-react";
import { MobileShell, TabBar } from "@/components/mobile/shell";
import { Badge, ChipGroup, EmptyState } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { CHATS, CHAT_TAG_TONE, type ChatTag } from "@/lib/future-data";

const TABS = ["Tất cả", "Sự cố", "Lớp & khoa", "Sự kiện"] as const;
const AVATAR: Record<ChatTag, string> = {
  "Sự cố": "bg-accent-soft text-accent",
  "Lớp & khoa": "bg-brand-soft text-brand",
  "Sự kiện": "bg-violet-soft text-violet",
  "Hỗ trợ": "bg-success-soft text-success",
  "Toàn trường": "bg-ink text-white",
};

export function MessagesView() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Tất cả");
  const [q, setQ] = useState("");
  const list = CHATS.filter(
    (c) => (tab === "Tất cả" || c.tag === tab) && (!q || `${c.title} ${c.last}`.toLowerCase().includes(q.toLowerCase())),
  );

  return (
    <MobileShell nav={<TabBar active="chat" />} className="bg-white">
      <div className="flex flex-col gap-3 px-5 pb-2.5 pt-5">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-[-0.02em]">Tin nhắn</h1>
          <button type="button" aria-label="Cuộc trò chuyện mới" className="flex h-11 w-11 items-center justify-center rounded-control bg-brand-soft text-brand">
            <PenSquare size={20} aria-hidden />
          </button>
        </div>
        <label className="flex h-[42px] items-center gap-2 rounded-control bg-[#f1f3f6] px-3 text-muted">
          <Search size={18} aria-hidden />
          <span className="sr-only">Tìm cuộc trò chuyện</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm cuộc trò chuyện, người, sự cố…"
            className="h-full flex-1 bg-transparent text-[13.5px] text-ink outline-none placeholder:text-muted"
          />
        </label>
        <ChipGroup options={TABS} value={tab} onChange={setTab} />
      </div>
      {list.length === 0 ? (
        <EmptyState icon={<MessageCircle size={28} />} title="Không có cuộc trò chuyện" hint="Thử bỏ bộ lọc hoặc đổi từ khoá tìm kiếm." />
      ) : (
        <ul>
          {list.map((c) => {
            const body = (
              <>
                <span className={cn("flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[14px] text-[13px] font-bold", AVATAR[c.tag])}>{c.av}</span>
                <span className="min-w-0 flex-1 border-b border-[#eef1f4] pb-[11px]">
                  <span className="flex justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{c.title}</span>
                    <span className="shrink-0 text-[11.5px] text-muted">{c.time}</span>
                  </span>
                  <span className="mt-0.5 flex items-center justify-between gap-2">
                    <span className="truncate text-[12.5px] text-muted">{c.last}</span>
                    {c.unread > 0 && (
                      <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10.5px] font-bold text-white">
                        <span className="sr-only">Chưa đọc: </span>
                        {c.unread}
                      </span>
                    )}
                  </span>
                  <Badge tone={CHAT_TAG_TONE[c.tag]} pill={false} className="mt-1.5 px-1.5 py-px text-[10.5px]">
                    {c.tag}
                  </Badge>
                </span>
              </>
            );
            return (
              <li key={c.title}>
                {c.href ? (
                  <Link href={c.href} className="flex items-center gap-3 px-5 pt-[11px] hover:bg-canvas">
                    {body}
                  </Link>
                ) : (
                  <div className="flex items-center gap-3 px-5 pt-[11px]">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </MobileShell>
  );
}
