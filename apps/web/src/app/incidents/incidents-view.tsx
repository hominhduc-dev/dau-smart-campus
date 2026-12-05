"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, Star } from "lucide-react";
import { MobileShell, PageHeader, TabBar, TechNav } from "@/components/mobile/shell";
import { ProgressBar, StatusBadge } from "@/components/incident-bits";
import { EmptyState, UnderlineTabs } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { categoryByCode } from "@/lib/mock-data";
import { useApp } from "@/lib/store";

type Tab = "open" | "closed";

export function IncidentsView() {
  const role = useApp((s) => s.role);
  const userId = useApp((s) => s.userId);
  const all = useApp((s) => s.incidents);
  const rate = useApp((s) => s.rate);
  const transition = useApp((s) => s.transition);
  const [tab, setTab] = useState<Tab>("open");

  const isTech = role === "TECHNICIAN";
  const mine = all.filter((i) => (isTech ? i.assigneeId === userId : i.reporterId === userId));
  const open = mine.filter((i) => i.status !== "RESOLVED");
  const closed = mine.filter((i) => i.status === "RESOLVED");
  const list = tab === "open" ? open : closed;

  return (
    <MobileShell nav={isTech ? <TechNav active="chat" /> : <TabBar active="incidents" />}>
      <PageHeader title={isTech ? "Trao đổi theo sự cố" : "Sự cố của tôi"} />
      <div className="bg-white">
        <UnderlineTabs
          tabs={[
            { id: "open", label: `Đang theo dõi (${open.length})` },
            { id: "closed", label: `Đã đóng (${closed.length})` },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>

      <div className="flex flex-col gap-2.5 p-4">
        {list.length === 0 && <EmptyState title="Không có sự cố nào" hint="Khi bạn báo sự cố bằng QR, tiến độ xử lý sẽ hiện ở đây." />}
        {list.map((i) => (
          <div key={i.id} className="rounded-card border border-line bg-white p-3.5">
            <Link href={`/incidents/${i.id}`} className="block">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted">
                  #{i.id} · {categoryByCode(i.category)?.name}
                </span>
                <StatusBadge s={i.status} />
              </div>
              <div className="mt-1 text-[14.5px] font-semibold">
                {i.title} – {i.roomCode}
              </div>
              <div className="mt-2.5">
                <ProgressBar s={i.status} />
              </div>
              <div className="mt-2 text-xs text-muted">
                Cập nhật {i.history.at(-1)?.at} · {i.history.at(-1)?.by}
              </div>
            </Link>

            {i.status === "AWAITING_CONFIRMATION" && !isTech && (
              <div className="mt-3 flex gap-2 border-t border-[#eef1f4] pt-3">
                <button type="button" onClick={() => transition(i.id, "RESOLVED")} className={buttonVariants({ variant: "success", size: "sm", className: "flex-1" })}>
                  Xác nhận đã sửa xong
                </button>
                <button type="button" onClick={() => transition(i.id, "IN_PROGRESS", "Người báo: chưa khắc phục")} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  Chưa xong
                </button>
              </div>
            )}

            {i.status === "RESOLVED" && !isTech && (
              <div className="mt-3 border-t border-[#eef1f4] pt-2.5">
                <div className="text-xs text-muted">{i.rating ? "Cảm ơn bạn đã đánh giá" : "Bạn đánh giá chất lượng xử lý thế nào?"}</div>
                <div className="mt-1 flex" role="group" aria-label="Đánh giá">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" aria-label={`${n} sao`} onClick={() => rate(i.id, n)} className="flex h-10 w-10 items-center justify-center">
                      <Star className={cn("h-6 w-6", (i.rating ?? 0) >= n ? "fill-[#f59e0b] text-[#f59e0b]" : "text-line-strong")} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {!isTech && (
        <div className="pointer-events-none sticky bottom-24 mt-auto flex justify-end px-5 pb-2">
          <Link
            href="/scan"
            className="pointer-events-auto flex h-[52px] items-center gap-2 rounded-2xl bg-accent px-4 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(194,65,12,.3)]"
          >
            <Plus className="h-[18px] w-[18px]" strokeWidth={2.2} /> Báo sự cố
          </Link>
        </div>
      )}
    </MobileShell>
  );
}
