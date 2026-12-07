"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Camera, Check, CloudOff, QrCode, Sparkles } from "lucide-react";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { PhotoPlaceholder } from "@/components/incident-bits";
import { buttonVariants } from "@/components/ui/button";
import { API_URL, apiMode, uploadImage } from "@/lib/api";
import { classifyByRules } from "@/lib/ai";
import { cn } from "@/lib/cn";
import { PRIORITY } from "@/lib/labels";
import { categoryByCode } from "@/lib/mock-data";
import { useApp } from "@/lib/store";
import type { CategoryCode, Equipment, Room } from "@/lib/types";

// Schema này sẽ chuyển sang packages/validation để NestJS dùng chung
const schema = z.object({
  description: z.string().trim().min(10, "Mô tả thêm một chút (tối thiểu 10 ký tự)").max(1000),
});
type Form = z.infer<typeof schema>;

/** 5 nhóm theo Report.dc.html, ánh xạ sang danh mục của hệ thống */
const CHIPS: { label: string; code: CategoryCode }[] = [
  { label: "Điện", code: "ELECTRIC" },
  { label: "Thiết bị", code: "AV" },
  { label: "Nước", code: "WATER" },
  { label: "Vệ sinh", code: "FACILITY" },
  { label: "An toàn", code: "SAFETY" },
];

/** Tiêu đề rút từ câu đầu của mô tả (form thiết kế chỉ có ô Mô tả) */
const titleFrom = (d: string) => {
  const first = d.trim().split(/[.!?\n]/)[0] ?? d;
  return first.length > 60 ? `${first.slice(0, 57)}…` : first;
};

