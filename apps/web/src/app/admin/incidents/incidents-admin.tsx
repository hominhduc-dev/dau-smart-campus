"use client";

import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AdminShell } from "@/components/admin/shell";
import { PhotoPlaceholder } from "@/components/incident-bits";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { apiMode, resolveMediaUrl } from "@/lib/api";
import { cn } from "@/lib/cn";
import { escalationLevelOf, PRIORITY } from "@/lib/labels";
import { roomByCode, userById } from "@/lib/mock-data";
import { categoryOf, useCategories } from "@/lib/categories";
import { useApp } from "@/lib/store";
import type { Incident, IncidentStatus, Priority } from "@/lib/types";
import { WorkReports } from "@/components/work-reports";
import { BLOCKS } from "@/lib/floorplan";
import { ClassificationBox } from "./classification-box";
import { EscalationBox } from "./escalation-box";

/** Nhãn và màu trạng thái theo AdminIncidents.dc.html */
const S_LABEL: Record<IncidentStatus, string> = {
  NEW: "Mới",
  ASSIGNED: "Đã phân công",
  ACCEPTED: "Đã phân công",
  IN_PROGRESS: "Đang xử lý",
  ON_HOLD: "Đang xử lý",
  AWAITING_CONFIRMATION: "Chờ xác nhận",
  RESOLVED: "Hoàn thành",
  OVERDUE: "Quá hạn",
};
const S_CLS: Record<string, string> = {
  "Mới": "bg-brand-soft text-brand-ink",
  "Đã phân công": "bg-violet-soft text-violet",
  "Đang xử lý": "bg-warn-soft text-accent-ink",
  "Chờ xác nhận": "bg-[#e3f4ee] text-[#065f46]",
  "Quá hạn": "bg-danger text-white",
  "Hoàn thành": "bg-success-soft text-success-ink",
};
const P_CLS: Record<Priority, string> = {
  EMERGENCY: "bg-danger text-white",
  HIGH: "bg-accent-soft text-accent-ink",
  MEDIUM: "bg-warn-soft text-[#92400e]",
  LOW: "bg-[#f1f3f6] text-[#334155]",
};
const ORDER = ["Mới", "Đã phân công", "Đang xử lý", "Chờ xác nhận", "Hoàn thành"];
const STATUS_FILTERS = ["Mọi trạng thái", "Mới", "Đã phân công", "Đang xử lý", "Chờ xác nhận", "Quá hạn", "Hoàn thành"];
const PRIORITY_FILTERS = ["Mọi mức ưu tiên", "Khẩn cấp", "Cao", "Trung bình", "Thấp"];
/** Khối nhà theo sơ đồ thật (lib/floorplan.ts) + hai khu tách riêng */
const AREA_FILTERS = ["Mọi khu vực", ...BLOCKS.map((b) => b.full), "Khu xưởng", "Tầng 8"];
const selCls = "h-11 rounded-[10px] border border-line-strong bg-white px-3 text-[13px] font-medium";

const locOf = (code: string) => {
  const r = roomByCode(code);
  return r && code.startsWith("P.") ? `${code} · Tầng ${r.floor}` : code;
};
const areaOf = (code: string) => {
  if (code.startsWith("Xưởng")) return "Khu xưởng";
  if (code === "Phòng Lab" || code === "Thư viện") return "Tầng 8";
  return roomByCode(code)?.block ?? "Khối nhà số 1";
};
const fmtSla = (i: Incident) => {
  if (i.status === "RESOLVED" || i.status === "AWAITING_CONFIRMATION") return "—";
  const m = Math.abs(i.slaRemainingMin);
  return `${i.slaRemainingMin < 0 ? "−" : ""}${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
};
const fmtDeadline = (i: Incident) => {
  if (i.status === "RESOLVED" || i.status === "AWAITING_CONFIRMATION") return "—";
  const m = Math.abs(i.slaRemainingMin);
  const clock = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
  return i.slaRemainingMin < 0 || i.status === "OVERDUE" ? `Quá hạn ${clock}` : `Còn ${clock}`;
};
/** Ô CSV: bọc ngoặc kép, nhân đôi ngoặc kép bên trong; chặn công thức khi mở bằng Excel */
const csvCell = (v: string | number) => {
  const t = String(v);
  return `"${(/^[=+\-@]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`;
};

