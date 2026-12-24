"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Plus, Star } from "lucide-react";
import { MobileShell, PageHeader, TechNav } from "@/components/mobile/shell";
import { IncidentCard, kindOf } from "@/components/incident-card";
import { useCategories } from "@/lib/categories";
import { Badge, EmptyState, UnderlineTabs } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { WorkReports } from "@/components/work-reports";
import { apiMode, fetchBookings, type ApiBooking } from "@/lib/api";
import { cn } from "@/lib/cn";
import { CLOSED_REQUESTS, OTHER_REQUESTS } from "@/lib/future-data";
import { useApp } from "@/lib/store";
import type { Incident } from "@/lib/types";

type Tab = "open" | "closed";
/** Yêu cầu đã đóng cũ hơn, không nạp vào bản demo */
const ARCHIVED_CLOSED = apiMode ? 0 : 8;
const BOOKING_STATUS_TONE: Record<ApiBooking["status"], "brand" | "success" | "danger" | "neutral"> = {
  PENDING: "brand",
  APPROVED: "success",
  REJECTED: "danger",
  CANCELLED: "neutral",
};
const BOOKING_STATUS_LABEL: Record<ApiBooking["status"], string> = {
  PENDING: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Từ chối",
  CANCELLED: "Đã huỷ",
};

/** "Xử lý trong 1,5 giờ" – từ lúc báo đến lúc hoàn thành, theo lịch sử có mốc ISO (chế độ API) */
const resolvedIn = (i: Incident) => {
  const from = i.history[0]?.atIso;
  const to = i.history.findLast((h) => h.status === "RESOLVED")?.atIso;
  if (!from || !to) return null;
  const min = Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 60_000));
  if (min < 60) return `Xử lý trong ${min} phút`;
  const h = min / 60;
  return h < 48 ? `Xử lý trong ${h.toFixed(1).replace(".", ",")} giờ` : `Xử lý trong ${Math.round(h / 24)} ngày`;
};

