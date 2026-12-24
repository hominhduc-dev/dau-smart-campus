"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronDown, ChevronLeft, ChevronUp, ImageIcon, MapPin, SendHorizontal, Sparkles, Star } from "lucide-react";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { PhotoPlaceholder, ProgressBar, StatusBadge } from "@/components/incident-bits";
import { IncidentTimeline } from "@/components/incident-timeline";
import { WorkReports } from "@/components/work-reports";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";
import { apiMode } from "@/lib/api";
import { markChatRead } from "@/lib/chat-read";
import { cn } from "@/lib/cn";
import { useEquipmentInfo } from "@/lib/equipment-info";
import { roomByCode, userById } from "@/lib/mock-data";
import { useApp } from "@/lib/store";

export function IncidentThread({ id, embedded = false }: { id: string; embedded?: boolean }) {
  const incident = useApp((s) => s.incidents.find((i) => i.id === id));
  // Chế độ API: mở thẳng đường dẫn thì chờ tải danh sách xong mới kết luận "không tìm thấy"
  const loaded = useApp((s) => s.loaded);
  const userId = useApp((s) => s.userId);
  const role = useApp((s) => s.role);
  const sendMessage = useApp((s) => s.sendMessage);
  const confirmRoomChange = useApp((s) => s.confirmRoomChange);
  const transition = useApp((s) => s.transition);
  const rate = useApp((s) => s.rate);
  const changed = useApp((s) => s.roomChange[id]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [showTimeline, setShowTimeline] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const count = incident?.messages.length ?? 0;

  const status = incident?.status;
  const rating = incident?.rating;
  const equipment = useEquipmentInfo(incident?.equipmentCode);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    // Đang mở luồng: mọi tin hiện có coi như đã đọc (FR-CHAT-04)
    if (count) markChatRead(userId, id, count);
  }, [count, status, rating, userId, id]);

  if (!incident && !loaded) {
    if (embedded) return <EmptyState title="Đang tải…" />;
    const isTech = role === "TECHNICIAN";
    return (
      <MobileShell web={isTech ? { variant: "tech", techActive: "chat", title: `Sự cố #${id}`, back: `/tech/${id}`, backLabel: `Công việc #${id}` } : undefined}>
        <PageHeader back={isTech ? `/tech/${id}` : "/incidents"} title={`#${id}`} />
        <EmptyState title="Đang tải…" />
      </MobileShell>
    );
  }

  if (!incident) {
    if (embedded) return <EmptyState title={`Không có sự cố #${id}`} hint="Sự cố có thể đã bị gộp vào một báo cáo khác." />;
    const isTech = role === "TECHNICIAN";
    return (
      <MobileShell web={isTech ? { variant: "tech", techActive: "chat", title: "Không tìm thấy sự cố", back: "/tech", backLabel: "Việc của tôi" } : undefined}>
        <PageHeader back={isTech ? "/tech" : "/incidents"} title="Không tìm thấy sự cố" />
        <EmptyState title={`Không có sự cố #${id}`} hint="Sự cố có thể đã bị gộp vào một báo cáo khác." />
      </MobileShell>
    );
  }

  const inProgress = ["ACCEPTED", "IN_PROGRESS", "ON_HOLD"].includes(incident.status);
  // Đề xuất phòng thay thế thuộc mảng đặt phòng (ngoài phạm vi, D07) – chỉ trình diễn ở chế độ demo
  const showSuggestion = !apiMode && incident.id === "SC-0128" && inProgress;
  const room = roomByCode(incident.roomCode);
  const locationText = `Vị trí sự cố: ${incident.roomCode}${room ? ` · tầng ${room.floor} · ${room.block}` : ""}${equipment ? ` · ${equipment.name}` : ""}`;

  /** Gửi tin; lỗi (mất mạng, máy chủ từ chối) thì báo và trả lại chữ, không để tin biến mất */
  async function send(body: string, restore?: () => void) {
    setSending(true);
    setSendError(null);
    try {
      await sendMessage(id, body);
    } catch (e) {
      restore?.();
      setSendError(e instanceof TypeError ? "mất kết nối mạng, thử lại khi có mạng" : e instanceof Error && e.message ? e.message : "máy chủ không phản hồi");
    } finally {
      setSending(false);
    }
  }

  const threadPane = (
    <div className={cn("contents lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-hidden lg:bg-canvas", !embedded && "lg:rounded-card lg:border lg:border-line")}>
      <header className="sticky top-0 z-20 border-b border-line bg-white px-3 pb-2.5 pt-3.5 lg:px-5">
        <div className="flex items-center gap-1.5">
          {!embedded && (
            <Link href={role === "TECHNICIAN" ? `/tech/${incident.id}` : "/messages"} aria-label="Quay lại" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control hover:bg-canvas lg:hidden">
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </Link>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[15.5px] font-bold">
              #{incident.id} · {equipment ? `${equipment.name.split(" ").slice(0, 2).join(" ")} ${incident.roomCode}` : incident.title}
            </h1>
            <div className="text-[11.5px] text-muted">{incident.assigneeId ? "3 thành viên · Người báo, KTV, Điều phối" : "2 thành viên · Người báo, Điều phối"}</div>
          </div>
          {embedded && (
            <Link href={`/incidents/${incident.id}`} className="flex h-9 shrink-0 items-center rounded-lg border border-line px-2.5 text-xs font-semibold text-brand hover:bg-canvas">
              Mở toàn trang
            </Link>
          )}
          <StatusBadge s={incident.status} className="shrink-0" />
        </div>
        <div className="mx-1 mt-2.5 flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <ProgressBar s={incident.status} />
          </div>
          <button
            type="button"
            aria-expanded={showTimeline}
            onClick={() => setShowTimeline((v) => !v)}
            className={cn("inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-line bg-white px-2.5 text-[11.5px] font-semibold text-brand", !embedded && "lg:hidden")}
          >
            Tiến trình
            {showTimeline ? <ChevronUp className="h-3.5 w-3.5" aria-hidden /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden />}
          </button>
        </div>
        {showTimeline && <IncidentTimeline incident={incident} className={cn("mt-2.5", !embedded && "lg:hidden")} />}
      </header>

      <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto px-3.5 py-3 lg:px-6 lg:py-5">
        {incident.messages.map((m) => {
          if (m.kind === "system")
            return (
              <div key={m.id} className="self-center max-w-[88%] rounded-[10px] bg-[#e8ecf1] px-2.5 py-[5px] text-center text-[11.5px] leading-[1.4] text-muted">
                {m.text} · {m.at}
              </div>
            );
          const mine = m.authorId === userId;
          const author = userById(m.authorId);
          return (
            <div key={m.id} className={cn("flex flex-col gap-1", mine ? "max-w-[78%] items-end self-end" : "max-w-[84%] self-start")}>
              {!mine && <div className="mb-0.5 ml-1 text-[11px] text-muted">{m.authorLabel ?? (author?.role === "TECHNICIAN" ? `KTV ${author.name}` : author?.name)}</div>}
              {m.photo && <PhotoPlaceholder label="Ảnh sự cố" className="h-24 w-[150px]" />}
              <div
                className={cn(
                  "px-3 py-[9px] text-[13.5px] leading-[1.45]",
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
              <b>Phòng P.308 · Tầng 3</b>
              <span className="text-muted">Trống 14:00–17:00 · 60 chỗ</span>
            </div>
            {changed ? (
              <div className="rounded-[10px] bg-success-soft px-2.5 py-2 text-[12.5px] text-success-ink">Đã đổi sang {changed} · Đã gửi thông báo đến 42 người tham gia</div>
            ) : role === "STUDENT" || role === "LECTURER" ? (
              <Button size="md" onClick={() => confirmRoomChange(incident.id, "P.308")}>
                Giảng viên xác nhận đổi phòng
              </Button>
            ) : (
              <p className="text-xs text-muted">Chờ giảng viên phụ trách xác nhận.</p>
            )}
          </div>
        )}

        {incident.status === "AWAITING_CONFIRMATION" && role !== "TECHNICIAN" && incident.reporterId === userId && (
          <section aria-label="Xác nhận kết quả xử lý" className="flex flex-col gap-2.5 self-stretch rounded-card border border-success/25 bg-white p-3.5">
            <div className="flex items-center gap-2 text-[13px] font-bold text-success-ink">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden />
              Kỹ thuật viên đã báo xử lý xong
            </div>
            <WorkReports reports={incident.reports} latestOnly />
            <p className="text-xs text-muted">Vui lòng kiểm tra hiện trường và xác nhận để hoàn tất và đánh giá chất lượng xử lý.</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => transition(incident.id, "RESOLVED")}
                className={buttonVariants({ variant: "success", size: "sm", className: "flex-1" })}
              >
                Xác nhận đã sửa xong
              </button>
              <button
                type="button"
                onClick={() => transition(incident.id, "IN_PROGRESS", "Người báo: chưa khắc phục")}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Chưa xong
              </button>
            </div>
          </section>
        )}

        {incident.status === "RESOLVED" && role !== "TECHNICIAN" && incident.reporterId === userId && (
          <section aria-label="Đánh giá chất lượng xử lý" className="flex flex-col gap-2 self-stretch rounded-card border border-line bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[13px] font-bold text-ink">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden />
                Sự cố đã hoàn thành
              </div>
              {incident.rating && (
                <span className="rounded-full bg-warn-soft px-2.5 py-0.5 text-[11.5px] font-semibold tabular-nums text-warn-ink">
                  {incident.rating}/5 sao
                </span>
              )}
            </div>
            <p className="text-xs text-muted">
              {incident.rating ? "Cảm ơn bạn đã đánh giá chất lượng xử lý. Bạn có thể chọn lại số sao nếu muốn." : "Bạn đánh giá chất lượng xử lý sự cố này thế nào?"}
            </p>
            <div className="flex gap-1" role="group" aria-label="Đánh giá">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} sao`}
                  aria-pressed={incident.rating === n}
                  onClick={() => rate(incident.id, n)}
                  className="flex h-11 w-11 items-center justify-center rounded-control hover:bg-canvas"
                >
                  <Star className={cn("h-7 w-7", (incident.rating ?? 0) >= n ? "fill-[#f59e0b] text-[#f59e0b]" : "fill-line-strong text-line-strong")} aria-hidden />
                </button>
              ))}
            </div>
          </section>
        )}

        {incident.status === "RESOLVED" && (role === "TECHNICIAN" || incident.reporterId !== userId) && incident.rating && (
          <div className="self-center rounded-[10px] bg-warn-soft px-3 py-1.5 text-center text-[12px] font-medium text-warn-ink">
            Người báo đã đánh giá chất lượng xử lý: {incident.rating}/5 sao
          </div>
        )}
        <div ref={endRef} />
      </div>

      {sendError && (
        <p role="alert" className="border-t border-line bg-danger-soft px-4 py-2 text-[12.5px] text-danger-strong">
          Chưa gửi được tin nhắn – {sendError}
        </p>
      )}
      <form
        className="flex items-center gap-2 border-t border-line bg-white px-3 pb-6 pt-2.5 lg:px-4 lg:pb-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim() || sending) return;
          const body = text.trim();
          setText("");
          void send(body, () => setText((cur) => cur || body));
        }}
      >
        <button
          type="button"
          disabled
          aria-label="Đính kèm ảnh (chưa hỗ trợ)"
          title="Gửi ảnh trong trao đổi chưa hỗ trợ – ảnh hiện trường đính kèm khi báo sự cố"
          className="flex h-11 w-11 items-center justify-center rounded-control bg-[#f1f3f6] text-[#334155] disabled:opacity-50"
        >
          <ImageIcon className="h-5 w-5" />
        </button>
        <button
          type="button"
          aria-label="Gửi vị trí sự cố"
          disabled={sending}
          onClick={() => void send(locationText)}
          className="flex h-11 w-11 items-center justify-center rounded-control bg-[#f1f3f6] text-[#334155]"
        >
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
        <button
          type="submit"
          aria-label="Gửi"
          disabled={sending}
          className="flex h-11 w-11 items-center justify-center rounded-control bg-brand text-white disabled:opacity-60"
        >
          <SendHorizontal className="h-5 w-5" />
        </button>
      </form>
    </div>
  );

  if (embedded) {
    return <div className="flex h-[640px] w-full flex-col overflow-hidden rounded-card">{threadPane}</div>;
  }

  return (
    <MobileShell
      className="h-dvh"
      web={
        role === "TECHNICIAN"
          ? { variant: "tech", techActive: "chat", title: `Sự cố #${incident.id}`, sub: incident.title, back: `/tech/${incident.id}`, backLabel: `Công việc #${incident.id}` }
          : { active: "requests", title: `Sự cố #${incident.id}`, sub: incident.title, back: "/incidents", backLabel: "Yêu cầu của tôi" }
      }
    >
      {/* Từ 1024 px: luồng chat bên trái + Timeline tiến trình theo dõi bên phải */}
      <div className="contents lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-4">
        {threadPane}
        <aside className="hidden lg:flex lg:min-h-0 lg:flex-col lg:gap-3 lg:overflow-y-auto">
          <div className="rounded-card border border-line bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold">Tiến trình xử lý</h2>
              <span className="text-xs text-muted">Hạn xử lý: {incident.slaDeadline}</span>
            </div>
            <IncidentTimeline incident={incident} className="border-0 p-0" />
          </div>
        </aside>
      </div>
    </MobileShell>
  );
}