export function ReportForm({ room, equipment }: { room: Room; equipment?: Equipment }) {
  const submitReport = useApp((s) => s.submitReport);
  // Kịch bản demo (máy chiếu P.302) điền sẵn ảnh và mô tả; thiết bị khác để trống
  const demo = equipment?.code === "TB-P302-01";
  const [photos, setPhotos] = useState(demo ? 2 : 0);
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [cat, setCat] = useState<CategoryCode | undefined>(demo ? "AV" : undefined);
  const [result, setResult] = useState<{ queued: boolean; id?: string; merged?: boolean } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { description: demo ? "Máy chiếu không lên hình, đèn báo nhấp nháy đỏ. Lớp workshop đang diễn ra." : "" },
  });

  const description = useWatch({ control, name: "description" }) ?? "";
  const preview = description.trim().length > 8 ? classifyByRules(description, cat) : null;
  const team = preview ? categoryByCode(preview.category)?.team : undefined;

  const onSubmit = async (v: Form) => {
    try {
      setResult(await submitReport({ title: titleFrom(v.description), description: v.description, roomCode: room.code, equipmentCode: equipment?.code, categoryHint: cat, photos: Math.max(photos, photoUrls.length), photoUrls }));
    } catch (e) {
      setError("description", { message: `Chưa gửi được báo cáo: ${e instanceof Error ? e.message : "lỗi không xác định"}` });
    }
  };

  if (result) return <SubmitResult result={result} />;

  return (
    <MobileShell web={{ active: "scan", title: "Báo cáo sự cố", sub: "Mô tả ngắn gọn, thêm ảnh nếu có – AI sẽ gợi ý loại và mức ưu tiên.", back: `/rooms/${room.slug}`, backLabel: "Thông tin phòng" }}>
      <PageHeader back={`/rooms/${room.slug}`} title="Báo cáo sự cố" right={<span className="pr-1 text-xs text-muted">Bước 1/1</span>} className="px-4 pb-3 pt-4" />
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col lg:max-w-[760px] lg:flex-none lg:overflow-hidden lg:rounded-card lg:border lg:border-line lg:bg-white" noValidate>
        <div className="flex flex-1 flex-col gap-4 p-4 lg:gap-5 lg:p-6">
          <div className="flex items-center gap-2.5 rounded-[14px] bg-brand-soft px-3 py-2.5">
            <QrCode className="h-5 w-5 shrink-0 text-brand" strokeWidth={1.8} aria-hidden />
            <div className="text-[12.5px] leading-[1.4] text-brand-ink">
              <b>
                {/^P\.\d/.test(room.code) ? `Phòng ${room.code}` : room.code}
                {equipment ? ` · ${equipment.name.split(" ").slice(0, 2).join(" ")} ${equipment.code}` : ""}
              </b>
              <br />
              Vị trí tự điền từ mã QR {equipment ? "thiết bị" : "phòng"}
            </div>
          </div>

          <div>
            <span className="mb-2 block text-[12.5px] font-semibold text-[#334155]">Hình ảnh</span>
            <div className="flex gap-2">
              {photoUrls.map((u, i) => (
                <img key={u} src={`${API_URL}${u}`} alt={`Ảnh sự cố ${i + 1}`} className="h-[84px] w-[84px] rounded-xl border border-line object-cover" />
              ))}
              {Array.from({ length: Math.max(0, photos - photoUrls.length) }).map((_, i) => (
                <PhotoPlaceholder key={i} label={`Ảnh ${photoUrls.length + i + 1}`} className="h-[84px] w-[84px]" />
              ))}
              {Math.max(photos, photoUrls.length) < 3 && (
                <button
                  type="button"
                  aria-label="Thêm ảnh"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="flex h-[84px] w-[84px] flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] border-dashed border-[#a3adbd] bg-white text-[11px] font-medium text-muted disabled:opacity-50"
                >
                  <Camera className="h-5 w-5" strokeWidth={1.8} aria-hidden />
                  {uploading ? "Đang tải..." : "Chụp"}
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
                    setUploading(true);
                    try {
                      const up = await uploadImage(file);
                      setPhotoUrls((prev) => [...prev, up.url].slice(0, 3));
                      setPhotos((p) => Math.min(3, p + 1));
                    } catch {
                      setPhotos((p) => Math.min(3, p + 1));
                    } finally {
                      setUploading(false);
                    }
                  } else {
                    setPhotos((p) => Math.min(3, p + 1));
                  }
                }}
              />
            </div>
          </div>

          <div>
            <span className="mb-2 block text-[12.5px] font-semibold text-[#334155]">Loại sự cố</span>
            <div className="flex flex-wrap gap-2">
              {CHIPS.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  aria-pressed={cat === c.code}
                  onClick={() => setCat(cat === c.code ? undefined : c.code)}
                  className={cn("hit-44 relative h-9 rounded-full border px-3.5 text-[13px] font-medium", cat === c.code ? "border-ink bg-ink text-white" : "border-line-strong bg-white")}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="desc" className="mb-2 block text-[12.5px] font-semibold text-[#334155]">
              Mô tả
            </label>
            <textarea
              id="desc"
              aria-invalid={!!errors.description}
              {...register("description")}
              className="h-[76px] w-full resize-none rounded-control border border-line-strong px-3 py-2.5 text-[13.5px] leading-[1.45] text-ink focus:outline-2 focus:outline-brand"
            />
            {errors.description && <p className="mt-1 text-xs text-danger">{errors.description.message}</p>}
          </div>

          {preview && (
            <div className="flex flex-col gap-2 rounded-[14px] border border-line bg-white px-3.5 py-3">
              <div className="flex items-center gap-2 text-[12.5px] font-bold">
                <Sparkles className="h-4 w-4 text-violet" aria-hidden /> AI đánh giá sơ bộ
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="rounded-md bg-accent-soft px-2 py-[3px] text-[11.5px] font-semibold text-accent-ink">Ưu tiên: {PRIORITY[preview.priority].label}</span>
                <span className="rounded-md bg-[#f1f3f6] px-2 py-[3px] text-[11.5px] text-[#334155]">
                  {preview.category === "AV" ? "Thiết bị trình chiếu" : categoryByCode(preview.category)?.name}
                </span>
                {team && <span className="rounded-md bg-[#f1f3f6] px-2 py-[3px] text-[11.5px] text-[#334155]">Gợi ý: {team === "KTV AV" ? "KTV âm thanh – hình ảnh" : team}</span>}
              </div>
              <div className="text-xs leading-[1.4] text-muted">
                {equipment && equipment.failures90d >= 3
                  ? `Thiết bị này đã hỏng ${equipment.failures90d} lần trong 3 tháng — đã gửi đề xuất thay thế cho quản lý.`
                  : preview.note}
              </div>
            </div>
          )}
        </div>

        <div className="sticky bottom-0 border-t border-line bg-white px-4 pb-6 pt-3 lg:static lg:flex lg:justify-end lg:px-6 lg:pb-5">
          <button type="submit" className="h-[52px] w-full rounded-[14px] bg-accent lg:w-auto lg:px-8 text-[15px] font-semibold text-white">
            Gửi báo cáo
          </button>
        </div>
      </form>
    </MobileShell>
  );
}

