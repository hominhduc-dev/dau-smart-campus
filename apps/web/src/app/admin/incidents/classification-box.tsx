"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { ApiError } from "@/lib/api";
import { PRIORITY } from "@/lib/labels";
import { categoryOf, useCategories } from "@/lib/categories";
import { useApp } from "@/lib/store";
import type { CategoryCode, Incident, Priority } from "@/lib/types";

const CATEGORY_CODES = ["ELECTRIC", "WATER", "AV", "HVAC", "IT", "SAFETY", "FACILITY"] as const satisfies readonly CategoryCode[];
const PRIORITIES = ["EMERGENCY", "HIGH", "MEDIUM", "LOW"] as const satisfies readonly Priority[];
const schema = z.object({ category: z.enum(CATEGORY_CODES), priority: z.enum(PRIORITIES) });
type Form = z.infer<typeof schema>;

const SOURCE_TITLE = {
  LLM: "Phân tích AI (LLM)",
  RULE_FALLBACK: "Phân loại theo luật từ khoá (dự phòng)",
  MANUAL: "Phân loại do quản lý sửa",
} as const;

const btn = "h-11 rounded-lg px-3.5 text-[13px] font-semibold disabled:opacity-60";
const selCls = "h-11 rounded-lg border border-line-strong bg-white px-2.5 text-[13px] font-medium text-ink";
const errorMsg = (e: unknown) => (e instanceof Error ? e.message : "Không lưu được – thử lại");

/**
 * Ô phân loại ở màn Quản lý sự cố (FR-AI-04): quản lý chấp nhận hoặc sửa phân loại do AI / luật đề xuất.
 * Đã duyệt thì AI không ghi đè nữa; sửa mức ưu tiên thì hạn SLA dời theo (server tính).
 * Gắn `key={incident.id}` để trạng thái form không lẫn giữa các sự cố.
 */
export function ClassificationBox({ incident: d, categoryLabel }: { incident: Incident; categoryLabel: string }) {
  const categories = useCategories();
  const confirm = useApp((s) => s.confirmClassification);
  const reclassify = useApp((s) => s.reclassify);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Cảnh báo hạn mới đã qua – chỉ áp dụng cho đúng mức ưu tiên đã thử lưu */
  const [pastDue, setPastDue] = useState<{ priority: Priority; message: string } | null>(null);
  /** Đổi danh mục khi đã có KTV → đội phụ trách mới để gợi ý phân công lại */
  const [reassignTeam, setReassignTeam] = useState<string | null>(null);
  const { register, handleSubmit, control, reset } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { category: d.category, priority: d.priority },
  });
  const priority = useWatch({ control, name: "priority" });
  const warn = pastDue?.priority === priority ? pastDue.message : null;
  const ai = d.ai;
  if (!ai) return null;
  const done = d.status === "RESOLVED";
  const reviewed = d.classificationReviewed;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      if (e instanceof ApiError && e.code === "SLA_DEADLINE_PAST") setPastDue({ priority, message: e.message });
      else {
        setError(errorMsg(e));
        // Phân loại vừa đổi: dữ liệu đã tải lại, đóng form để quản lý xem bản mới
        if (e instanceof ApiError && e.code === "CLASSIFICATION_CHANGED") setEditing(false);
      }
    } finally {
      setBusy(false);
    }
  };

  const startEdit = () => {
    reset({ category: d.category, priority: d.priority });
    setPastDue(null);
    setError(null);
    setReassignTeam(null);
    setEditing(true);
  };

  const onSave = handleSubmit((v) =>
    run(async () => {
      const r = await reclassify(d.id, v.category, v.priority, warn !== null);
      setEditing(false);
      setPastDue(null);
      setReassignTeam(r.reassignSuggested ? (categoryOf(v.category)?.team ?? null) : null);
    }),
  );

  return (
    <div className="flex flex-col gap-1.5 rounded-control border border-[#ddd6fe] bg-[#f5f3ff] p-3">
      <div className="text-[12.5px] font-bold text-violet">
        {SOURCE_TITLE[ai.source]}
        {ai.source !== "MANUAL" && ` · độ tin cậy ${ai.confidence.toFixed(2).replace(".", ",")}`}
      </div>
      <div className="text-[13px] leading-normal">
        Loại: <b>{categoryLabel}</b> · Mức độ: <b>{PRIORITY[d.priority].label}</b>
        <br />
        {ai.note}
        {ai.hint && (
          <>
            <br />
            Gợi ý cho KTV: {ai.hint}
          </>
        )}
      </div>
      {reviewed && (
        <div className="text-[12px] text-muted">
          {ai.source === "MANUAL" ? "Đã sửa" : "Đã xác nhận"} bởi {reviewed.by} · {reviewed.at}
        </div>
      )}
      {reassignTeam && (
        <p className="text-[12.5px] leading-normal">
          Danh mục mới thuộc {reassignTeam} — cân nhắc{" "}
          <Link href="/admin/dispatch" className="font-semibold text-brand underline">
            phân công lại
          </Link>
          .
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
          {error}
        </p>
      )}

      {!done && !editing && (
        <div className="mt-1 flex flex-wrap gap-2">
          {!reviewed && (
            <button type="button" disabled={busy} onClick={() => void run(() => confirm(d.id))} className={`${btn} bg-violet text-white`}>
              Chấp nhận
            </button>
          )}
          <button type="button" disabled={busy} onClick={startEdit} className={`${btn} border border-[#c4b5fd] bg-white text-violet`}>
            Sửa phân loại
          </button>
        </div>
      )}

      {!done && editing && (
        <form onSubmit={(e) => void onSave(e)} className="mt-1 flex flex-col gap-2" aria-label={`Sửa phân loại sự cố ${d.id}`}>
          <div className="flex flex-wrap gap-2">
            <label className="flex min-w-[150px] flex-1 flex-col gap-1 text-[12px] font-semibold text-muted">
              Danh mục
              <select {...register("category")} className={selCls}>
                {categories.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex min-w-[130px] flex-1 flex-col gap-1 text-[12px] font-semibold text-muted">
              Mức ưu tiên
              <select {...register("priority")} className={selCls}>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY[p].label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {warn ? (
            <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
              {warn}
            </p>
          ) : (
            priority !== d.priority && <p className="text-[12px] text-muted">Đổi mức ưu tiên sẽ tính lại hạn xử lý theo cấu hình.</p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className={`${btn} ${warn ? "bg-danger" : "bg-violet"} text-white`}>
              {warn ? "Vẫn lưu" : "Lưu phân loại"}
            </button>
            <button type="button" disabled={busy} onClick={() => setEditing(false)} className={`${btn} border border-[#c4b5fd] bg-white text-violet`}>
              Huỷ
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
