"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Sparkles } from "lucide-react";
import { AdminShell } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { cn } from "@/lib/cn";
import { api, apiMode, type ApiInsights, type ApiStats } from "@/lib/api";
import { PRIORITY } from "@/lib/labels";
import { roomByCode } from "@/lib/mock-data";
import { categoryOf, useCategories } from "@/lib/categories";
import { useApp } from "@/lib/store";
import type { Priority } from "@/lib/types";

const DISMISS_KEY = "dau:dismissed-insights";
const DISMISS_EV = "dau:dismissed-insights";
const subscribeDismissed = (cb: () => void) => {
  window.addEventListener(DISMISS_EV, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(DISMISS_EV, cb);
    window.removeEventListener("storage", cb);
  };
};
const readDismissed = () => {
  try {
    return localStorage.getItem(DISMISS_KEY) ?? "[]";
  } catch {
    return "[]";
  }
};
const parseDismissed = (raw: string): string[] => {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
};
const RANGES = ["7 ngày", "30 ngày", "Học kỳ"] as const;
type Range = (typeof RANGES)[number];

/** Số liệu thống kê giả lập theo khoảng thời gian (Dashboard.dc.html) */
const STATS: Record<Range, { total: number; closed: number; trend: string; avg: string; avgTrend: string; rating: string; votes: number; areas: number[]; usage: number[] }> = {
  "7 ngày": { total: 31, closed: 27, trend: "▲ 4% so với kỳ trước", avg: "2,9h", avgTrend: "▼ 0,3h · Hạn 4h", rating: "4,7/5", votes: 24, areas: [11, 7, 6, 4, 3], usage: [91, 79, 66, 38] },
  "30 ngày": { total: 128, closed: 118, trend: "▲ 12% so với kỳ trước", avg: "3,2h", avgTrend: "▼ 0,6h · Hạn 4h", rating: "4,6/5", votes: 96, areas: [42, 31, 24, 19, 12], usage: [87, 76, 64, 42] },
  "Học kỳ": { total: 486, closed: 461, trend: "▲ 8% so với kỳ trước", avg: "3,5h", avgTrend: "▼ 0,4h · Hạn 4h", rating: "4,5/5", votes: 352, areas: [158, 117, 92, 71, 48], usage: [82, 74, 61, 45] },
};
/** Đề xuất giả lập (chế độ demo); chế độ API lấy từ GET /ai/insights */
const MOCK_SUGGESTIONS = [
  "Khối nhà số 1 có số lượng sự cố cao nhất. Nên kiểm tra các thiết bị thường xuyên hư hỏng và bố trí lịch bảo trì phù hợp.",
  "Máy chiếu P.302 hỏng 5 lần trong 3 tháng — đề xuất thay thế thay vì sửa tiếp.",
  "Studio thiết kế dùng 87% công suất — cân nhắc mở thêm khung giờ tối.",
];
const AREA_LABELS = ["Khối 1", "Khối nối", "Khối 2", "Khu xưởng", "Khối 3"];
const USAGE_LABELS = ["Studio thiết kế", "Phòng máy tính", "Phòng tự học", "Phòng hội thảo"];
const PRIORITY_CLS: Record<Priority, string> = {
  EMERGENCY: "bg-danger text-white",
  HIGH: "bg-accent-soft text-accent-ink",
  MEDIUM: "bg-warn-soft text-[#92400e]",
  LOW: "bg-[#f1f3f6] text-[#334155]",
};
const RANGE_CODE: Record<Range, ApiStats["range"]> = { "7 ngày": "7d", "30 ngày": "30d", "Học kỳ": "semester" };
const dec = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 1 });

/** Số liệu API → cùng dạng với bảng giả lập */
function fromApi(a: ApiStats): (typeof STATS)[Range] & { resourceUsage: { label: string; pct: number }[] } {
  const change = a.prev.total ? Math.round(((a.total - a.prev.total) / a.prev.total) * 100) : 0;
  const avg = a.avgHours ?? 0;
  const diff = a.prev.avgHours === null ? 0 : avg - a.prev.avgHours;
  return {
    total: a.total,
    closed: a.closed,
    trend: `${change >= 0 ? "▲" : "▼"} ${Math.abs(change)}% so với kỳ trước`,
    avg: `${dec(avg)}h`,
    avgTrend: `${diff <= 0 ? "▼" : "▲"} ${dec(Math.abs(diff))}h · Hạn ${dec(a.slaHighHours)}h`,
    rating: a.rating === null ? "—" : `${dec(a.rating)}/5`,
    votes: a.votes,
    areas: AREA_LABELS.map((l) => a.areas[l] ?? 0),
    usage: [],
    resourceUsage: a.resourceUsage ?? [],
  };
}

