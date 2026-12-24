"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Minus, Pencil, Plus } from "lucide-react";
import { AdminShell, Panel } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { PriorityBadge } from "@/components/incident-bits";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Switch } from "@/components/ui/primitives";
import { api, apiMode, type ApiCategory, type ApiSlaPolicy } from "@/lib/api";
import { cn } from "@/lib/cn";
import { PRIORITY } from "@/lib/labels";
import { CATEGORIES, SLA_HOURS } from "@/lib/mock-data";
import type { CategoryCode, Priority } from "@/lib/types";
import { CategoryForm, type CategoryPatch } from "./category-form";

const STEPS = [0.5, 1, 2, 4, 8, 12, 24, 48, 72, 120];
const ORDER: { p: Priority; ex: string }[] = [
  { p: "EMERGENCY", ex: "Khói, cháy, nguy cơ mất an toàn" },
  { p: "HIGH", ex: "Ảnh hưởng lớp đang học" },
  { p: "MEDIUM", ex: "Hỏng nhưng còn dùng tạm được" },
  { p: "LOW", ex: "Không ảnh hưởng hoạt động" },
];
const ESCALATION = [
  { n: 1, title: "Đạt 75% thời hạn", text: "Nhắc kỹ thuật viên qua thông báo realtime", cls: "bg-warn-soft text-accent-ink" },
  { n: 2, title: "Quá hạn", text: "Chuyển cho tổ trưởng, đánh dấu Quá hạn trên dashboard", cls: "bg-accent-soft text-accent-ink" },
  { n: 3, title: "Quá hạn thêm 2 giờ", text: "Báo Phòng Quản trị, gợi ý phân công lại", cls: "bg-danger text-white" },
];
/** Số sự cố 30 ngày theo danh mục (giả lập) */
const COUNT_30D: Record<string, number> = { ELECTRIC: 31, WATER: 18, AV: 27, HVAC: 14, IT: 22, SAFETY: 2, FACILITY: 14 };

const fmt = (h: number) => (h < 1 ? `${Math.round(h * 60)} phút` : `${h} giờ`);

