"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Plus, Sparkles } from "lucide-react";
import { AdminShell, Kpi, Panel } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { Button, buttonVariants } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/primitives";
import { API_URL, apiMode, createEvent, fetchEvents, loadSession, type ApiEvent } from "@/lib/api";
import { cn } from "@/lib/cn";
import { ADMIN_EVENTS, ADMIN_EVENT_STATE } from "@/lib/future-data";

export function AdminEventsView() {
  const qc = useQueryClient();
  const [sel, setSel] = useState(0);
  const [detailOpen, setDetailOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [org, setOrg] = useState("Khoa Kiến trúc");
  const [type, setType] = useState<ApiEvent["type"]>("Workshop");
  const [eventDate, setEventDate] = useState("2026-12-20");
  const [timeLabel, setTimeLabel] = useState("14:00 – 16:30");
  const [place, setPlace] = useState("Hội trường P.101");
  const [capacity, setCapacity] = useState(60);

  const query = useQuery({ queryKey: ["events"], queryFn: fetchEvents, enabled: apiMode });

  const createMut = useMutation({
    mutationFn: () =>
      createEvent(
        { type, org, title: title.trim(), eventDate, timeLabel, place, capacity, description: `${title.trim()} do ${org} tổ chức.` },
        crypto.randomUUID(),
      ),
    onSuccess: () => {
      setShowForm(false);
      setTitle("");
      void qc.invalidateQueries({ queryKey: ["events"] });
    },
  });

  const rows = apiMode
    ? (query.data ?? []).map((e) => {
        const s: keyof typeof ADMIN_EVENT_STATE =
          e.status === "ENDED" ? "Đã kết thúc" : e.registered >= e.capacity ? "Hết chỗ" : e.status === "ONGOING" ? "Đang diễn ra" : "Mở đăng ký";
        return {
          slug: e.slug,
          t: e.title,
          org: e.org,
          d: `${e.eventDate.slice(8, 10)}/${e.eventDate.slice(5, 7)}`,
          place: e.place.split(" · ")[0],
          n: e.registered,
          cap: e.capacity,
          s,
          chk: e.checkedIn,
          fb: e.feedbackCount,
          ai: e.aiSummary ?? "Hệ thống đang tổng hợp phản hồi từ người tham dự.",
        };
      })
    : ADMIN_EVENTS.map((e) => ({ ...e, slug: "workshop-thiet-ke" }));

  const d = rows[sel] ?? rows[0];
  const max = d?.n || 1;
  const totalReg = rows.reduce((acc, r) => acc + r.n, 0);
  const totalChk = rows.reduce((acc, r) => acc + r.chk, 0);
  const chkPct = totalReg ? Math.round((totalChk / totalReg) * 100) : 0;

  const openEvent = (i: number) => {
    setSel(i);
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches) {
      setDetailOpen(true);
    }
  };

  const eventDetail = d ? (
    <>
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
        <Button
          variant="outline"
          className="min-h-11 flex-1"
          onClick={async () => {
            if (!apiMode) return;
            const token = loadSession()?.token;
            const res = await fetch(`${API_URL}/events/${encodeURIComponent(d.slug)}/export`, {
              headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            if (!res.ok) return;
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `su-kien-${d.slug}.csv`;
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          Xuất danh sách
        </Button>
        <Link href="/admin/alerts" className={buttonVariants({ className: "min-h-11 flex-1" })}>
          Gửi thông báo
        </Link>
      </div>
    </>
  ) : null;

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
        <Button onClick={() => setShowForm((v) => !v)}>
          <Plus size={16} aria-hidden />
          Tạo sự kiện
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi label="Sự kiện" value={apiMode ? String(rows.length) : "12"} />
        <Kpi label="Lượt đăng ký" value={apiMode ? String(totalReg) : "1.486"} />
        <Kpi label="Tỷ lệ check-in QR" value={apiMode ? `${chkPct}%` : "88%"} />
        <Kpi label="Đánh giá trung bình" value="4,7/5" />
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <section className="min-w-0 flex-[2_1_560px] rounded-card border border-line bg-white p-2">
          {/* Mobile cards sự kiện */}
          <div className="divide-y divide-[#eef1f4] px-1 md:hidden">
            {rows.map((r, i) => {
              const pctFill = Math.min(100, Math.round((r.n / Math.max(1, r.cap)) * 100));
              return (
                <button
                  key={r.t}
                  type="button"
                  onClick={() => openEvent(i)}
                  className={cn("flex min-h-11 w-full flex-col gap-1.5 rounded-lg px-2 py-3 text-left", i === sel && "bg-brand-soft/40")}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold leading-snug text-ink">{r.t}</div>
                      <div className="text-xs text-muted">
                        {r.org} · {r.d} · {r.place}
                      </div>
                    </div>
                    <Badge tone={ADMIN_EVENT_STATE[r.s]} className="shrink-0">
                      {r.s}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 pt-0.5">
                    <div className="h-1.5 flex-1 rounded-full bg-[#eef1f4]">
                      <div className={cn("h-1.5 rounded-full", r.n >= r.cap ? "bg-accent" : "bg-brand")} style={{ width: `${pctFill}%` }} />
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-muted">
                      {r.n}/{r.cap}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="hidden md:block">
            <Table head={["Sự kiện", "Ngày", "Địa điểm", "Đăng ký", "Trạng thái"]}>
              {rows.map((r, i) => (
                <tr key={r.t} className={cn(i === sel && "bg-brand-soft/50")}>
                  <Td>
                    <button type="button" onClick={() => openEvent(i)} aria-pressed={i === sel} className="text-left font-semibold hover:text-brand">
                      {r.t}
                    </button>
                    <div className="text-[11.5px] text-muted">{r.org}</div>
                  </Td>
                  <Td>{r.d}</Td>
                  <Td className="whitespace-nowrap">{r.place}</Td>
                  <Td className="min-w-[130px]">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 rounded-full bg-[#eef1f4]">
                        <div className={cn("h-1.5 rounded-full", r.n >= r.cap ? "bg-accent" : "bg-brand")} style={{ width: `${Math.min(100, Math.round((r.n / Math.max(1, r.cap)) * 100))}%` }} />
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
          </div>
        </section>

        {d && <Panel className="hidden flex-[1_1_300px] flex-col gap-4 lg:flex">{eventDetail}</Panel>}
      </div>

      <Modal open={detailOpen && !!d} onClose={() => setDetailOpen(false)} label={d ? `Chi tiết sự kiện ${d.t}` : "Chi tiết sự kiện"} title="Chi tiết sự kiện" overlayClassName="lg:hidden">
        {eventDetail}
      </Modal>

      <Modal open={showForm} onClose={() => setShowForm(false)} label="Tạo sự kiện mới" title="Tạo sự kiện mới">
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            if (!apiMode) {
              setShowForm(false);
              return;
            }
            createMut.mutate();
          }}
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tên sự kiện..."
            className="h-11 rounded-control border border-line-strong px-3 text-sm"
            required
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <select value={type} onChange={(e) => setType(e.target.value as ApiEvent["type"])} className="h-11 rounded-control border border-line-strong bg-white px-3 text-sm">
              <option value="Workshop">Workshop</option>
              <option value="Triển lãm">Triển lãm</option>
              <option value="Hội thảo">Hội thảo</option>
              <option value="Cuộc thi">Cuộc thi</option>
            </select>
            <input type="text" value={org} onChange={(e) => setOrg(e.target.value)} placeholder="Đơn vị tổ chức" className="h-11 rounded-control border border-line-strong px-3 text-sm" />
            <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="h-11 rounded-control border border-line-strong px-3 text-sm" />
            <input type="text" value={timeLabel} onChange={(e) => setTimeLabel(e.target.value)} placeholder="Giờ tổ chức" className="h-11 rounded-control border border-line-strong px-3 text-sm" />
            <input type="text" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Địa điểm" className="h-11 rounded-control border border-line-strong px-3 text-sm" />
            <input
              type="number"
              min={5}
              max={2000}
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              placeholder="Sức chứa"
              className="h-11 rounded-control border border-line-strong px-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
              Huỷ
            </Button>
            <Button type="submit" disabled={createMut.isPending}>
              Lưu sự kiện
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
