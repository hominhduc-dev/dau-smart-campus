"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AdminShell, Panel } from "@/components/admin/shell";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { api, apiMode, type ApiCandidate } from "@/lib/api";
import { STAFF, scoreCandidates, vn, type ScoreRow } from "@/lib/dispatch";
import { PRIORITY } from "@/lib/labels";
import { roomByCode } from "@/lib/mock-data";
import type { CategoryCode, Priority } from "@/lib/types";
import { useApp } from "@/lib/store";
import { locate } from "@/lib/floorplan";

/** Nhóm kỹ năng cần, theo AdminDispatch.dc.html */
const SKILL: Record<CategoryCode, string> = {
  ELECTRIC: "Điện",
  WATER: "Điện nước",
  AV: "Âm thanh – hình ảnh",
  HVAC: "Điện lạnh",
  IT: "Mạng",
  SAFETY: "An toàn",
  FACILITY: "Vệ sinh & nội thất",
};
const P_TEXT: Record<Priority, string> = { EMERGENCY: "text-danger", HIGH: "text-accent-ink", MEDIUM: "text-[#92400e]", LOW: "text-[#334155]" };
const shortLoc = (code: string) => {
  const r = roomByCode(code);
  return r && code.startsWith("P.") ? `${code} · T${r.floor}` : code;
};