export function SlaView() {
  /** Bản đang sửa; null = hiển thị đúng giá trị đã lưu */
  const [draft, setHours] = useState<Record<Priority, number> | null>(null);
  /** Bản đang sửa của công tắc giờ làm việc; null = theo giá trị đã lưu */
  const [workDraft, setWorkHours] = useState<boolean | null>(null);
  const [saved, setSaved] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Chế độ API: thời hạn đọc từ bảng sla_policies, danh mục kèm số sự cố 30 ngày thật
  const policies = useQuery({ queryKey: ["sla-policies"], queryFn: () => api<ApiSlaPolicy[]>("/sla-policies"), enabled: apiMode });
  const qc = useQueryClient();
  const cats = useQuery({ queryKey: ["categories"], queryFn: () => api<ApiCategory[]>("/categories"), enabled: apiMode });
  const settings = useQuery({ queryKey: ["sla-settings"], queryFn: () => api<{ businessHours: boolean }>("/sla-settings"), enabled: apiMode });
  const storedWork = apiMode ? (settings.data?.businessHours ?? false) : true;
  const workHours = workDraft ?? storedWork;
  const stored = policies.data ? (Object.fromEntries(policies.data.map((p) => [p.priority, p.minutes / 60])) as Record<Priority, number>) : SLA_HOURS;
  const hours = draft ?? stored;
  /** Chế độ giả lập: bản sửa danh mục giữ trong trang */
  const [demoCats, setDemoCats] = useState<Partial<Record<CategoryCode, CategoryPatch>>>({});
  const [editing, setEditing] = useState<CategoryCode | null>(null);
  const [catNote, setCatNote] = useState<string | null>(null);
  const categoryRows = apiMode && cats.data ? cats.data : CATEGORIES.map((c) => ({ ...c, ...demoCats[c.code], count30d: COUNT_30D[c.code] ?? 0 }));
  const editingRow = categoryRows.find((c) => c.code === editing);

  /** PATCH /categories/:code → category.updated (luật dự phòng dùng ngay cho sự cố mới, ghi nhật ký) */
  const saveCategory = async (code: CategoryCode, patch: CategoryPatch) => {
    if (apiMode) {
      await api(`/categories/${code}`, { method: "PATCH", body: patch });
      // Kho danh mục dùng chung (lib/categories.ts) nạp lại để mọi màn hiện tên/tổ mới
      await Promise.all([cats.refetch(), qc.invalidateQueries({ queryKey: ["categories-public"] })]);
    } else setDemoCats((d) => ({ ...d, [code]: patch }));
    setEditing(null);
    setCatNote(`Đã lưu danh mục “${categoryRows.find((c) => c.code === code)?.name ?? code}”`);
  };

  /** PUT /sla-policies → sla.policy_updated (áp dụng cho sự cố mới, ghi nhật ký) */
  const save = async () => {
    if (!apiMode) return setSaved(true);
    setError(null);
    try {
      const minutes = Object.fromEntries(Object.entries(hours).map(([p, h]) => [p, Math.round(h * 60)]));
      await api("/sla-policies", { method: "PUT", body: minutes });
      // PUT /sla-settings → sla.policy_updated (FR-SLA-07: chỉ tính giờ làm việc, khẩn cấp vẫn 24/7)
      if (workHours !== storedWork) await api("/sla-settings", { method: "PUT", body: { businessHours: workHours } });
      await Promise.all([policies.refetch(), settings.refetch()]);
      setHours(null);
      setWorkHours(null);
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không lưu được cấu hình");
    }
  };

  const step = (p: Priority, dir: 1 | -1) => {
    // Mốc kế tiếp theo chiều bấm; giá trị lưu ngoài danh sách mốc (ví dụ 1,5 giờ) vẫn tăng/giảm đúng chiều
    const cur = hours[p];
    const next = dir > 0 ? (STEPS.find((h) => h > cur) ?? STEPS[STEPS.length - 1]) : (STEPS.findLast((h) => h < cur) ?? STEPS[0]);
    setHours({ ...hours, [p]: next });
    setSaved(false);
  };

  return (
    <AdminShell
      active="sla"
      title="Hạn xử lý & danh mục sự cố"
      subtitle="Thay đổi có hiệu lực cho sự cố mới · mọi lần sửa được ghi vào nhật ký hệ thống"
      actions={
        <Button onClick={() => void save()} disabled={saved}>
          {saved ? <Check size={16} aria-hidden /> : null}
          {saved ? "Đã lưu" : "Lưu cấu hình"}
        </Button>
      }
    >
      {error && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-start gap-4">
        <Panel title="Thời hạn xử lý theo mức ưu tiên" className="flex-[1_1_380px]">
          <div className="flex flex-col">
            {ORDER.map(({ p, ex }) => (
              <div key={p} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-[#eef1f4] py-3 first:pt-0">
                <PriorityBadge p={p} className="w-[92px] justify-center" />
                {/* Điện thoại: mô tả xuống dòng dưới, nút +/- ở cùng dòng với mức ưu tiên */}
                <span className="order-last basis-full text-[12.5px] text-muted sm:order-none sm:basis-0 sm:flex-1">{ex}</span>
                <span className="flex-1 sm:hidden" />
                <button
                  type="button"
                  aria-label={`Giảm thời hạn ${PRIORITY[p].label}`}
                  onClick={() => step(p, -1)}
                  className="hit-44 relative flex h-9 w-9 items-center justify-center rounded-lg border border-line-strong bg-white hover:bg-canvas"
                >
                  <Minus size={15} aria-hidden />
                </button>
                <b className="w-16 text-center text-[15px] tabular-nums" aria-live="polite">
                  {apiMode && !policies.data ? "…" : fmt(hours[p])}
                </b>
                <button
                  type="button"
                  aria-label={`Tăng thời hạn ${PRIORITY[p].label}`}
                  onClick={() => step(p, 1)}
                  className="hit-44 relative flex h-9 w-9 items-center justify-center rounded-lg border border-line-strong bg-white hover:bg-canvas"
                >
                  <Plus size={15} aria-hidden />
                </button>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-3 text-[13px]">
            <Switch
              checked={workHours}
              onChange={(v) => {
                setWorkHours(v);
                setSaved(false);
              }}
              label="Chỉ tính giờ làm việc"
            />
            Chỉ tính giờ làm việc (07:00–21:00, trừ Chủ nhật và ngày lễ)
          </div>
          <p className="mt-1.5 text-[12px] text-muted">Áp dụng cho hạn tính sau khi lưu. Khẩn cấp luôn tính liên tục 24/7.</p>
        </Panel>

        <Panel title="Chuyển cấp khi chậm xử lý" className="flex-[1_1_380px]">
          <ol className="flex flex-col gap-3.5">
            {ESCALATION.map((e) => (
              <li key={e.n} className="flex items-start gap-3">
                <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold", e.cls)}>{e.n}</span>
                <div>
                  <b className="text-[13.5px]">{e.title}</b>
                  <div className="text-[12.5px] text-muted">{e.text}</div>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-4 rounded-[10px] bg-canvas px-3 py-2.5 text-xs leading-relaxed text-muted">
            Mỗi mốc là một delayed job trong BullMQ, đặt khi có sự kiện của sự cố; vòng quét đối soát định kỳ bắt các mốc bị sót. Tạm hoãn chờ linh kiện thì đồng hồ dừng.
          </p>
        </Panel>
      </div>

      <Panel title="Danh mục sự cố" className="px-2 pb-2">
        {catNote && (
          <p role="status" className="mx-2 mb-2 rounded-lg bg-success-soft px-3 py-2 text-[12.5px] font-semibold text-success-ink">
            {catNote}
          </p>
        )}
        {/* Mobile cards danh mục */}
        <div className="divide-y divide-[#eef1f4] px-2 md:hidden">
          {categoryRows.map((c) => (
            <div key={c.code} className="flex flex-col gap-2 py-3 first:pt-1 last:pb-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-ink">{c.name}</div>
                  <div className="text-xs text-muted">
                    {c.team} · Mặc định: {PRIORITY[c.defaultPriority].label} · 30 ngày: {c.count30d}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-11 shrink-0"
                  onClick={() => {
                    setEditing(c.code);
                    setCatNote(null);
                  }}
                >
                  <Pencil size={15} aria-hidden />
                  Sửa
                </Button>
              </div>
              <p className="line-clamp-2 text-xs text-muted">Từ khoá: {c.keywords.join(", ")}</p>
            </div>
          ))}
        </div>

        <div className="hidden md:block">
          <Table head={["Danh mục", "Tổ phụ trách", "Ưu tiên mặc định", "Từ khoá luật dự phòng (khi AI lỗi)", "Sự cố 30 ngày", ""]}>
            {categoryRows.map((c) => (
              <tr key={c.code}>
                <Td className="whitespace-nowrap font-semibold">{c.name}</Td>
                <Td className="whitespace-nowrap">{c.team}</Td>
                <Td className="whitespace-nowrap">{PRIORITY[c.defaultPriority].label}</Td>
                <Td className="text-muted">{c.keywords.join(", ")}</Td>
                <Td className="tabular-nums">{c.count30d}</Td>
                <Td>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(c.code);
                      setCatNote(null);
                    }}
                    aria-label={`Sửa danh mục ${c.name}`}
                    className="flex size-11 items-center justify-center rounded-control text-muted hover:bg-canvas hover:text-ink"
                  >
                    <Pencil size={16} aria-hidden />
                  </button>
                </Td>
              </tr>
            ))}
          </Table>
        </div>
        <p className="mx-2 mt-3 text-[12px] text-muted">Mã danh mục cố định vì gắn với kỹ năng kỹ thuật viên và công thức điều phối; loại sự cố mới thêm bằng từ khoá vào danh mục phù hợp.</p>
      </Panel>

      {!saved && (
        <div className="fixed inset-x-0 bottom-[58px] z-20 flex items-center justify-between gap-3 border-t border-line bg-white/95 px-4 py-2.5 shadow-lg backdrop-blur lg:hidden">
          <span className="text-xs font-semibold text-ink">Có thay đổi thời hạn chưa lưu</span>
          <Button type="button" onClick={() => void save()} className="min-h-11 shrink-0">
            Lưu cấu hình
          </Button>
        </div>
      )}

      <Modal
        open={!!editingRow}
        onClose={() => setEditing(null)}
        label={editingRow ? `Sửa danh mục ${editingRow.name}` : "Sửa danh mục"}
        title={editingRow ? `Sửa danh mục “${editingRow.name}”` : "Sửa danh mục"}
      >
        {editingRow && (
          <CategoryForm key={editingRow.code} category={editingRow} onSave={(patch) => saveCategory(editingRow.code, patch)} onCancel={() => setEditing(null)} />
        )}
      </Modal>
    </AdminShell>
  );
}
