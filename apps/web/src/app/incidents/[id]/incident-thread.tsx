"use client";

import { useEffect, useRef, useState } from "react";
import { ImageIcon, MapPin, SendHorizontal, Sparkles } from "lucide-react";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { PhotoPlaceholder, ProgressBar, StatusBadge } from "@/components/incident-bits";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { userById } from "@/lib/mock-data";
import { useApp } from "@/lib/store";

export function IncidentThread({ id }: { id: string }) {
  const incident = useApp((s) => s.incidents.find((i) => i.id === id));
  const userId = useApp((s) => s.userId);
  const role = useApp((s) => s.role);
  const sendMessage = useApp((s) => s.sendMessage);
  const confirmRoomChange = useApp((s) => s.confirmRoomChange);
  const changed = useApp((s) => s.roomChange[id]);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const count = incident?.messages.length ?? 0;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [count]);

  if (!incident) {
    return (
      <MobileShell>
        <PageHeader back="/incidents" title="Không tìm thấy sự cố" />
        <EmptyState title={`Không có sự cố #${id}`} hint="Sự cố có thể đã bị gộp vào một báo cáo khác." />
      </MobileShell>
    );
  }

  const inProgress = ["ACCEPTED", "IN_PROGRESS", "ON_HOLD"].includes(incident.status);
  const showSuggestion = incident.id === "SC-0128" && inProgress;

  return (
    <MobileShell className="h-dvh">
      <PageHeader
        back={role === "TECHNICIAN" ? `/tech/${incident.id}` : "/incidents"}
        subtitle={`#${incident.id} · ${incident.roomCode}`}
        title={incident.title}
        right={<StatusBadge s={incident.status} className="mr-1" />}
      />
      <div className="border-b border-line bg-white px-4 pb-3">
        <ProgressBar s={incident.status} />
      </div>

      <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto px-3.5 py-3">
        {incident.ai && (
          <div className="self-stretch rounded-[14px] border border-[#ddd6fe] bg-[#f5f3ff] px-3 py-2.5 text-[12.5px] leading-snug text-[#4c1d95]">
            <span className="mb-0.5 flex items-center gap-1.5 font-bold">
              <Sparkles className="h-3.5 w-3.5" />
              {incident.ai.source === "LLM" ? "AI phân loại" : "Phân loại theo luật dự phòng"} · độ tin cậy {incident.ai.confidence.toFixed(2).replace(".", ",")}
            </span>
            {incident.ai.note}
          </div>
        )}

        {incident.messages.map((m) => {
          if (m.kind === "system")
            return (
              <div key={m.id} className="self-center rounded-[10px] bg-[#e8ecf1] px-2.5 py-1 text-center text-[11.5px] leading-snug text-muted">
                {m.text} · {m.at}
              </div>
            );
          const mine = m.authorId === userId;
          const author = userById(m.authorId);
          return (
            <div key={m.id} className={cn("flex max-w-[82%] flex-col gap-1", mine ? "items-end self-end" : "self-start")}>
              {!mine && <div className="ml-1 text-[11px] text-muted">{m.authorLabel ?? author?.name}</div>}
              {m.photo && <PhotoPlaceholder label="Ảnh sự cố" className="h-24 w-[150px]" />}
              <div
                className={cn(
                  "px-3 py-2 text-[13.5px] leading-snug",
                  mine ? "rounded-[16px_16px_4px_16px] bg-brand text-white" : "rounded-[16px_16px_16px_4px] border border-line bg-white",
                )}
              >
                {m.text}
              </div>
            </div>
          );
        })}

        {showSuggestion && (
          <div className="flex flex-col gap-2.5 self-stretch rounded-card border border-[#c7d2fe] bg-white p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-brand-ink">
              <Sparkles className="h-4 w-4" /> Hệ thống đề xuất phòng thay thế
            </div>
            <div className="flex justify-between text-[13px]">
              <b>P.308 · Tầng 3</b>
              <span className="text-muted">Trống 14:00–17:00 · 60 chỗ</span>
            </div>
            {changed ? (
              <div className="rounded-[10px] bg-success-soft px-2.5 py-2 text-[12.5px] text-success-ink">Đã đổi sang {changed} · đã báo 42 người tham gia</div>
            ) : role === "STUDENT" || role === "LECTURER" ? (
              <Button size="md" onClick={() => confirmRoomChange(incident.id, "P.308")}>
                Giảng viên xác nhận đổi phòng
              </Button>
            ) : (
              <p className="text-xs text-muted">Chờ giảng viên phụ trách xác nhận.</p>
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        className="flex items-center gap-2 border-t border-line bg-white px-3 pb-6 pt-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          sendMessage(incident.id, text.trim());
          setText("");
        }}
      >
        <button type="button" aria-label="Đính kèm ảnh" className="flex h-11 w-11 items-center justify-center rounded-control bg-[#f1f3f6] text-[#334155]">
          <ImageIcon className="h-5 w-5" />
        </button>
        <button type="button" aria-label="Gửi vị trí" className="flex h-11 w-11 items-center justify-center rounded-control bg-[#f1f3f6] text-[#334155]">
          <MapPin className="h-5 w-5" />
        </button>
        <label htmlFor="msg" className="sr-only">
          Tin nhắn
        </label>
        <input
          id="msg"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Nhắn tin…"
          className="h-11 min-w-0 flex-1 rounded-control border border-line-strong bg-[#f8fafb] px-3 text-sm"
        />
        <button type="submit" aria-label="Gửi" className="flex h-11 w-11 items-center justify-center rounded-control bg-brand text-white">
          <SendHorizontal className="h-5 w-5" />
        </button>
      </form>
    </MobileShell>
  );
}
