"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Plus, Sparkles } from "lucide-react";
import { AdminShell, Kpi, Panel } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { apiMode } from "@/lib/api";
import { campusApi } from "@/lib/campus-api";
import { cn } from "@/lib/cn";
import { ADMIN_EVENTS, ADMIN_EVENT_STATE } from "@/lib/future-data";

export function AdminEventsView() {
  const [sel, setSel] = useState(0);
  const { data: remoteEvents } = useQuery({
    queryKey: ["campus-events"],
    queryFn: campusApi.events,
    enabled: apiMode,
  });
  const rows =
    apiMode && remoteEvents
      ? remoteEvents.map((e) => ({
          t: e.title,
          org: e.org,
          d: e.date,
          place: e.place.split(" · ")[0],
          n: e.registered,
          cap: e.capacity,
          s: e.adminState,
          chk: e.checkedIn,
          fb: e.feedbackCount,
          ai: e.aiSummary || "Chưa có phản hồi mới.",
        }))
      : ADMIN_EVENTS;
  const d = rows[sel] ?? rows[0];
  const max = d.n || 1;

  return (
    <AdminShell
      active="events"
      title="Quản lý sự kiện"
      subtitle={
        <>
          Workshop, triển lãm, hội thảo và cuộc thi của trường, khoa, CLB
        </>
      }
      actions={
        <Button>
          <Plus size={16} aria-hidden />
          Tạo sự kiện
        </Button>
      }
    >
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
        <Kpi label="Sự kiện tháng này" value="12" />
        <Kpi label="Lượt đăng ký" value="1.486" />
        <Kpi label="Tỷ lệ check-in QR" value="88%" />
        <Kpi label="Đánh giá trung bình" value="4,7/5" />
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <section className="min-w-0 flex-[2_1_560px] rounded-card border border-line bg-white p-2">
          <Table head={["Sự kiện", "Ngày", "Địa điểm", "Đăng ký", "Trạng thái"]}>
            {rows.map((r, i) => (
              <tr key={r.t} className={cn(i === sel && "bg-brand-soft/50")}>
                <Td>
                  <button type="button" onClick={() => setSel(i)} aria-pressed={i === sel} className="text-left font-semibold hover:text-brand">
                    {r.t}
                  </button>
                  <div className="text-[11.5px] text-muted">{r.org}</div>
                </Td>
                <Td>{r.d}</Td>
                <Td className="whitespace-nowrap">{r.place}</Td>
                <Td className="min-w-[130px]">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 rounded-full bg-[#eef1f4]">
                      <div className={cn("h-1.5 rounded-full", r.n >= r.cap ? "bg-accent" : "bg-brand")} style={{ width: `${Math.round((r.n / r.cap) * 100)}%` }} />
                    </div>
                    <span className="text-xs tabular-nums">
                      {r.n}/{r.cap}
                    </span>
                  </div>
                </Td>
                <Td>
                  <Badge tone={ADMIN_EVENT_STATE[r.s]}>{r.s}</Badge>
                </Td>
              </tr>
            ))}
          </Table>
        </section>

        <Panel className="flex flex-[1_1_300px] flex-col gap-4">
          <div>
            <div className="text-xs text-muted">
              {d.org} · {d.d}
            </div>
            <h2 className="mt-1 text-lg font-bold leading-snug">{d.t}</h2>
          </div>
          <div>
            <div className="mb-2 text-[12.5px] font-semibold text-[#334155]">Phễu tham gia</div>
            {(
              [
                ["Đăng ký", d.n],
                ["Check-in QR", d.chk],
                ["Phản hồi", d.fb],
              ] as const
            ).map(([l, v]) => (
              <div key={l} className="mb-2 flex items-center gap-2 text-[12.5px]">
                <span className="w-[84px] text-muted">{l}</span>
                <div className="h-2 flex-1 rounded-full bg-[#eef1f4]">
                  <div className="h-2 rounded-full bg-brand" style={{ width: `${Math.round((v / max) * 100)}%` }} />
                </div>
                <b className="w-9 text-right tabular-nums">{v}</b>
              </div>
            ))}
          </div>
          <div className="rounded-control border border-violet/15 bg-violet-soft p-3">
            <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-violet">
              <Sparkles size={14} aria-hidden />
              AI tóm tắt phản hồi
            </div>
            <p className="mt-1 text-[13px] leading-relaxed">{d.ai}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1">
              Xuất danh sách
            </Button>
            <Link href="/admin/alerts" className={buttonVariants({ className: "flex-1" })}>
              Gửi thông báo
            </Link>
          </div>
        </Panel>
      </div>
    </AdminShell>
  );
}
