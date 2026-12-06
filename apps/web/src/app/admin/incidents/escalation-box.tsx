"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ESCALATION_TARGET, escalationLevelOf } from "@/lib/labels";
import { useApp } from "@/lib/store";
import type { Incident } from "@/lib/types";

const schema = z.object({ reason: z.string().trim().min(5, "Lý do cần ít nhất 5 ký tự").max(300, "Tối đa 300 ký tự") });
type Form = z.infer<typeof schema>;

const btn = "h-[42px] rounded-[10px] text-[13px] font-semibold disabled:opacity-60";

/**
 * Hàng nút cuối khung chi tiết: điều phối + chuyển cấp thủ công (FR-SLA-08).
 * Chuyển cấp đẩy sự cố lên bậc tiếp theo (trưởng tổ → Phòng Quản trị) trước khi SLA tự chuyển, bắt buộc lý do.
 * Gắn `key={incident.id}` để form không lẫn giữa các sự cố.
 */
export function EscalationBox({ incident: d }: { incident: Incident }) {
  const escalate = useApp((s) => s.escalate);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, reset, formState } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { reason: "" } });
  const level = escalationLevelOf(d);
  const done = d.status === "RESOLVED";
  const next = level >= 2 ? null : ((level + 1) as 1 | 2);

  const submit = handleSubmit(async ({ reason }) => {
    setBusy(true);
    setError(null);
    try {
      await escalate(d.id, reason.trim());
      reset();
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không chuyển cấp được – thử lại");
    } finally {
      setBusy(false);
    }
  });

  return (
    <div className="flex flex-col gap-2.5">
      {level > 0 && (
        <p className="rounded-lg bg-danger-soft px-3 py-2 text-[12.5px] font-semibold text-danger-strong">
          Đã chuyển cấp bậc {level} – {ESCALATION_TARGET[level as 1 | 2]}
        </p>
      )}
      {open && next ? (
        <form onSubmit={submit} className="flex flex-col gap-2 rounded-[10px] border border-line p-3" noValidate>
          <label htmlFor="esc-reason" className="text-[12.5px] font-semibold">
            Chuyển cấp bậc {next} ({ESCALATION_TARGET[next]}) – lý do
          </label>
          <textarea
            id="esc-reason"
            rows={2}
            {...register("reason")}
            aria-invalid={!!formState.errors.reason}
            placeholder="Ví dụ: ảnh hưởng buổi bảo vệ đồ án, KTV chưa đến"
            className="rounded-lg border border-line-strong px-3 py-2 text-[13px]"
          />
          {formState.errors.reason && <p className="text-[12px] text-danger">{formState.errors.reason.message}</p>}
          {error && (
            <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={`${btn} flex-1 bg-danger text-white`}>
              {busy ? "Đang chuyển…" : "Xác nhận chuyển cấp"}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setError(null);
                reset();
              }}
              className={`${btn} border border-line-strong bg-white px-4`}
            >
              Huỷ
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/dispatch" className="flex h-[42px] flex-[1_1_140px] items-center justify-center rounded-[10px] bg-brand text-[13px] font-semibold text-white">
            Điều phối nhân viên
          </Link>
          <button
            type="button"
            disabled={done || !next}
            onClick={() => setOpen(true)}
            title={done ? "Sự cố đã hoàn thành" : !next ? "Đã ở bậc cao nhất" : undefined}
            className={`${btn} flex-[1_1_120px] border border-line-strong bg-white`}
          >
            Chuyển cấp
          </button>
        </div>
      )}
    </div>
  );
}
