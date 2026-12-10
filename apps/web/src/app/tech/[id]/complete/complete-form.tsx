"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Camera, Check, Plus, Trash2, X } from "lucide-react";
import { EnsureRole } from "@/components/ensure-role";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { PhotoPlaceholder, SlaCountdown } from "@/components/incident-bits";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, EmptyState, Input, Label, Textarea } from "@/components/ui/primitives";
import { apiMode, resolveMediaUrl, uploadImage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useApp } from "@/lib/store";
import type { WorkOutcome } from "@/lib/types";
import { allowedOutcomes, lastCheckIn, OUTCOME, workError } from "@/lib/work";

const MAX_PHOTOS = 10;

const schema = z
  .object({
    outcome: z.enum(["FIXED", "ON_HOLD", "RETURNED"]),
    note: z.string().max(1000, "Tối đa 1000 ký tự"),
    photos: z.number().int().min(0).max(MAX_PHOTOS),
    /** Ô nhập chữ: để trống = không khai */
    workMin: z.string().trim().regex(/^\d{0,4}$/, "Nhập số phút"),
    materials: z.array(
      z.object({
        name: z.string().trim().max(80, "Tối đa 80 ký tự"),
        qty: z.number({ error: "Số lượng" }).int("Số nguyên").min(1, "≥ 1").max(999, "≤ 999"),
      }),
    ),
  })
  .superRefine((v, ctx) => {
    const err = workError(v.outcome, v.note, v.photos);
    if (err) ctx.addIssue({ code: "custom", path: [err.includes("ảnh") ? "photos" : "note"], message: err });
    if (v.workMin && Number(v.workMin) > 1440) ctx.addIssue({ code: "custom", path: ["workMin"], message: "Tối đa 1440 phút" });
  });
type Form = z.infer<typeof schema>;

const NOTE_LABEL: Record<WorkOutcome, { label: string; placeholder: string }> = {
  FIXED: { label: "Ghi chú cho người báo", placeholder: "Đã làm gì, tình trạng hiện tại, đề xuất (nếu có)" },
  ON_HOLD: { label: "Lý do tạm hoãn", placeholder: "Ví dụ: chờ bóng đèn ELPLP97, dự kiến có ngày 10/12" },
  RETURNED: { label: "Lý do trả việc", placeholder: "Ví dụ: hỏng block máy lạnh, cần tổ điện lạnh / nhà thầu" },
};

const DONE_TEXT: Record<WorkOutcome, string> = {
  FIXED: "Sự cố chuyển sang Chờ xác nhận. Người báo xác nhận hoàn thành, hoặc trả lại nếu chưa khắc phục.",
  ON_HOLD: "Sự cố tạm hoãn, đồng hồ hạn xử lý tạm dừng. Khi quay lại, quét QR tại phòng để tiếp tục xử lý.",
  RETURNED: "Sự cố đã trả về điều phối viên để phân công lại. Việc này không còn trong danh sách của bạn.",
};