const LOADING: Omit<(typeof STATS)[Range], "usage"> = { total: 0, closed: 0, trend: "Đang tải…", avg: "—", avgTrend: "Đang tải…", rating: "—", votes: 0, areas: [0, 0, 0, 0, 0] };
const fmtSla = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
const cardCls = "rounded-card border border-line bg-white p-4 sm:p-5";

export function DashboardView() {
  useCategories(); // vẽ lại khi danh mục từ API về hoặc quản lý sửa danh mục
  const incidents = useApp((s) => s.incidents);
  const [range, setRange] = useState<Range>("30 ngày");
  const dismissed = parseDismissed(useSyncExternalStore(subscribeDismissed, readDismissed, () => "[]"));
  const saveDismissed = (next: string[]) => {
    try {
      localStorage.setItem(DISMISS_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(DISMISS_EV));
    } catch {}
  };
  // Chế độ API: GET /stats?range=… (tự làm mới mỗi 30 giây)
  const live = useQuery({
    queryKey: ["stats", range],
    queryFn: () => api<ApiStats>(`/stats?range=${RANGE_CODE[range]}`),
    enabled: apiMode,
    refetchInterval: 30_000,
  });
  // Chế độ API khi chưa tải xong: không hiện số giả lập
  const st = !apiMode ? STATS[range] : live.data ? fromApi(live.data) : { ...LOADING, usage: [] };
  const apiUsage: { label: string; pct: number }[] = live.data ? fromApi(live.data).resourceUsage : [];
  const usageRows: { label: string; pct: number }[] = apiMode
    ? apiUsage
    : USAGE_LABELS.map((label, i) => ({ label, pct: STATS[range].usage[i] ?? 0 }));
  // Đề xuất tối ưu: sinh từ thống kê sự cố thật (thiết bị hỏng lặp lại, danh mục hay trễ SLA, khu vực nhiều sự cố)
  const insights = useQuery({
    queryKey: ["ai-insights"],
    queryFn: () => api<ApiInsights>("/ai/insights"),
    enabled: apiMode,
    refetchInterval: 60_000,
  });
  const allSuggestions = apiMode ? (insights.data?.suggestions.map((s) => s.text) ?? []) : MOCK_SUGGESTIONS;
  const suggestions = allSuggestions.filter((t) => !dismissed.includes(t));
  const maxArea = Math.max(1, ...st.areas);
  // Sự cố còn mở chưa xong, xếp theo hạn SLA gần nhất – quá hạn (SLA âm) lên đầu
  const queue = incidents
    .filter((i) => !["RESOLVED", "AWAITING_CONFIRMATION"].includes(i.status))
    .sort((a, b) => a.slaRemainingMin - b.slaRemainingMin)
    .slice(0, 4);

  return (
    <AdminShell
      active="dashboard"
      title="Tổng quan vận hành"
      subtitle={apiMode ? "Số liệu sự cố và sử dụng tài nguyên lấy trực tiếp từ hệ thống." : "Toàn bộ số liệu là dữ liệu giả lập."}
      actions={
        <>
          <div role="group" aria-label="Khoảng thời gian" className="flex flex-1 rounded-[10px] border border-line-strong bg-white p-[3px] sm:flex-none">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={r === range}
                onClick={() => setRange(r)}
                className={cn("hit-44 relative h-[36px] flex-1 rounded-lg px-3 text-[13px] font-medium sm:flex-none", r === range ? "bg-ink text-white" : "text-[#334155]")}
              >
                {r}
              </button>
            ))}
          </div>
          <Link href="/admin/operations" className="flex h-11 w-full items-center justify-center rounded-[10px] border border-line-strong bg-white px-4 text-[13px] font-semibold text-brand sm:w-auto">
            Hiệu quả vận hành
          </Link>
        </>
      }
    >
      {allSuggestions.length > 0 && !suggestions.length ? (
        <div className="flex items-center justify-between rounded-card border border-line bg-white px-4 py-2 text-xs text-muted">
          <span>Đã ẩn {dismissed.length} đề xuất tối ưu từ AI.</span>
          <button type="button" onClick={() => saveDismissed([])} className="hit-44 relative px-2 py-1 font-semibold text-violet hover:underline">
            Hiện lại
          </button>
        </div>
      ) : (
        <section className="flex flex-col gap-2.5 rounded-card border border-violet/20 bg-violet-soft/60 p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-violet">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden />
              Đề xuất tối ưu từ AI
              {suggestions.length > 0 && (
                <span className="rounded-full bg-violet/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-violet">
                  {suggestions.length}
                </span>
              )}
            </h2>
            <div className="flex items-center gap-2">
              <Link
                href="/admin/maintenance"
                className="hit-44 relative flex h-9 items-center justify-center rounded-lg bg-violet px-3 text-xs font-semibold text-white hover:opacity-95"
              >
                Tạo lịch bảo trì
              </Link>
              <button
                type="button"
                disabled={!suggestions.length}
                onClick={() => saveDismissed([...new Set([...dismissed, ...suggestions])])}
                className="hit-44 relative h-9 rounded-lg border border-violet/20 bg-white px-3 text-xs font-semibold text-muted hover:text-ink disabled:opacity-50"
              >
                Bỏ qua
              </button>
            </div>
          </div>
          {apiMode && !allSuggestions.length && (
            <p className="rounded-xl border border-violet/15 bg-white px-3 py-2.5 text-[12.5px] leading-snug text-muted">
              {insights.isPending ? "Đang phân tích số liệu…" : "Chưa đủ dữ liệu để đề xuất. Đề xuất xuất hiện khi có thiết bị hỏng lặp lại hoặc danh mục hay trễ hạn."}
            </p>
          )}
          {suggestions.length > 0 && (
            <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
              {suggestions.map((t) => (
                <div key={t} className="flex items-start gap-2 rounded-xl border border-violet/15 bg-white px-3 py-2.5 text-[12.5px] leading-snug text-ink">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet" aria-hidden />
                  <span>{t}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {[
          ["Tổng sự cố", String(st.total), st.trend, "text-accent-ink"],
          ["Tỷ lệ xử lý", `${st.total ? Math.round((st.closed / st.total) * 100) : 0}%`, `${st.closed} / ${st.total} đã đóng`, "text-success"],
          ["Thời gian xử lý TB", st.avg, st.avgTrend, "text-success"],
          ["Đánh giá hài lòng", st.rating, `${st.votes} lượt đánh giá`, "text-muted"],
        ].map(([l, v, h, c]) => (
          <div key={l} className={cn(cardCls, "flex min-w-0 flex-col justify-between p-3.5 sm:p-4 lg:p-5")}>
            <div className="text-xs leading-tight text-muted sm:text-[13px]">{l}</div>
            <div className="mt-1.5 text-2xl font-bold leading-tight tabular-nums sm:text-[28px] lg:text-[34px]">{v}</div>
            <div className={cn("mt-1.5 text-[11.5px] leading-tight sm:text-xs", c)}>{h}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-4">
        <section className={cn(cardCls, "min-w-0 flex-[3_1_420px]")}>
          <h2 className="mb-[18px] text-[15px] font-bold">Sự cố theo khu vực</h2>
          <div className="flex h-[200px] items-end gap-2.5 border-b border-line-strong px-1 sm:gap-5 sm:px-2" role="img" aria-label={`Sự cố theo khu vực: ${AREA_LABELS.map((l, i) => `${l} ${st.areas[i]}`).join(", ")}`}>
            {st.areas.map((n, i) => (
              <div key={AREA_LABELS[i]} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <span className="text-xs font-semibold">{n}</span>
                <div className={cn("w-full max-w-14 rounded-t-lg", i === 0 ? "bg-accent" : "bg-brand")} style={{ height: Math.round((n / maxArea) * 160) }} />
              </div>
            ))}
          </div>
          <div className="flex gap-2.5 px-1 pt-2 sm:gap-5 sm:px-2">
            {AREA_LABELS.map((l) => (
              <span key={l} className="flex-1 text-center text-xs text-muted">
                {l}
              </span>
            ))}
          </div>
        </section>
        <section className={cn(cardCls, "flex min-w-0 flex-[2_1_300px] flex-col gap-3.5")}>
          <h2 className="text-[15px] font-bold">Tỷ lệ sử dụng tài nguyên</h2>
          {usageRows.length === 0 && <p className="text-[13px] text-muted">{live.isPending ? "Đang tải…" : "Chưa có lượt đặt phòng được duyệt trong kỳ này."}</p>}
          {usageRows.map((u) => (
            <div key={u.label}>
              <div className="mb-1.5 flex justify-between text-[13px]">
                <span className="truncate">{u.label}</span>
                <b>{u.pct}%</b>
              </div>
              <div className="h-2 rounded-full bg-[#eef1f4]">
                <div className="h-2 rounded-full bg-brand" style={{ width: `${u.pct}%` }} />
              </div>
            </div>
          ))}
        </section>
      </div>

        <section className="min-w-0 rounded-card border border-line bg-white px-2 pb-2 pt-4 sm:pt-5">
          <div className="flex items-center justify-between px-3 pb-2.5">
            <h2 className="text-[15px] font-bold">Sự cố cần điều phối</h2>
            <Link href="/admin/incidents" className="flex min-h-11 items-center text-[13px] font-semibold text-brand">
              Xem tất cả
            </Link>
          </div>
          {/* Mobile card list (không scroll ngang) */}
          <div className="divide-y divide-[#eef1f4] md:hidden">
            {queue.map((i) => {
              const room = roomByCode(i.roomCode);
              const loc = room && i.roomCode.startsWith("P.") ? `${i.roomCode} · T${room.floor}` : i.roomCode;
              const team = categoryOf(i.category)?.team === "KTV AV" ? "KTV âm thanh – hình ảnh" : categoryOf(i.category)?.team;
              return (
                <Link
                  key={i.id}
                  href="/admin/dispatch"
                  className="flex min-h-11 flex-col gap-1.5 rounded-lg px-3 py-3 hover:bg-canvas"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-brand">#{i.id}</span>
                    <span className={cn("whitespace-nowrap rounded-md px-2 py-[2px] text-[11px] font-semibold", PRIORITY_CLS[i.priority])}>
                      {PRIORITY[i.priority].label}
                    </span>
                  </div>
                  <div className="text-[14px] font-semibold leading-snug text-ink">{i.title}</div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    <span>
                      {loc} · {team}
                    </span>
                    <span className={cn("tabular-nums", i.status === "OVERDUE" ? "font-semibold text-danger" : i.slaRemainingMin < 60 && "font-semibold text-accent-ink")}>
                      {i.status === "OVERDUE" ? "Quá hạn" : `Còn ${fmtSla(i.slaRemainingMin)}`}
                    </span>
                  </div>
                </Link>
              );
            })}
            {queue.length === 0 && <p className="px-3 py-6 text-center text-[13px] text-muted">Không có sự cố đang chờ điều phối.</p>}
          </div>

          <div className="hidden md:block">
            <Table head={["Mã", "Sự cố", "Vị trí", "Ưu tiên", "AI đề xuất", "Hạn xử lý"]}>
              {queue.map((i) => {
                const room = roomByCode(i.roomCode);
                return (
                  <tr key={i.id}>
                    <Td className="whitespace-nowrap font-semibold">
                      <Link href="/admin/incidents" className="hover:text-brand">
                        #{i.id}
                      </Link>
                    </Td>
                    <Td className="max-w-[180px] truncate">{i.title}</Td>
                    <Td className="max-w-[115px] truncate text-muted">{room && i.roomCode.startsWith("P.") ? `${i.roomCode} · T${room.floor}` : i.roomCode}</Td>
                    <Td>
                      <span className={cn("whitespace-nowrap rounded-md px-1.5 py-[2px] text-[11px] font-semibold", PRIORITY_CLS[i.priority])}>{PRIORITY[i.priority].label}</span>
                    </Td>
                    <Td className="max-w-[120px] truncate">{categoryOf(i.category)?.team === "KTV AV" ? "KTV âm thanh – hình ảnh" : categoryOf(i.category)?.team}</Td>
                    <Td className={cn("whitespace-nowrap tabular-nums", i.status === "OVERDUE" ? "font-semibold text-danger" : i.slaRemainingMin < 60 && "font-semibold text-accent-ink")}>
                      {i.status === "OVERDUE" ? "Quá hạn" : fmtSla(i.slaRemainingMin)}
                    </Td>
                  </tr>
                );
              })}
            </Table>
          </div>
        </section>
    </AdminShell>
  );
}
