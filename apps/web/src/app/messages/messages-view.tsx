"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { MessageCircle, MessagesSquare, PenSquare, RotateCcw, Search, Trash2 } from "lucide-react";
import { MobileShell, TabBar, TechNav } from "@/components/mobile/shell";
import { Badge, ChipGroup, EmptyState } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { IncidentThread } from "@/app/incidents/[id]/incident-thread";
import { apiMode, fetchHiddenChats, hideChatRemote, unhideChatRemote } from "@/lib/api";
import {
  chatHiddenServer,
  chatHiddenSnapshot,
  chatReadServer,
  chatReadSnapshot,
  hideChat,
  parseChatHidden,
  parseChatRead,
  subscribeChatHidden,
  subscribeChatRead,
  unhideChat,
  unreadOf,
} from "@/lib/chat-read";
import { CHATS, CHAT_TAG_TONE, type ChatTag } from "@/lib/future-data";
import { STATUS } from "@/lib/labels";
import { useApp } from "@/lib/store";
import type { Incident } from "@/lib/types";

interface Chat {
  av: string;
  title: string;
  last: string;
  time: string;
  unread: number;
  tag: ChatTag;
  href?: string;
  incidentId?: string;
}

const TABS = ["Tất cả", "Sự cố", "Lớp & khoa", "Sự kiện"] as const;
const AVATAR: Record<ChatTag, string> = {
  "Sự cố": "bg-accent-soft text-accent",
  "Lớp & khoa": "bg-brand-soft text-brand",
  "Sự kiện": "bg-violet-soft text-violet",
  "Hỗ trợ": "bg-success-soft text-success",
  "Toàn trường": "bg-ink text-white",
};

/** Hội thoại của một sự cố: tin cuối (kể cả tin hệ thống), số tin chưa đọc của người khác */
function chatOf(i: Incident, me: string, read: Record<string, number>): Chat {
  const last = i.messages.at(-1);
  const who = last?.kind === "system" ? "Hệ thống" : last?.authorId === me ? "Bạn" : (last?.authorLabel ?? "");
  return {
    av: "SC",
    title: `#${i.id} · ${i.title}`,
    last: last ? `${who ? `${who}: ` : ""}${last.text}` : STATUS[i.status].label,
    time: last?.at ?? i.createdAt,
    unread: unreadOf(i, me, read),
    tag: "Sự cố",
    href: `/incidents/${i.id}`,
    incidentId: i.id,
  };
}

const ACTION_W = 84;
const FULL_SWIPE_X = 160;

/** Hàng cuộc trò chuyện hỗ trợ vuốt sang trái để hiện nút Xoá (hoặc vuốt sâu để xoá ngay) */
function SwipeableChatRow({
  chat,
  revealed,
  selected,
  onReveal,
  onSelect,
  onDelete,
  children,
}: {
  chat: Chat;
  revealed: boolean;
  selected: boolean;
  onReveal: (open: boolean) => void;
  onSelect: () => void;
  onDelete: () => void;
  children: React.ReactNode;
}) {
  const [dragX, setDragX] = useState<number | null>(null);
  const startRef = useRef<{ id: number; x: number; y: number; base: number; axis: "none" | "x" | "y" } | null>(null);
  const movedRef = useRef(false);

  const offset = dragX ?? (revealed ? -ACTION_W : 0);
  const dragging = dragX !== null;

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    movedRef.current = false;
    startRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, base: revealed ? -ACTION_W : 0, axis: "none" };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const st = startRef.current;
    if (!st || st.id !== e.pointerId) return;
    const dx = e.clientX - st.x;
    const dy = e.clientY - st.y;
    if (st.axis === "none") {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      st.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (st.axis === "x") {
        movedRef.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    }
    if (st.axis !== "x") return;
    const next = Math.max(-FULL_SWIPE_X - 24, Math.min(0, st.base + dx));
    setDragX(next);
  }

  function finish(e: React.PointerEvent<HTMLDivElement>) {
    const st = startRef.current;
    if (!st || st.id !== e.pointerId) return;
    startRef.current = null;
    if (st.axis !== "x") {
      setDragX(null);
      return;
    }
    const finalX = dragX ?? st.base;
    setDragX(null);
    if (finalX <= -FULL_SWIPE_X) {
      onReveal(false);
      onDelete();
    } else if (finalX <= -ACTION_W / 2) {
      onReveal(true);
    } else {
      onReveal(false);
    }
  }

  const rowCls = cn(
    "flex items-center gap-3 bg-white px-5 pt-[11px] hover:bg-canvas",
    selected && "lg:bg-[#f5f7ff]",
  );

  return (
    <li className="relative overflow-hidden select-none">
      <div className="absolute inset-y-0 right-0 flex w-[84px] items-stretch justify-end bg-danger">
        <button
          type="button"
          tabIndex={revealed ? 0 : -1}
          aria-label={`Xoá cuộc trò chuyện ${chat.title}`}
          onClick={() => {
            onReveal(false);
            onDelete();
          }}
          className="flex w-full flex-col items-center justify-center gap-1 bg-danger text-[12px] font-semibold text-white hover:bg-danger-strong"
        >
          <Trash2 className="h-[18px] w-[18px]" aria-hidden />
          Xoá
        </button>
      </div>

      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finish}
        onPointerCancel={finish}
        style={{ transform: `translate3d(${offset}px, 0, 0)` }}
        className={cn("relative z-10 touch-pan-y bg-white", !dragging && "transition-transform duration-150 ease-out")}
      >
        {chat.href ? (
          <Link
            href={chat.href}
            draggable={false}
            onClick={(e) => {
              if (movedRef.current) {
                e.preventDefault();
                movedRef.current = false;
                return;
              }
              if (revealed) {
                e.preventDefault();
                onReveal(false);
                return;
              }
              if (chat.incidentId && window.matchMedia("(min-width: 1024px)").matches) {
                e.preventDefault();
                onSelect();
              }
            }}
            className={rowCls}
          >
            {children}
          </Link>
        ) : (
          <div
            onClick={() => {
              if (revealed) onReveal(false);
            }}
            className={rowCls}
          >
            {children}
          </div>
        )}
      </div>
    </li>
  );
}