/** Màn "Báo cáo & yêu cầu của tôi" (Requests.dc.html); KTV dùng làm danh sách trao đổi theo việc được giao */
export function IncidentsView() {
  useCategories(); // vẽ lại khi danh mục từ API về hoặc quản lý sửa danh mục
  const role = useApp((s) => s.role);
  const userId = useApp((s) => s.userId);
  const all = useApp((s) => s.incidents);
  const rate = useApp((s) => s.rate);
  const transition = useApp((s) => s.transition);
  const [tab, setTab] = useState<Tab>("open");

  const isTech = role === "TECHNICIAN";
  const { data: myBookings = [] } = useQuery({
    queryKey: ["my-bookings"],
    queryFn: () => fetchBookings({ mine: "1" }),
    enabled: apiMode && !isTech,
  });
  const openBookings = apiMode ? myBookings.filter((b) => b.status === "PENDING") : [];
  const closedBookings = apiMode ? myBookings.filter((b) => b.status !== "PENDING") : [];
  // Người báo trùng đã gộp (FR-REP-07) cũng theo dõi sự cố, nhưng chỉ người báo đầu xác nhận / đánh giá
  const mine = all.filter((i) => (isTech ? i.assigneeId === userId : i.reporterId === userId || i.followerIds?.includes(userId)));
  // Sự cố đã xong nhưng chưa đánh giá vẫn nằm ở "Đang theo dõi" để mời người báo chấm sao
  const tracking = mine.filter((i) => i.status !== "RESOLVED" || !i.rating);
  const closed = mine.filter((i) => i.status === "RESOLVED" && i.rating);
  const openCount = tracking.length + (isTech ? 0 : apiMode ? openBookings.length : OTHER_REQUESTS.length);
  const closedCount = closed.length + (isTech ? 0 : apiMode ? closedBookings.length : CLOSED_REQUESTS.length + ARCHIVED_CLOSED);

  const incidentCard = (i: Incident) => (
    <IncidentCard key={i.id} incident={i} href={isTech ? `/tech/${i.id}` : `/incidents/${i.id}`}>
      {i.status === "AWAITING_CONFIRMATION" && !isTech && <WorkReports reports={i.reports} latestOnly className="mt-3" />}
      {i.reporterId !== userId && !isTech && <div className="mt-2 text-xs text-muted">Bạn đang theo dõi – báo cáo của bạn đã gộp vào sự cố này</div>}
      {i.status === "AWAITING_CONFIRMATION" && !isTech && i.reporterId === userId && (
        <div className="mt-3 flex gap-2 border-t border-[#eef1f4] pt-3">
          <button type="button" onClick={() => transition(i.id, "RESOLVED")} className={buttonVariants({ variant: "success", size: "sm", className: "flex-1" })}>
            Xác nhận đã sửa xong
          </button>
          <button type="button" onClick={() => transition(i.id, "IN_PROGRESS", "Người báo: chưa khắc phục")} className={buttonVariants({ variant: "outline", size: "sm" })}>
            Chưa xong
          </button>
        </div>
      )}

      {i.status === "RESOLVED" && !isTech && i.reporterId === userId && (
        <>
          <div className="mt-1.5 text-xs text-muted">{[resolvedIn(i), "Bạn đánh giá chất lượng thế nào?"].filter(Boolean).join(" · ")}</div>
          <div className="mt-2 flex gap-1" role="group" aria-label="Đánh giá">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-label={`${n} sao`} onClick={() => rate(i.id, n)} className="flex h-11 w-11 items-center justify-center">
                <Star className={cn("h-7 w-7", (i.rating ?? 0) >= n ? "fill-[#f59e0b] text-[#f59e0b]" : "fill-line-strong text-line-strong")} />
              </button>
            ))}
          </div>
        </>
      )}
    </IncidentCard>
  );

  return (
    <MobileShell
      nav={isTech ? <TechNav active="chat" /> : undefined}
      web={
        isTech
          ? { variant: "tech", techActive: "chat", title: "Tin nhắn theo việc", sub: "Theo dõi và mở trao đổi các sự cố được phân công cho bạn." }
          : { active: "requests", title: "Báo cáo & yêu cầu của tôi", sub: "Theo dõi tiến độ các sự cố và yêu cầu anh/chị đã gửi." }
      }
    >
      <div className="border-b border-line bg-white lg:rounded-card lg:border lg:px-2">
        <PageHeader title={isTech ? "Tin nhắn theo việc" : "Báo cáo & yêu cầu của tôi"} back={isTech ? undefined : "/home"} className="static border-b-0 pb-0 pt-4" />
        <div className="mt-2">
          <UnderlineTabs
            activeColor={isTech ? "success" : "brand"}
            tabs={[
              { id: "open", label: `Đang theo dõi (${openCount})` },
              { id: "closed", label: `Đã đóng (${closedCount})` },
            ]}
            value={tab}
            onChange={setTab}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 px-4 pb-28 pt-3.5 lg:grid lg:flex-none lg:grid-cols-2 lg:content-start lg:gap-4 lg:px-0 lg:pb-0 lg:pt-5">
        {tab === "open" ? (
          <>
            {tracking.filter((i) => i.status !== "RESOLVED").map(incidentCard)}
            {!isTech &&
              !apiMode &&
              OTHER_REQUESTS.map((r) => {
                const body = (
                  <>
                    <div className="flex justify-between gap-2">
                      <span className="text-xs text-muted">
                        {r.id} · {r.kind}
                      </span>
                      <Badge tone={r.tone}>{r.status}</Badge>
                    </div>
                    <div className="mt-1 text-[14.5px] font-semibold">{r.title}</div>
                    <div className="mt-1.5 text-xs text-muted">{r.meta}</div>
                  </>
                );
                return r.href ? (
                  <Link key={r.id} href={r.href} className="block rounded-card border border-line bg-white p-3.5">
                    {body}
                  </Link>
                ) : (
                  <div key={r.id} className="rounded-card border border-line bg-white p-3.5">
                    {body}
                  </div>
                );
              })}
            {!isTech &&
              apiMode &&
              openBookings.map((b) => (
                <Link key={b.id} href="/booking" className="block rounded-card border border-line bg-white p-3.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-xs text-muted">
                      #{b.id} · Đặt phòng / thiết bị
                    </span>
                    <Badge tone={BOOKING_STATUS_TONE[b.status]}>{BOOKING_STATUS_LABEL[b.status]}</Badge>
                  </div>
                  <div className="mt-1 text-[14.5px] font-semibold">{b.resourceLabel}</div>
                  <div className="mt-1.5 text-xs text-muted">
                    {b.date} · {b.startTime}–{b.endTime} · {b.purpose}
                  </div>
                </Link>
              ))}
            {tracking.filter((i) => i.status === "RESOLVED").map(incidentCard)}
            {tracking.length === 0 && isTech && <EmptyState title="Chưa có việc nào" hint="Việc được giao sẽ hiện ở đây kèm luồng trao đổi." />}
          </>
        ) : (
          <>
            {closed.map((i) => (
              <Link key={i.id} href={`/incidents/${i.id}`} className="flex items-center justify-between gap-2.5 rounded-card border border-line bg-white p-3.5">
                <div>
                  <div className="text-xs text-muted">
                    #{i.id} · {kindOf(i)}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold">
                    {i.title} – {i.roomCode}
                  </div>
                </div>
                <span className="shrink-0 text-xs text-muted">Hôm nay</span>
              </Link>
            ))}
            {!isTech &&
              !apiMode &&
              CLOSED_REQUESTS.map((h) => (
                <div key={h.id} className="flex items-center justify-between gap-2.5 rounded-card border border-line bg-white p-3.5">
                  <div>
                    <div className="text-xs text-muted">{h.id}</div>
                    <div className="mt-0.5 text-sm font-semibold">{h.t}</div>
                  </div>
                  <span className="shrink-0 text-xs text-muted">{h.d}</span>
                </div>
              ))}
            {!isTech &&
              apiMode &&
              closedBookings.map((b) => (
                <Link key={b.id} href="/booking" className="flex items-center justify-between gap-2.5 rounded-card border border-line bg-white p-3.5">
                  <div>
                    <div className="text-xs text-muted">
                      #{b.id} · {BOOKING_STATUS_LABEL[b.status]}
                    </div>
                    <div className="mt-0.5 text-sm font-semibold">
                      {b.resourceLabel} – {b.purpose}
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-muted">{b.date}</span>
                </Link>
              ))}
          </>
        )}
      </div>

      {!isTech && (
        <Link
          href="/scan"
          className="fixed bottom-7 right-[max(20px,calc(50vw-var(--app-w)/2+20px))] flex lg:hidden h-[52px] items-center gap-2 rounded-2xl bg-accent px-[18px] text-sm font-semibold text-white shadow-[0_8px_20px_rgba(194,65,12,.3)]"
        >
          <Plus className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden /> Tạo yêu cầu
        </Link>
      )}
    </MobileShell>
  );
}