/** Xuất danh sách đang lọc ra CSV (UTF-8 có BOM để Excel đọc đúng tiếng Việt) */
function exportCsv(rows: Incident[]) {
  const head = ["Mã", "Tiêu đề", "Vị trí", "Danh mục", "Mức ưu tiên", "Trạng thái", "Người xử lý", "Báo lúc", "Hạn xử lý", "Thời gian còn lại", "Chuyển cấp", "Đánh giá"];
  const body = rows.map((i) => [
    i.id,
    i.title,
    i.roomCode,
    categoryOf(i.category)?.name ?? i.category,
    PRIORITY[i.priority].label,
    S_LABEL[i.status],
    i.assigneeName ?? userById(i.assigneeId)?.name ?? "",
    i.createdAt,
    i.slaDeadline,
    fmtSla(i),
    escalationLevelOf(i),
    i.rating ?? "",
  ]);
  const csv = "\uFEFF" + [head, ...body].map((r) => r.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  const now = new Date();
  a.href = url;
  a.download = `su-co-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const catLabel = (i: Incident) => (i.category === "AV" ? "Thiết bị trình chiếu" : (categoryOf(i.category)?.name ?? ""));

export function IncidentsAdmin() {
  useCategories(); // vẽ lại khi danh mục từ API về hoặc quản lý sửa danh mục
  const incidents = useApp((s) => s.incidents);
  const loaded = useApp((s) => s.loaded);
  const [sel, setSel] = useState("SC-0128");
  const [detailOpen, setDetailOpen] = useState(false);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [fs, setFs] = useState(STATUS_FILTERS[0]);
  const [fp, setFp] = useState(PRIORITY_FILTERS[0]);
  const [fa, setFa] = useState(AREA_FILTERS[0]);
  const [filterOpen, setFilterOpen] = useState(false);
  const activeFilterCount = (fs !== STATUS_FILTERS[0] ? 1 : 0) + (fp !== PRIORITY_FILTERS[0] ? 1 : 0) + (fa !== AREA_FILTERS[0] ? 1 : 0);

  const openCount = incidents.filter((i) => i.status !== "RESOLVED").length;
  const overdue = incidents.filter((i) => i.status === "OVERDUE").length;
  const list = incidents.filter((i) => {
    const label = S_LABEL[i.status];
    const okS = fs === STATUS_FILTERS[0] ? i.status !== "RESOLVED" : label === fs;
    const okP = fp === PRIORITY_FILTERS[0] || PRIORITY[i.priority].label === fp;
    const okA = fa === AREA_FILTERS[0] || areaOf(i.roomCode) === fa;
    const okQ = !q || `${i.id} ${i.title} ${i.roomCode}`.toLowerCase().includes(q.toLowerCase());
    return okS && okP && okA && okQ;
  });
  const d = incidents.find((i) => i.id === sel) ?? list[0];
  const dLabel = d ? S_LABEL[d.status] : "";
  const idx = d ? (d.status === "OVERDUE" ? 2 : ORDER.indexOf(dLabel)) : 0;
  const openDetail = (id: string) => {
    setSel(id);
    setDetailOpen(true);
  };
  const detailBody = d ? (
    <>
      <div className="flex justify-between gap-2">
        <span className="text-[12.5px] text-muted">
          #{d.id} · báo lúc {d.createdAt}
        </span>
        <span className={cn("rounded-md px-2 py-[3px] text-[11.5px] font-semibold", S_CLS[dLabel])}>{dLabel}</span>
      </div>
      <h2 className="text-[19px] font-bold leading-[1.3]">{d.title}</h2>
      {d.photoUrls && d.photoUrls.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label={`${d.photoUrls.length} ảnh hiện trường`}>
          {d.photoUrls.map((url, k) => (
            <button
              key={`${url}-${k}`}
              type="button"
              onClick={() => setPhotoPreviewUrl(resolveMediaUrl(url))}
              aria-label={`Phóng to ảnh hiện trường ${k + 1}`}
              className="overflow-hidden rounded-[10px] border border-line bg-canvas"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={resolveMediaUrl(url)} alt={`Ảnh hiện trường ${k + 1} của #${d.id}`} className="h-[92px] w-full object-cover" />
            </button>
          ))}
        </div>
      ) : d.photos > 0 ? (
        <div className="flex gap-2" aria-label={`${d.photos} ảnh hiện trường`}>
          {Array.from({ length: Math.min(d.photos, 2) }, (_, k) => (
            <PhotoPlaceholder key={k} className="h-[86px] flex-1 rounded-[10px]" />
          ))}
          {d.photos > 2 && <div className="flex h-[86px] flex-1 items-center justify-center rounded-[10px] bg-[#f1f3f6] text-xs text-muted">+{d.photos - 2} ảnh</div>}
        </div>
      ) : (
        <p className="rounded-[10px] bg-[#f1f3f6] px-3 py-2.5 text-xs text-muted">Người báo không kèm ảnh</p>
      )}
      <ClassificationBox key={d.id} incident={d} categoryLabel={catLabel(d)} />
      <div>
        <div className="mb-2 text-[12.5px] font-semibold text-muted">Vòng đời sự cố</div>
        <div className="flex gap-1">
          {ORDER.map((l, k) => (
            <div key={l} className="flex-1">
              <div className={cn("h-[5px] rounded-[3px]", k < idx ? "bg-success" : k === idx ? "bg-[#b45309]" : "bg-line")} />
              <div className="mt-1 text-[10.5px] text-muted">{l}</div>
            </div>
          ))}
        </div>
      </div>
      {d.reports && d.reports.length > 0 && (
        <div>
          <div className="mb-2 text-[12.5px] font-semibold text-muted">Kết quả xử lý</div>
          <WorkReports reports={d.reports} />
        </div>
      )}
      <EscalationBox key={`esc-${d.id}`} incident={d} />
    </>
  ) : null;

  return (
    <AdminShell
      active="incidents"
      title="Quản lý sự cố"
      subtitle={`${loaded ? `${openCount} sự cố đang mở · ${overdue} quá hạn xử lý` : "Đang tải sự cố…"} · ${apiMode ? "Dữ liệu trực tiếp từ hệ thống" : "Dữ liệu giả lập"}`}
      actions={
        <>
          <Button variant="outline" className="h-11 rounded-[10px] text-[13px]" disabled={!list.length} onClick={() => exportCsv(list)}>
            Xuất báo cáo
          </Button>
          <Link href="/scan" className="flex h-11 items-center rounded-[10px] bg-brand px-4 text-[13px] font-semibold text-white">
            Tạo sự cố
          </Link>
        </>
      }
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <label htmlFor="q" className="sr-only">
            Tìm sự cố
          </label>
          <input
            id="q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm theo mã, mô tả, phòng…"
            className="h-11 min-w-0 flex-1 rounded-[10px] border border-line-strong bg-white px-3 text-[13px]"
          />
          <button
            type="button"
            aria-label="Bộ lọc"
            aria-expanded={filterOpen}
            onClick={() => setFilterOpen((o) => !o)}
            className={cn(
              "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border bg-white md:hidden",
              filterOpen || activeFilterCount > 0 ? "border-brand text-brand" : "border-line-strong text-ink",
            )}
          >
            <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
            {activeFilterCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
          <div className="hidden items-center gap-2 md:flex">
            <select aria-label="Trạng thái" value={fs} onChange={(e) => setFs(e.target.value)} className={selCls}>
              {STATUS_FILTERS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
            <select aria-label="Ưu tiên" value={fp} onChange={(e) => setFp(e.target.value)} className={selCls}>
              {PRIORITY_FILTERS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
            <select aria-label="Khu vực" value={fa} onChange={(e) => setFa(e.target.value)} className={selCls}>
              {AREA_FILTERS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 md:hidden" role="group" aria-label="Lọc nhanh theo trạng thái">
          {(["Mọi trạng thái", "Mới", "Quá hạn", "Đang xử lý", "Chờ xác nhận", "Hoàn thành"] as const).map((status) => {
            const active = fs === status;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                onClick={() => setFs(status)}
                className={cn(
                  "hit-44 relative h-9 shrink-0 rounded-full border px-3 text-xs font-semibold",
                  active ? "border-ink bg-ink text-white" : "border-line bg-white text-muted",
                )}
              >
                {status === "Mọi trạng thái" ? "Tất cả đang mở" : status}
              </button>
            );
          })}
        </div>

        {filterOpen && (
          <div className="grid grid-cols-1 gap-2 rounded-[12px] border border-line bg-white p-3 md:hidden">
            <select aria-label="Trạng thái" value={fs} onChange={(e) => setFs(e.target.value)} className={cn(selCls, "w-full")}>
              {STATUS_FILTERS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
            <select aria-label="Ưu tiên" value={fp} onChange={(e) => setFp(e.target.value)} className={cn(selCls, "w-full")}>
              {PRIORITY_FILTERS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
            <select aria-label="Khu vực" value={fa} onChange={(e) => setFa(e.target.value)} className={cn(selCls, "w-full")}>
              {AREA_FILTERS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFs(STATUS_FILTERS[0]);
                  setFp(PRIORITY_FILTERS[0]);
                  setFa(AREA_FILTERS[0]);
                }}
                className="min-h-[44px] rounded-[10px] border border-line-strong text-[13px] font-semibold text-muted"
              >
                Xoá bộ lọc
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <section className="min-w-0 flex-[3_1_560px] rounded-card border border-line bg-white p-2">
          {/* Mobile card list (không scroll ngang) */}
          <div className="divide-y divide-[#eef1f4] md:hidden">
            {list.map((i) => {
              const label = S_LABEL[i.status];
              const assignee = i.assigneeName ?? userById(i.assigneeId)?.name;
              const slaCls =
                i.status === "OVERDUE"
                  ? "font-bold text-danger"
                  : i.slaRemainingMin < 60 && !["RESOLVED", "AWAITING_CONFIRMATION"].includes(i.status)
                    ? "font-semibold text-accent-ink"
                    : "text-muted";
              return (
                <button
                  key={i.id}
                  type="button"
                  onClick={() => openDetail(i.id)}
                  className={cn("min-h-[44px] w-full rounded-lg px-3 py-3 text-left transition-colors", d?.id === i.id && "bg-[#f5f7ff]")}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[13px] font-semibold text-brand">#{i.id}</span>
                      {i.duplicates > 0 && <span className="rounded-[5px] bg-violet-soft px-1.5 py-px text-[10.5px] text-violet">+{i.duplicates} trùng</span>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={cn("whitespace-nowrap rounded-md px-2 py-[2px] text-[11px] font-semibold", P_CLS[i.priority])}>{PRIORITY[i.priority].label}</span>
                      <span className={cn("whitespace-nowrap rounded-md px-2 py-[2px] text-[11px] font-semibold", S_CLS[label])}>{label}</span>
                    </div>
                  </div>
                  <div className="mt-1.5 text-[14px] font-semibold leading-snug text-ink">{i.title}</div>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted">
                    <span>
                      {locOf(i.roomCode)} · {assignee ?? "Chưa phân công"}
                    </span>
                    <span className={cn("tabular-nums", slaCls)}>{fmtDeadline(i)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Desktop compact table (không scroll ngang) */}
          <div className="hidden md:block">
            <table className="w-full border-separate border-spacing-0">
              <thead>
                <tr className="text-left text-[11.5px] text-muted">
                  <th className="whitespace-nowrap border-b border-line px-2 py-2 font-semibold">Mã</th>
                  <th className="border-b border-line px-2 py-2 font-semibold">Sự cố</th>
                  <th className="hidden whitespace-nowrap border-b border-line px-2 py-2 font-semibold xl:table-cell">Vị trí</th>
                  <th className="whitespace-nowrap border-b border-line px-2 py-2 font-semibold">Ưu tiên</th>
                  <th className="whitespace-nowrap border-b border-line px-2 py-2 font-semibold">Trạng thái</th>
                  <th className="whitespace-nowrap border-b border-line px-2 py-2 font-semibold">Phụ trách</th>
                  <th className="whitespace-nowrap border-b border-line px-2 py-2 text-right font-semibold">Hạn xử lý</th>
                </tr>
              </thead>
              <tbody>
                {list.map((i) => {
                  const label = S_LABEL[i.status];
                  const assignee = i.assigneeName ?? userById(i.assigneeId)?.name ?? "—";
                  return (
                    <tr key={i.id} onClick={() => openDetail(i.id)} className={cn("cursor-pointer text-[12.5px] hover:bg-canvas/60", d?.id === i.id && "bg-[#f5f7ff]")}>
                      <td className="whitespace-nowrap border-b border-[#eef1f4] px-2 py-2">
                        <button type="button" onClick={() => openDetail(i.id)} className="font-semibold text-brand">
                          #{i.id}
                        </button>
                      </td>
                      <td className="max-w-[200px] border-b border-[#eef1f4] px-2 py-2">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-medium text-ink">{i.title}</span>
                          {i.duplicates > 0 && <span className="shrink-0 rounded-[5px] bg-violet-soft px-1.5 py-px text-[10px] text-violet">+{i.duplicates}</span>}
                        </div>
                        <div className="truncate text-[11px] text-muted xl:hidden">{locOf(i.roomCode)}</div>
                      </td>
                      <td className="hidden max-w-[130px] truncate border-b border-[#eef1f4] px-2 py-2 text-muted xl:table-cell">{locOf(i.roomCode)}</td>
                      <td className="whitespace-nowrap border-b border-[#eef1f4] px-2 py-2">
                        <span className={cn("rounded-md px-1.5 py-[2px] text-[11px] font-semibold", P_CLS[i.priority])}>{PRIORITY[i.priority].label}</span>
                      </td>
                      <td className="whitespace-nowrap border-b border-[#eef1f4] px-2 py-2">
                        <span className={cn("rounded-md px-1.5 py-[2px] text-[11px] font-semibold", S_CLS[label])}>{label}</span>
                      </td>
                      <td className="max-w-[115px] truncate border-b border-[#eef1f4] px-2 py-2">{assignee}</td>
                      <td
                        className={cn(
                          "whitespace-nowrap border-b border-[#eef1f4] px-2 py-2 text-right tabular-nums",
                          i.status === "OVERDUE" ? "font-bold text-danger" : i.slaRemainingMin < 60 && !["RESOLVED", "AWAITING_CONFIRMATION"].includes(i.status) && "font-semibold text-accent-ink",
                        )}
                      >
                        {fmtDeadline(i)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {list.length === 0 && <p className="px-3 py-8 text-center text-[13px] text-muted">Không có sự cố khớp bộ lọc.</p>}
        </section>

        {d && (
          <aside className="hidden min-w-0 flex-[2_1_340px] flex-col gap-3.5 rounded-card border border-line bg-white p-5 xl:flex">
            {detailBody}
          </aside>
        )}
      </div>

      <Modal
        open={detailOpen && !!d}
        onClose={() => setDetailOpen(false)}
        label={d ? `Chi tiết sự cố #${d.id}` : "Chi tiết sự cố"}
        title="Chi tiết sự cố"
        overlayClassName="xl:hidden"
      >
        {detailBody}
      </Modal>

      <Modal
        open={!!photoPreviewUrl}
        onClose={() => setPhotoPreviewUrl(null)}
        label="Ảnh hiện trường"
        title={d ? `Ảnh hiện trường #${d.id}` : "Ảnh hiện trường"}
        panelClassName="max-w-[680px]"
      >
        {photoPreviewUrl && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={photoPreviewUrl} alt="Ảnh hiện trường phóng to" className="max-h-[70dvh] w-full rounded-control border border-line object-contain bg-canvas" />
        )}
      </Modal>
    </AdminShell>
  );
}
