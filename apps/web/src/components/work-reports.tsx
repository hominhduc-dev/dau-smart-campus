import { Camera, Clock, Package } from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import type { WorkReport } from "@/lib/types";
import { materialsText, OUTCOME } from "@/lib/work";

const SHORT: Record<WorkReport["outcome"], string> = { FIXED: "Đã khắc phục", ON_HOLD: "Tạm hoãn", RETURNED: "Trả việc" };

/** Kết quả xử lý KTV đã báo (FR-LIFE-08) – mới nhất trước. `latestOnly` cho thẻ gọn */
export function WorkReports({ reports, latestOnly, className }: { reports?: WorkReport[]; latestOnly?: boolean; className?: string }) {
  if (!reports?.length) return null;
  const list = [...reports].reverse().slice(0, latestOnly ? 1 : undefined);
  return (
    <section aria-label="Kết quả xử lý" className={cn("flex flex-col gap-2", className)}>
      {list.map((r) => (
        <div key={r.id} className="rounded-[10px] border border-line bg-white px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <Badge tone={OUTCOME[r.outcome].tone}>{SHORT[r.outcome]}</Badge>
            <span className="text-[11.5px] text-muted">
              {r.by} · {r.at}
            </span>
          </div>
          <p className="mt-1.5 text-[13px] leading-snug text-ink">{r.note}</p>
          {(r.materials.length > 0 || r.photos > 0 || r.workMin !== undefined) && (
            <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted">
              {r.materials.length > 0 && (
                <li className="flex items-center gap-1">
                  <Package className="h-3.5 w-3.5" aria-hidden />
                  <span className="sr-only">Vật tư:</span> {materialsText(r.materials)}
                </li>
              )}
              {r.photos > 0 && (
                <li className="flex items-center gap-1">
                  <Camera className="h-3.5 w-3.5" aria-hidden /> {r.photos} ảnh
                </li>
              )}
              {r.workMin !== undefined && (
                <li className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" aria-hidden /> {r.workMin} phút
                </li>
              )}
            </ul>
          )}
        </div>
      ))}
    </section>
  );
}
