import Link from "next/link";
import { ProgressBar, StatusBadge } from "@/components/incident-bits";
import { cn } from "@/lib/cn";
import { categoryByCode } from "@/lib/mock-data";
import type { Incident } from "@/lib/types";

export const kindOf = (i: Incident) => (i.equipmentCode ? "Sự cố thiết bị" : (categoryByCode(i.category)?.name ?? "Sự cố"));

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
  const open = i.status !== "RESOLVED";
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
              {i.messages.length > 2 && <span className="shrink-0 font-semibold text-brand">{i.messages.length - 2} tin nhắn mới</span>}
            </div>
          </>
        )}
      </Link>
      {children}
    </div>
  );
}