export function MessagesView() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Tất cả");
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [lastDeleted, setLastDeleted] = useState<{ key: string; incidentId?: string; title: string } | null>(null);
  const userId = useApp((s) => s.userId);
  const role = useApp((s) => s.role);
  const incidents = useApp((s) => s.incidents);
  const qc = useQueryClient();
  const read = parseChatRead(useSyncExternalStore(subscribeChatRead, chatReadSnapshot(userId), chatReadServer));
  const localHidden = parseChatHidden(useSyncExternalStore(subscribeChatHidden, chatHiddenSnapshot(userId), chatHiddenServer));
  const { data: serverHiddenIds = [] } = useQuery({
    queryKey: ["hidden-chats", userId],
    queryFn: () => fetchHiddenChats().then((r) => r.incidentIds),
    enabled: apiMode && !!userId,
  });
  // FR-CHAT-04: luồng trao đổi của sự cố mình báo, theo dõi (báo trùng) hoặc được giao; mới hoạt động lên trước
  const isTech = role === "TECHNICIAN";
  const mine = incidents.filter((i) => i.reporterId === userId || i.assigneeId === userId || i.followerIds?.includes(userId) || role === "MANAGER");
  const incidentChats = mine.map((i) => chatOf(i, userId, read)).sort((a, b) => b.unread - a.unread);
  // Hội thoại lớp/khoa/sự kiện là màn trình diễn ngoài phạm vi (D07) – chỉ hiện ở chế độ demo cho SV/GV
  const others: Chat[] = apiMode || isTech ? [] : CHATS.filter((c) => c.tag !== "Sự cố");
  const list = [...incidentChats, ...others].filter((c) => {
    const k = c.href ?? c.title;
    if (apiMode && c.incidentId) {
      if (serverHiddenIds.includes(c.incidentId)) return false;
    } else if (localHidden.includes(k)) {
      return false;
    }
    return (tab === "Tất cả" || c.tag === tab) && (!q || `${c.title} ${c.last}`.toLowerCase().includes(q.toLowerCase()));
  });

  function handleDelete(c: Chat) {
    const k = c.href ?? c.title;
    if (apiMode && c.incidentId) {
      const id = c.incidentId;
      qc.setQueryData<string[]>(["hidden-chats", userId], (cur = []) => (cur.includes(id) ? cur : [...cur, id]));
      void hideChatRemote(id).catch(() => {
        void qc.invalidateQueries({ queryKey: ["hidden-chats", userId] });
      });
    } else {
      hideChat(userId, k);
    }
    if (c.incidentId && selectedId === c.incidentId) setSelectedId(null);
    setRevealedKey(null);
    setLastDeleted({ key: k, incidentId: c.incidentId, title: c.title });
  }

  function handleUndo() {
    if (!lastDeleted) return;
    if (apiMode && lastDeleted.incidentId) {
      const id = lastDeleted.incidentId;
      qc.setQueryData<string[]>(["hidden-chats", userId], (cur = []) => cur.filter((x) => x !== id));
      void unhideChatRemote(id).catch(() => {
        void qc.invalidateQueries({ queryKey: ["hidden-chats", userId] });
      });
    } else {
      unhideChat(userId, lastDeleted.key);
    }
    setLastDeleted(null);
  }

  return (
    <MobileShell
      nav={isTech ? <TechNav active="chat" /> : <TabBar active="chat" />}
      className="bg-white lg:bg-canvas"
      web={{
        active: "chat",
        techActive: "chat",
        title: "Tin nhắn",
        sub: isTech ? "Trao đổi trực tiếp về các sự cố được giao cho bạn." : "Mỗi sự cố có một luồng trao đổi giữa người báo, kỹ thuật viên và điều phối.",
      }}
    >
      {/* Từ 1024 px: danh sách bên trái, khung xem bên phải (canvas WebMessages) */}
      <div className="flex flex-1 flex-col lg:flex-none lg:flex-row lg:gap-4">
      <section aria-label="Danh sách cuộc trò chuyện" className="lg:w-[400px] lg:shrink-0 lg:overflow-hidden lg:rounded-card lg:border lg:border-line lg:bg-white lg:pb-2">
      <div className="flex flex-col gap-3 px-5 pb-2.5 pt-5">
        <div className="flex items-center justify-between lg:hidden">
          <h1 className="text-2xl font-bold tracking-[-0.02em]">Tin nhắn</h1>
          {/* Mỗi luồng trao đổi gắn với một sự cố: bắt đầu bằng báo sự cố (quét QR phòng/thiết bị) */}
          {!isTech && (
            <Link href="/scan" aria-label="Báo sự cố mới để mở luồng trao đổi" className="flex h-11 w-11 items-center justify-center rounded-control bg-brand-soft text-brand">
              <PenSquare size={20} aria-hidden />
            </Link>
          )}
        </div>
        <label className="flex h-11 items-center gap-2 rounded-control bg-[#f1f3f6] px-3 text-muted">
          <Search size={18} aria-hidden />
          <span className="sr-only">Tìm cuộc trò chuyện</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm cuộc trò chuyện, người, sự cố…"
            className="h-full flex-1 bg-transparent text-[13.5px] text-ink outline-none placeholder:text-muted"
          />
        </label>
        {!isTech && <ChipGroup options={TABS} value={tab} onChange={setTab} />}
        {lastDeleted && (
          <div role="status" className="flex items-center justify-between gap-2 rounded-control border border-line bg-canvas px-3 py-2 text-[12.5px]">
            <span className="truncate text-muted">Đã xoá {lastDeleted.title}</span>
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2 font-semibold text-brand hover:bg-brand-soft"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              Hoàn tác
            </button>
          </div>
        )}
      </div>
      {list.length === 0 ? (
        <EmptyState icon={<MessageCircle size={28} />} title="Không có cuộc trò chuyện" hint="Thử bỏ bộ lọc hoặc đổi từ khoá tìm kiếm." />
      ) : (
        <ul>
          {list.map((c) => {
            const k = c.href ?? c.title;
            return (
              <SwipeableChatRow
                key={k}
                chat={c}
                revealed={revealedKey === k}
                selected={Boolean(c.incidentId && selectedId === c.incidentId)}
                onReveal={(open) => setRevealedKey(open ? k : null)}
                onSelect={() => {
                  if (c.incidentId) setSelectedId(c.incidentId);
                }}
                onDelete={() => handleDelete(c)}
              >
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
              </SwipeableChatRow>
            );
          })}
        </ul>
      )}
      </section>
      <section
        aria-label="Nội dung cuộc trò chuyện"
        className={cn(
          "hidden min-h-[560px] flex-1 flex-col rounded-card border border-line bg-white lg:flex",
          !selectedId && "items-center justify-center gap-3 p-8 text-center",
        )}
      >
        {selectedId ? (
          <IncidentThread key={selectedId} id={selectedId} embedded />
        ) : (
          <>
            <span className="flex h-14 w-14 items-center justify-center rounded-card bg-brand-soft text-brand">
              <MessagesSquare className="h-7 w-7" strokeWidth={1.8} aria-hidden />
            </span>
            <h2 className="text-[17px] font-bold">Chọn một cuộc trò chuyện</h2>
            <p className="max-w-[380px] text-[13.5px] leading-relaxed text-muted">
              Chọn một sự cố ở danh sách bên trái để xem và trao đổi trực tiếp tại đây.
            </p>
            <Link href={role === "TECHNICIAN" ? "/tech" : "/incidents"} className="mt-1 flex min-h-11 items-center rounded-control bg-brand px-4 text-[14px] font-semibold text-white hover:bg-brand-ink">
              {role === "TECHNICIAN" ? "Xem việc của tôi" : "Xem sự cố đang theo dõi"}
            </Link>
          </>
        )}
      </section>
      </div>
    </MobileShell>
  );
}