function SubmitResult({ result }: { result: { queued: boolean; id?: string; merged?: boolean } }) {
  const incident = useApp((s) => s.incidents.find((i) => i.id === result.id));
  const rawSteps = incident
    ? [
        {
          title: "Đã tiếp nhận",
          sub: `AI phân loại: ${categoryByCode(incident.category)?.name} · ${PRIORITY[incident.priority].label}`,
          time: incident.createdAt,
          dateTime: incident.history[0]?.atIso,
          done: true,
        },
        {
          title: "Đã phân công",
          sub: incident.assigneeId ? "Đã có kỹ thuật viên phụ trách" : "Hệ thống đang chọn kỹ thuật viên phù hợp",
          time: incident.history.find((h) => h.status === "ASSIGNED")?.at,
          dateTime: incident.history.find((h) => h.status === "ASSIGNED")?.atIso,
          done: !!incident.assigneeId,
        },
        {
          title: "Đang xử lý",
          sub: "Chờ kỹ thuật viên quét QR xác nhận tại phòng",
          time: incident.history.find((h) => h.status === "IN_PROGRESS")?.at,
          dateTime: incident.history.find((h) => h.status === "IN_PROGRESS")?.atIso,
          done: ["IN_PROGRESS", "ON_HOLD", "AWAITING_CONFIRMATION", "RESOLVED"].includes(incident.status),
        },
        {
          title: "Hoàn thành & đánh giá",
          sub: "Bạn sẽ nhận thông báo khi xong",
          time: incident.history.find((h) => h.status === "RESOLVED")?.at,
          dateTime: incident.history.find((h) => h.status === "RESOLVED")?.atIso,
          done: incident.status === "RESOLVED",
        },
      ]
    : [
        { title: "Đã lưu trên máy", sub: "Kèm mã chống gửi trùng (Idempotency-Key)", time: "Vừa xong", dateTime: undefined, done: true },
        { title: "Tự gửi khi có mạng", sub: "Service Worker gửi lại kể cả khi đã đóng ứng dụng", time: undefined, dateTime: undefined, done: false },
        { title: "Đã tiếp nhận", sub: "Bạn sẽ nhận thông báo khi máy chủ nhận báo cáo", time: undefined, dateTime: undefined, done: false },
      ];

  const firstPending = rawSteps.findIndex((s) => !s.done);
  const steps = rawSteps.map((s, idx) => ({ ...s, loading: idx === firstPending }));

  return (
    <MobileShell web={{ active: "requests", title: "Báo cáo sự cố", sub: "Theo dõi tiến độ ở mục Yêu cầu của tôi." }}>
      <PageHeader back="/home" title="Báo cáo sự cố" right={<span className="pr-1 text-xs text-muted">Bước 1/1</span>} className="px-4 pb-3 pt-4" />
      <div className="flex flex-1 flex-col gap-5 px-5 py-6 lg:w-full lg:max-w-[640px] lg:flex-none lg:rounded-card lg:border lg:border-line lg:bg-white lg:p-8">
        <div className="flex flex-col items-center gap-2.5 pt-3 text-center">
          <div className={cn("flex h-16 w-16 items-center justify-center rounded-full", result.queued ? "bg-warn-soft text-accent-ink" : "bg-success-soft text-success")}>
            {result.queued ? <CloudOff className="h-8 w-8" aria-hidden /> : <Check className="h-8 w-8" strokeWidth={2.4} aria-hidden />}
          </div>
          <h2 className="text-xl font-bold">
            {result.queued ? "Đã lưu vào hàng đợi" : result.merged ? `Đã gộp vào sự cố #${result.id}` : `Đã gửi báo cáo #${result.id}`}
          </h2>
          <p className="max-w-[280px] text-[13.5px] text-muted">
            {result.queued
              ? "Báo cáo được lưu trên máy và sẽ tự gửi khi có mạng."
              : result.merged
                ? `Sự cố này đã được báo trước đó${incident ? ` (${incident.duplicates + 1} báo cáo)` : ""} và đang được xử lý. Bạn sẽ nhận cập nhật và có thể trao đổi trong luồng chat.`
                : "Hệ thống đã điều phối kỹ thuật viên và mở luồng chat cho sự cố này."}
          </p>
        </div>
        <ol className="rounded-card border border-line bg-white p-4">
          {steps.map((s, idx) => {
            const last = idx === steps.length - 1;
            return (
              <li key={s.title} className="flex gap-3">
                <div className="w-14 shrink-0 pt-0.5 text-right">
                  <time dateTime={s.dateTime} className={cn("block text-[11.5px] font-medium tabular-nums", s.done ? "text-ink" : s.loading ? "text-brand" : "text-muted")}>
                    {s.time ?? (s.loading ? "Đang chờ" : "—")}
                  </time>
                </div>
                <div className="flex flex-col items-center">
                  <span
                    aria-hidden
                    className={cn(
                      "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                      s.done
                        ? "bg-success text-white ring-4 ring-success-soft"
                        : s.loading
                          ? "border-2 border-brand bg-white ring-4 ring-brand-soft"
                          : "border-2 border-line-strong bg-white",
                    )}
                  >
                    {s.done && <Check className="h-3 w-3" strokeWidth={3} />}
                    {s.loading && <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />}
                  </span>
                  {!last && <span aria-hidden className={cn("my-1 w-0.5 flex-1 min-h-5", s.done ? "bg-success/40" : "bg-line")} />}
                </div>
                <div className={cn("min-w-0 flex-1", !last && "pb-4")}>
                  <div className={cn("text-[13.5px] font-semibold", !s.done && !s.loading && "text-muted")}>{s.title}</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-muted">{s.sub}</div>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="flex gap-2.5">
          <Link
            href={result.id ? `/incidents/${result.id}` : "/offline"}
            className={buttonVariants({ variant: "outline", size: "lg", className: "h-12 flex-1 rounded-[14px] text-sm" })}
          >
            {result.id ? "Mở chat sự cố" : "Xem hàng đợi"}
          </Link>
          <Link href="/home" className={buttonVariants({ variant: "dark", size: "lg", className: "h-12 flex-1 rounded-[14px] text-sm" })}>
            Về trang chủ
          </Link>
        </div>
      </div>
    </MobileShell>
  );
}