/** Báo kết quả xử lý (FR-LIFE-08): đã khắc phục / tạm hoãn / trả việc, kèm ảnh, vật tư, thời gian, ghi chú */
export function CompleteForm({ id }: { id: string }) {
  const incident = useApp((s) => s.incidents.find((i) => i.id === id));
  const loaded = useApp((s) => s.loaded);
  const submitWork = useApp((s) => s.submitWork);
  const [done, setDone] = useState<WorkOutcome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const options = incident ? allowedOutcomes(incident) : [];
  const checkInIso = incident ? lastCheckIn(incident)?.atIso : undefined;

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getFieldState,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { outcome: options[0] ?? "FIXED", note: "", photos: 0, workMin: "", materials: [{ name: "", qty: 1 }] },
  });
  // Dòng vật tư: khoá ổn định sinh trong event handler (useFieldArray sinh id ngẫu nhiên khi render – Next prerender không cho)
  const [rowKeys, setRowKeys] = useState<number[]>([0]);
  const nextKey = useRef(1);
  const addMaterial = () => {
    setValue("materials", [...getValues("materials"), { name: "", qty: 1 }]);
    setRowKeys((k) => [...k, nextKey.current++]);
  };
  const removeMaterial = (i: number) => {
    setValue(
      "materials",
      getValues("materials").filter((_, j) => j !== i),
    );
    setRowKeys((k) => k.filter((_, j) => j !== i));
  };
  const outcome = useWatch({ control, name: "outcome" });
  const photos = useWatch({ control, name: "photos" });

  // Danh sách kết quả hợp lệ phụ thuộc trạng thái (chế độ API: sự cố tải xong sau khi form mở)
  const optionsKey = options.join(",");
  useEffect(() => {
    const list = optionsKey ? (optionsKey.split(",") as WorkOutcome[]) : [];
    if (list.length && !list.includes(outcome)) setValue("outcome", list[0]);
  }, [optionsKey, outcome, setValue]);

  // Gợi ý thời gian làm = số phút kể từ lần quét QR có mặt gần nhất (chỉ khi KTV chưa tự nhập)
  useEffect(() => {
    if (!checkInIso || getFieldState("workMin").isDirty) return;
    const min = Math.round((Date.now() - Date.parse(checkInIso)) / 60_000);
    if (min >= 0 && min <= 1440) setValue("workMin", String(min));
  }, [checkInIso, getFieldState, setValue]);

  if (done) {
    return (
      <MobileShell web={{ variant: "tech", techActive: "tasks", title: done === "RETURNED" ? "Đã trả việc" : "Đã gửi kết quả", back: `/tech/${id}`, backLabel: `Công việc #${id}` }}>
        <div className="flex flex-1 flex-col items-center gap-3 px-5 py-10 text-center lg:mx-auto lg:mt-8 lg:w-full lg:max-w-[520px] lg:flex-none lg:rounded-card lg:border lg:border-line lg:bg-white lg:p-8">
          <div className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-success-soft text-success">
            <Check className="h-9 w-9" strokeWidth={2.4} />
          </div>
          <h1 className="text-xl font-bold">{done === "RETURNED" ? "Đã trả việc" : "Đã gửi kết quả"}</h1>
          <p className="max-w-[300px] text-[13.5px] leading-relaxed text-muted lg:max-w-[400px]">{DONE_TEXT[done]}</p>
          <Link href={done === "RETURNED" ? "/tech" : `/tech/${id}`} className={buttonVariants({ variant: "dark", size: "lg", className: "mt-auto w-full lg:mt-4" })}>
            {done === "RETURNED" ? "Về danh sách việc" : "Xem công việc"}
          </Link>
        </div>
      </MobileShell>
    );
  }

  if (!incident) {
    return (
      <MobileShell web={{ variant: "tech", techActive: "tasks", title: "Báo kết quả xử lý", back: "/tech", backLabel: "Việc của tôi" }}>
        <PageHeader back="/tech" title="Báo kết quả xử lý" />
        <EmptyState title={loaded ? `Không có công việc #${id}` : "Đang tải…"} />
      </MobileShell>
    );
  }

  if (options.length === 0) {
    return (
      <MobileShell web={{ variant: "tech", techActive: "tasks", title: "Báo kết quả xử lý", sub: `#${id} · ${incident.roomCode}`, back: `/tech/${id}`, backLabel: `Công việc #${id}` }}>
        <EnsureRole role="TECHNICIAN" />
        <PageHeader back={`/tech/${id}`} subtitle={`#${id} · ${incident.roomCode}`} title="Báo kết quả xử lý" />
        <EmptyState title="Chưa thể báo kết quả" hint="Nhận việc và quét QR tại phòng trước khi báo kết quả." />
      </MobileShell>
    );
  }

  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    try {
      await submitWork(id, {
        outcome: v.outcome,
        note: v.note.trim(),
        photos: Math.max(v.photos, photoUrls.length),
        photoUrls,
        workMin: v.workMin ? Number(v.workMin) : undefined,
        materials: v.materials.map((m) => ({ name: m.name.trim(), qty: m.qty })).filter((m) => m.name),
      });
      setDone(v.outcome);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không gửi được – thử lại");
    }
  });

  const fixed = outcome === "FIXED";
  const note = NOTE_LABEL[outcome];

  return (
    <MobileShell web={{ variant: "tech", techActive: "tasks", title: "Báo kết quả xử lý", sub: `#${id} · ${incident.roomCode} · ${incident.title}`, back: `/tech/${id}`, backLabel: `Công việc #${id}` }}>
      <EnsureRole role="TECHNICIAN" />
      <PageHeader back={`/tech/${id}`} subtitle={`#${id} · ${incident.roomCode}`} title="Báo kết quả xử lý" />
      <div className="flex flex-1 flex-col lg:grid lg:flex-none lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6">
        <form id="work-form" onSubmit={onSubmit} noValidate className="flex flex-1 flex-col gap-4 p-4 lg:flex-none lg:rounded-card lg:border lg:border-line lg:bg-white lg:p-6">
        <fieldset>
          <legend className="mb-2 text-[12.5px] font-semibold text-[#334155]">Kết quả</legend>
          <div role="radiogroup" className="flex flex-col gap-2">
            {options.map((o) => (
              <button
                key={o}
                type="button"
                role="radio"
                aria-checked={outcome === o}
                onClick={() => setValue("outcome", o, { shouldValidate: false })}
                className={cn("flex min-h-12 items-center gap-2.5 rounded-control bg-white px-3.5 py-2 text-left", outcome === o ? "border-2 border-success" : "border border-line")}
              >
                <span className={cn("h-[18px] w-[18px] shrink-0 rounded-full", outcome === o ? "border-[5px] border-success" : "border-2 border-[#a3adbd]")} />
                <span className="text-[13.5px] font-medium">
                  {OUTCOME[o].label}
                  <span className="block text-[11.5px] font-normal text-muted">{OUTCOME[o].sub}</span>
                </span>
              </button>
            ))}
          </div>
        </fieldset>

        {outcome !== "RETURNED" && (
          <div>
            <Label>Ảnh sau xử lý {fixed ? "(bắt buộc)" : "(không bắt buộc)"}</Label>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: photos }).map((_, i) => {
                const url = photoUrls[i];
                return (
                  <div key={i} className="relative">
                    {url ? (
                      <img src={resolveMediaUrl(url)} alt={`Ảnh sau xử lý ${i + 1}`} className="h-[84px] w-[84px] rounded-xl border border-line object-cover" />
                    ) : (
                      <PhotoPlaceholder tone="success" label={`Ảnh ${i + 1}`} className="h-[84px] w-[84px]" />
                    )}
                    <button
                      type="button"
                      aria-label={`Xoá ảnh ${i + 1}`}
                      onClick={() => {
                        setPhotoUrls((prev) => prev.filter((_, j) => j !== i));
                        setValue("photos", photos - 1, { shouldValidate: true });
                      }}
                      className="hit-44 absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-muted shadow-sm"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
              {photos < MAX_PHOTOS && (
                <button
                  type="button"
                  onClick={() => {
                    if (apiMode) fileRef.current?.click();
                    else setValue("photos", photos + 1, { shouldValidate: true });
                  }}
                  className="flex h-[84px] w-[84px] flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] border-dashed border-[#a3adbd] bg-white text-[11px] text-muted"
                >
                  <Camera className="h-5 w-5" aria-hidden /> Chụp
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  if (apiMode && navigator.onLine) {
                    try {
                      const up = await uploadImage(file);
                      setPhotoUrls((prev) => [...prev, up.url].slice(0, MAX_PHOTOS));
                    } catch {
                      // fallback giữ số lượng
                    }
                  }
                  setValue("photos", Math.min(MAX_PHOTOS, photos + 1), { shouldValidate: true });
                }}
              />
            </div>
            {errors.photos && (
              <p role="alert" className="mt-1 text-xs text-danger">
                {errors.photos.message}
              </p>
            )}
          </div>
        )}

        {outcome !== "RETURNED" && (
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[12.5px] font-semibold text-[#334155]">{fixed ? "Vật tư đã dùng" : "Vật tư cần"}</span>
              {rowKeys.length < 20 && (
                <button type="button" onClick={addMaterial} className="flex min-h-11 items-center gap-1 text-[12.5px] font-semibold text-brand">
                  <Plus className="h-4 w-4" aria-hidden /> Thêm dòng
                </button>
              )}
            </div>
            <div className="flex flex-col gap-2">
              {rowKeys.map((k, i) => (
                <div key={k} className="flex items-start gap-2">
                  <div className="flex-1">
                    <Input aria-label={`Tên vật tư ${i + 1}`} placeholder="Ví dụ: Bóng đèn ELPLP97" className="h-11" {...register(`materials.${i}.name`)} />
                    {errors.materials?.[i]?.name && <p className="mt-0.5 text-xs text-danger">{errors.materials[i].name.message}</p>}
                  </div>
                  <div className="w-[72px]">
                    <Input aria-label={`Số lượng vật tư ${i + 1}`} type="number" inputMode="numeric" min={1} className="h-11" {...register(`materials.${i}.qty`, { valueAsNumber: true })} />
                    {errors.materials?.[i]?.qty && <p className="mt-0.5 text-xs text-danger">{errors.materials[i].qty.message}</p>}
                  </div>
                  <button type="button" aria-label={`Xoá vật tư ${i + 1}`} onClick={() => removeMaterial(i)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-muted hover:bg-canvas">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {fixed && (
          <div className="w-[140px]">
            <Label htmlFor="tm">Thời gian làm (phút)</Label>
            <Input id="tm" inputMode="numeric" className="h-11" placeholder="25" {...register("workMin")} />
            {errors.workMin && <p className="mt-0.5 text-xs text-danger">{errors.workMin.message}</p>}
          </div>
        )}

        <div>
          <Label htmlFor="note">{note.label}</Label>
          <Textarea id="note" rows={3} placeholder={note.placeholder} aria-invalid={!!errors.note} {...register("note")} />
          {errors.note && (
            <p role="alert" className="mt-1 text-xs text-danger">
              {errors.note.message}
            </p>
          )}
        </div>
      </form>
        <div className="lg:sticky lg:top-6 lg:flex lg:flex-col lg:gap-4">
          <Card className="hidden p-5 lg:block">
            <div className="text-xs font-medium text-muted">
              #{incident.id} · {incident.roomCode}
            </div>
            <div className="mt-1 text-[15px] font-bold">{incident.title}</div>
            <div className="mt-2 flex items-center justify-between border-t border-line pt-2.5 text-xs text-muted">
              <span>Hạn SLA: {incident.slaDeadline}</span>
              <SlaCountdown minutes={incident.slaRemainingMin} deadlineAt={incident.slaDeadlineAt} live={!incident.slaPaused} />
            </div>
            <ul className="mt-3 flex flex-col gap-1.5 border-t border-line pt-3 text-xs leading-relaxed text-muted">
              <li>• <b>Đã khắc phục:</b> bắt buộc ghi chú (≥ 5 ký tự) và ít nhất 1 ảnh sau xử lý.</li>
              <li>• <b>Tạm hoãn:</b> dừng đồng hồ SLA, quét QR phòng khi quay lại.</li>
              <li>• <b>Trả việc:</b> ghi rõ lý do để điều phối phân công lại.</li>
            </ul>
          </Card>

          <div className="sticky bottom-0 border-t border-line bg-white px-4 pb-6 pt-3 lg:static lg:rounded-card lg:border lg:p-5">
            {error && (
              <p role="alert" className="mb-2 text-[13px] text-danger">
                {error}
              </p>
            )}
            <Button type="submit" form="work-form" variant={outcome === "RETURNED" ? "accent" : "success"} size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Đang gửi…" : outcome === "RETURNED" ? "Trả việc về điều phối" : "Gửi kết quả"}
            </Button>
          </div>
        </div>
      </div>
    </MobileShell>
  );
}