export function DispatchView() {
  const incidents = useApp((s) => s.incidents);
  const assign = useApp((s) => s.assign);
  // Sự cố có thể phân công / điều phối lại: ưu tiên Mới & Quá hạn lên đầu, sau đó tới Đã phân công / Đã nhận
  const [touched, setTouched] = useState<string[]>([]);
  const ASSIGNABLE_STATUSES = ["NEW", "OVERDUE", "ASSIGNED", "ACCEPTED"] as const;
  const queue = incidents
    .filter((i) => (ASSIGNABLE_STATUSES as readonly string[]).includes(i.status) || touched.includes(i.id))
    .sort((a, b) => {
      const rank = (x: typeof a) => (!x.assigneeId ? 0 : x.status === "OVERDUE" ? 1 : 2);
      return rank(a) - rank(b);
    });
  const [selId, setSelId] = useState<string | undefined>(queue[0]?.id);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [teamFilter, setTeamFilter] = useState("Tất cả");
  const sel = incidents.find((i) => i.id === selId) ?? queue[0];

  const floor = sel ? (roomByCode(sel.roomCode)?.floor ?? locate(sel.roomCode)?.floor ?? 1) : 1;
  // Chế độ API: bảng điểm tính ở server (GET /incidents/:id/candidates) với tải việc thật của từng người
  const remote = useQuery({
    queryKey: ["candidates", sel?.id, sel?.version],
    queryFn: () => api<{ candidates: ApiCandidate[] }>(`/incidents/${sel!.id}/candidates`),
    enabled: apiMode && !!sel,
  });
  const allRows: ScoreRow[] = apiMode
    ? (remote.data?.candidates ?? []).map((c) => ({
        staff: { id: c.userId, name: c.name, team: c.team, skills: {}, load: c.load, floor: 0, speed: c.speed, onShift: true },
        skill: c.skill,
        load: c.load,
        distance: c.distance,
        speed: c.speed,
        score: c.score,
      }))
    : sel
      ? scoreCandidates(sel.category, floor)
      : [];
  const teams = [...new Set(allRows.map((r) => r.staff.team))];
  const activeTeam = teams.includes(teamFilter) ? teamFilter : "Tất cả";
  const rows = activeTeam === "Tất cả" ? allRows.slice(0, 6) : allRows.filter((r) => r.staff.team === activeTeam);
  // Khối lượng việc: chế độ API lấy tải thật của KTV đang trong ca (cùng danh sách ứng viên server chấm điểm)
  const workload = apiMode
    ? (remote.data?.candidates ?? []).map((c) => ({ id: c.userId, name: c.name, team: c.team, load: c.load, onShift: true }))
    : STAFF;

  const renderAssignButton = (r: ScoreRow, k: number, fullWidth = false, closeOnAssign = false) => {
    const mine = sel?.assigneeId === r.staff.id && sel?.status !== "NEW";
    return (
      <button
        type="button"
        disabled={mine}
        aria-label={mine ? undefined : `Phân công ${r.staff.name}${k === 0 ? " (đề xuất)" : ""}`}
        onClick={() => {
          if (!sel) return;
          setTouched((t) => [...t, sel.id]);
          assign(sel.id, r.staff.id, r.staff.name, vn(r.score));
          if (closeOnAssign) setMobileOpen(false);
        }}
        className={cn(
          "hit-44 relative whitespace-nowrap rounded-lg px-3 text-[12.5px] font-semibold",
          fullWidth ? "min-h-[44px] w-full py-2" : "h-[34px]",
          mine ? "bg-success-soft text-success-ink" : k === 0 ? "bg-brand text-white" : "border border-line-strong bg-white",
        )}
      >
        {mine ? "Đã phân công" : "Phân công"}
      </button>
    );
  };

  const renderTeamFilter = () => {
    if (teams.length <= 1) return null;
    return (
      <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Lọc theo tổ phụ trách">
        {(["Tất cả", ...teams] as const).map((team) => {
          const on = activeTeam === team;
          return (
            <button
              key={team}
              type="button"
              aria-pressed={on}
              onClick={() => setTeamFilter(team)}
              className={cn(
                "hit-44 relative h-8 shrink-0 rounded-full border px-3 text-xs font-semibold",
                on ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:text-ink",
              )}
            >
              {team === "Tất cả" ? "Đề xuất hàng đầu" : team}
            </button>
          );
        })}
      </div>
    );
  };

  const renderCandidateCards = (closeOnAssign = false) => (
    <>
      {renderTeamFilter()}
      {apiMode && remote.isPending && <p className="px-1 py-4 text-[13px] text-muted">Đang tải danh sách kỹ thuật viên…</p>}
      {apiMode && !remote.isPending && rows.length === 0 && (
        <p className="px-1 py-4 text-[13px] text-muted">Không có kỹ thuật viên nào đang trong ca.</p>
      )}
      <div className="divide-y divide-[#eef1f4] px-1">
        {rows.map((r, k) => (
          <div key={r.staff.id} className="py-3 first:pt-1 last:pb-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <b className="text-[14px]">{r.staff.name}</b>
                  {k === 0 && <span className="rounded bg-success-soft px-1.5 py-0.5 text-[10.5px] font-semibold text-success-ink">Đề xuất</span>}
                </div>
                <div className="text-xs text-muted">{r.staff.team}</div>
              </div>
              <div className="flex shrink-0 items-center gap-2 pt-0.5 tabular-nums">
                <div className="h-2 w-14 rounded-full bg-[#eef1f4]">
                  <div className={cn("h-2 rounded-full", k === 0 ? "bg-success" : "bg-brand")} style={{ width: `${r.score * 100}%` }} />
                </div>
                <b className="text-[14px]">{vn(r.score)}</b>
              </div>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-lg bg-canvas px-2.5 py-2 text-xs tabular-nums">
              <div className="flex justify-between gap-2">
                <span className="text-muted">Chuyên môn</span>
                <span className="font-semibold">{vn(r.skill)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted">Tải việc</span>
                <span className="font-semibold">{Math.round(r.load * 100)}%</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted">Khoảng cách</span>
                <span className="font-semibold">{vn(r.distance)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted">Tốc độ</span>
                <span className="font-semibold">{vn(r.speed)}</span>
              </div>
            </div>
            <div className="mt-2.5">{renderAssignButton(r, k, true, closeOnAssign)}</div>
          </div>
        ))}
      </div>
    </>
  );

  return (
    <AdminShell
      active="dispatch"
      title="Điều phối nhân viên"
      subtitle="Gợi ý phân công bằng thuật toán chấm điểm có trọng số · Người điều phối là người quyết định cuối cùng"
    >
      {queue.length === 0 ? (
        <Panel>
          <EmptyState title="Không còn sự cố chờ phân công" hint="Sự cố mới hoặc quá hạn sẽ xuất hiện ở đây." />
        </Panel>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
          {queue.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                setSelId(q.id);
                if (typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches) {
                  setMobileOpen(true);
                }
              }}
              aria-pressed={sel?.id === q.id}
              className={cn("rounded-[14px] bg-white p-3.5 text-left", sel?.id === q.id ? "border-2 border-brand" : "border border-line")}
            >
              <span className="flex justify-between text-xs text-muted">
                <span>#{q.id}</span>
                <span className={cn("font-semibold", P_TEXT[q.priority])}>{PRIORITY[q.priority].label}</span>
              </span>
              <span className="mt-1 block text-sm font-semibold">{q.title}</span>
              <span className="mt-0.5 block text-xs text-muted">
                {shortLoc(q.roomCode)} · cần: {SKILL[q.category]}
                {q.assigneeName ? ` · đang giao: ${q.assigneeName}` : ""}
              </span>
            </button>
          ))}
        </div>
      )}

      {sel && (
        <div className="flex flex-wrap items-start gap-4">
          <Panel className="hidden min-w-0 flex-[3_1_720px] px-2 lg:block" title={`Gợi ý phân công cho #${sel.id}`}>
            {apiMode && remote.isPending && <p className="px-3 py-4 text-[13px] text-muted">Đang tải danh sách kỹ thuật viên…</p>}
            {apiMode && !remote.isPending && rows.length === 0 && (
              <p className="px-3 py-4 text-[13px] text-muted">Không có kỹ thuật viên nào đang trong ca.</p>
            )}
            {/* Tablet compact cards (khi màn hình 768–1023px không mở pop-up hoặc dự phòng) */}
            <div className="md:hidden">{renderCandidateCards(false)}</div>

            {/* Desktop table (không scroll ngang) */}
            <div className="hidden md:block">
              <div className="px-2">{renderTeamFilter()}</div>
              <table className="w-full border-separate border-spacing-0">
                <thead>
                  <tr className="text-left text-[11.5px] text-muted">
                    <th className="border-b border-line px-2 py-2 font-semibold">Nhân viên</th>
                    <th className="whitespace-nowrap border-b border-line px-1.5 py-2 text-center font-semibold">Chuyên môn</th>
                    <th className="whitespace-nowrap border-b border-line px-1.5 py-2 text-center font-semibold">Tải</th>
                    <th className="whitespace-nowrap border-b border-line px-1.5 py-2 text-center font-semibold">K.cách</th>
                    <th className="whitespace-nowrap border-b border-line px-1.5 py-2 text-center font-semibold">Tốc độ</th>
                    <th className="whitespace-nowrap border-b border-line px-2 py-2 font-semibold">Tổng điểm</th>
                    <th className="border-b border-line px-2 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, k) => (
                    <tr key={r.staff.id} className="text-[12.5px] tabular-nums">
                      <td className="max-w-[140px] border-b border-[#eef1f4] px-2 py-2">
                        <div className="truncate font-bold">{r.staff.name}</div>
                        <div className="truncate text-[11px] text-muted">{r.staff.team}</div>
                      </td>
                      <td className="border-b border-[#eef1f4] px-1.5 py-2 text-center">{vn(r.skill)}</td>
                      <td className="border-b border-[#eef1f4] px-1.5 py-2 text-center">{Math.round(r.load * 100)}%</td>
                      <td className="border-b border-[#eef1f4] px-1.5 py-2 text-center">{vn(r.distance)}</td>
                      <td className="border-b border-[#eef1f4] px-1.5 py-2 text-center">{vn(r.speed)}</td>
                      <td className="whitespace-nowrap border-b border-[#eef1f4] px-2 py-2">
                        <div className="flex items-center gap-1.5">
                          <div className="hidden h-2 w-10 shrink-0 rounded-full bg-[#eef1f4] xl:block">
                            <div className={cn("h-2 rounded-full", k === 0 ? "bg-success" : "bg-brand")} style={{ width: `${r.score * 100}%` }} />
                          </div>
                          <b>{vn(r.score)}</b>
                        </div>
                      </td>
                      <td className="border-b border-[#eef1f4] px-2 py-2 text-right">{renderAssignButton(r, k)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <div className="flex min-w-0 flex-[2_1_320px] flex-col gap-4">
            <Panel title={apiMode ? "Khối lượng việc của KTV đang trong ca" : "Khối lượng công việc hôm nay"}>
              <div className="flex flex-col gap-3">
                {apiMode && remote.isPending && <p className="text-[13px] text-muted">Đang tải…</p>}
                {workload.map((s) => {
                  const tone = !s.onShift ? "#94a3b8" : s.load >= 0.7 ? "#b91c1c" : s.load >= 0.4 ? "#b45309" : "#047857";
                  const label = !s.onShift ? "Ngoài ca" : s.load >= 0.7 ? "Gần quá tải" : s.load >= 0.4 ? "Đang xử lý" : "Sẵn sàng";
                  return (
                    <div key={s.id}>
                      <div className="mb-1 flex justify-between text-[13px]">
                        <span>
                          {s.name} · {s.team}
                        </span>
                        <span className="text-[11.5px] font-semibold" style={{ color: tone }}>
                          {label}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#eef1f4]">
                        <div className="h-1.5 rounded-full" style={{ width: `${s.load * 100}%`, background: tone }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
            <section className="rounded-card bg-ink p-5 text-white">
              <h2 className="text-[15px] font-bold">So với phân công tuần tự (30 ngày)</h2>
              <div className="mt-3 flex gap-4">
                <div className="flex-1">
                  <div className="text-[26px] font-bold">−27%</div>
                  <div className="text-xs text-[#b8c2d3]">Thời gian xử lý TB</div>
                </div>
                <div className="flex-1">
                  <div className="text-[26px] font-bold">−41%</div>
                  <div className="text-xs text-[#b8c2d3]">Sự cố quá hạn xử lý</div>
                </div>
              </div>
              <p className="mt-2.5 text-[11.5px] text-[#9aa6b8]">Số liệu mô phỏng để minh hoạ cách đo hiệu quả thuật toán.</p>
            </section>
          </div>
        </div>
      )}
      <Modal
        open={mobileOpen && !!sel}
        onClose={() => setMobileOpen(false)}
        label={sel ? `Phân công kỹ thuật viên cho sự cố #${sel.id}` : "Phân công kỹ thuật viên"}
        title={sel ? `Phân công #${sel.id}` : "Phân công"}
        overlayClassName="lg:hidden"
        panelClassName="max-h-[88dvh]"
      >
        {sel && (
          <>
            <div className="rounded-control border border-line bg-canvas px-3 py-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-muted">
                  {shortLoc(sel.roomCode)} · cần: {SKILL[sel.category]}
                </span>
                <span className={cn("font-semibold", P_TEXT[sel.priority])}>{PRIORITY[sel.priority].label}</span>
              </div>
              <div className="mt-0.5 text-sm font-bold text-ink">{sel.title}</div>
              {sel.assigneeName && <div className="mt-0.5 text-xs text-muted">Đang giao: {sel.assigneeName}</div>}
            </div>
            {renderCandidateCards(true)}
          </>
        )}
      </Modal>
    </AdminShell>
  );
}
