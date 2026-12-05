"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Camera, Check, CloudOff, QrCode, Sparkles } from "lucide-react";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { PhotoPlaceholder, PriorityBadge } from "@/components/incident-bits";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge, Input, Label, Textarea } from "@/components/ui/primitives";
import { classifyByRules } from "@/lib/ai";
import { cn } from "@/lib/cn";
import { CATEGORIES, categoryByCode } from "@/lib/mock-data";
import { useApp } from "@/lib/store";
import type { CategoryCode, Equipment, Room } from "@/lib/types";

// Schema này sẽ chuyển sang packages/validation để NestJS dùng chung
const schema = z.object({
  title: z.string().trim().min(5, "Tiêu đề tối thiểu 5 ký tự").max(80),
  description: z.string().trim().min(10, "Mô tả thêm một chút (tối thiểu 10 ký tự)").max(1000),
});
type Form = z.infer<typeof schema>;

const CHIP_CATS: CategoryCode[] = ["ELECTRIC", "WATER", "AV", "HVAC", "IT", "SAFETY", "FACILITY"];

export function ReportForm({ room, equipment }: { room: Room; equipment?: Equipment }) {
  const submitReport = useApp((s) => s.submitReport);
  const online = useApp((s) => s.online);
  const incidents = useApp((s) => s.incidents);
  const [photos, setPhotos] = useState(equipment ? 2 : 0);
  const [cat, setCat] = useState<CategoryCode | undefined>(equipment ? "AV" : undefined);
  const [result, setResult] = useState<{ queued: boolean; id?: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: equipment
      ? { title: `${equipment.name.split(" ").slice(0, 2).join(" ")} không lên hình`, description: "Máy chiếu không lên hình, đèn báo nhấp nháy đỏ. Lớp workshop đang diễn ra." }
      : { title: "", description: "" },
  });

  const [title, description] = useWatch({ control, name: ["title", "description"] });
  const text = `${title ?? ""} ${description ?? ""}`;
  const preview = useMemo(() => (text.trim().length > 8 ? classifyByRules(text, cat) : null), [text, cat]);
  const duplicate = incidents.find(
    (i) => i.status !== "RESOLVED" && (equipment ? i.equipmentCode === equipment.code : i.roomCode === room.code),
  );

  const onSubmit = (v: Form) => {
    setResult(submitReport({ ...v, roomCode: room.code, equipmentCode: equipment?.code, categoryHint: cat, photos }));
  };

  if (result) return <SubmitResult result={result} />;

  return (
    <MobileShell>
      <PageHeader back={`/rooms/${room.slug}`} title="Báo cáo sự cố" subtitle={`${room.code} · Tầng ${room.floor}`} />
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col" noValidate>
        <div className="flex flex-1 flex-col gap-4 p-4">
          <div className="flex items-center gap-2.5 rounded-[14px] bg-brand-soft px-3 py-2.5">
            <QrCode className="h-5 w-5 shrink-0 text-brand" />
            <div className="text-[12.5px] leading-snug text-brand-ink">
              <b>
                {room.code}
                {equipment ? ` · ${equipment.name}` : ""}
              </b>
              <br />
              {room.block} · {room.side} · vị trí tự điền từ mã QR
            </div>
          </div>

          {duplicate && (
            <div className="rounded-[14px] border border-[#ddd6fe] bg-[#f5f3ff] px-3 py-2.5 text-[12.5px] leading-snug text-[#4c1d95]">
              Đã có báo cáo đang xử lý: <b>#{duplicate.id} {duplicate.title}</b>.{" "}
              <Link href={`/incidents/${duplicate.id}`} className="font-semibold underline">
                Theo dõi sự cố này
              </Link>{" "}
              hoặc tiếp tục gửi nếu là hư hỏng khác.
            </div>
          )}

          <div>
            <Label>Hình ảnh {photos > 0 && <span className="font-normal text-muted">({photos}/3)</span>}</Label>
            <div className="flex gap-2">
              {Array.from({ length: photos }).map((_, i) => (
                <PhotoPlaceholder key={i} label={`Ảnh ${i + 1}`} className="h-[84px] w-[84px]" />
              ))}
              {photos < 3 && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex h-[84px] w-[84px] flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] border-dashed border-[#a3adbd] bg-white text-[11px] font-medium text-muted"
                >
                  <Camera className="h-5 w-5" />
                  Chụp
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={() => setPhotos((p) => Math.min(3, p + 1))}
              />
            </div>
          </div>

          <div>
            <Label>Loại sự cố (không bắt buộc)</Label>
            <div className="flex flex-wrap gap-2">
              {CHIP_CATS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={cat === c}
                  onClick={() => setCat(cat === c ? undefined : c)}
                  className={cn(
                    "h-9 rounded-full border px-3.5 text-[13px] font-medium",
                    cat === c ? "border-ink bg-ink text-white" : "border-line-strong bg-white",
                  )}
                >
                  {categoryByCode(c)?.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="title">Tiêu đề</Label>
            <Input id="title" placeholder="VD: Ổ cắm có tia lửa điện" aria-invalid={!!errors.title} {...register("title")} />
            {errors.title && <p className="mt-1 text-xs text-danger">{errors.title.message}</p>}
          </div>
          <div>
            <Label htmlFor="desc">Mô tả</Label>
            <Textarea id="desc" rows={3} aria-invalid={!!errors.description} {...register("description")} />
            {errors.description && <p className="mt-1 text-xs text-danger">{errors.description.message}</p>}
          </div>

          {preview && (
            <div className="flex flex-col gap-2 rounded-[14px] border border-line bg-white px-3.5 py-3">
              <div className="flex items-center gap-2 text-[12.5px] font-bold">
                <Sparkles className="h-4 w-4 text-violet" /> Đánh giá sơ bộ
              </div>
              <div className="flex flex-wrap gap-1.5">
                <PriorityBadge p={preview.priority} />
                <Badge pill={false}>{CATEGORIES.find((c) => c.code === preview.category)?.name}</Badge>
              </div>
              <p className="text-xs leading-snug text-muted">
                {preview.note} AI sẽ phân tích lại khi gửi; điều phối viên có thể sửa.
              </p>
            </div>
          )}
        </div>

        <div className="sticky bottom-0 border-t border-line bg-white px-4 pb-6 pt-3">
          {!online && (
            <p className="mb-2 flex items-center gap-1.5 text-xs text-muted">
              <CloudOff className="h-3.5 w-3.5" /> Đang ngoại tuyến – báo cáo sẽ được lưu và tự gửi khi có mạng.
            </p>
          )}
          <Button type="submit" variant="accent" size="lg" className="w-full">
            {online ? "Gửi báo cáo" : "Lưu vào hàng đợi"}
          </Button>
        </div>
      </form>
    </MobileShell>
  );
}

function SubmitResult({ result }: { result: { queued: boolean; id?: string } }) {
  const incident = useApp((s) => s.incidents.find((i) => i.id === result.id));
  return (
    <MobileShell>
      <div className="flex flex-1 flex-col gap-5 px-5 py-8">
        <div className="flex flex-col items-center gap-2.5 pt-3 text-center">
          <div className={cn("flex h-16 w-16 items-center justify-center rounded-full", result.queued ? "bg-warn-soft text-accent-ink" : "bg-success-soft text-success")}>
            {result.queued ? <CloudOff className="h-8 w-8" /> : <Check className="h-8 w-8" strokeWidth={2.4} />}
          </div>
          <h1 className="text-xl font-bold">{result.queued ? "Đã lưu vào hàng đợi" : `Đã gửi báo cáo #${result.id}`}</h1>
          <p className="max-w-[290px] text-[13.5px] text-muted">
            {result.queued
              ? "Báo cáo được lưu trên máy kèm mã chống trùng, sẽ tự gửi khi có mạng."
              : "Hệ thống đã phân loại sự cố, tính hạn SLA và mở luồng trao đổi."}
          </p>
        </div>
        {incident && (
          <div className="rounded-card border border-line bg-white p-4 text-[13px]">
            <div className="flex justify-between py-1">
              <span className="text-muted">Mức ưu tiên</span>
              <PriorityBadge p={incident.priority} />
            </div>
            <div className="flex justify-between py-1">
              <span className="text-muted">Danh mục</span>
              <b>{categoryByCode(incident.category)?.name}</b>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-muted">Hạn xử lý</span>
              <b>{incident.slaDeadline}</b>
            </div>
          </div>
        )}
        <div className="mt-auto flex gap-2.5">
          {result.id ? (
            <Link href={`/incidents/${result.id}`} className={buttonVariants({ variant: "outline", size: "lg", className: "flex-1" })}>
              Mở trao đổi
            </Link>
          ) : (
            <Link href="/offline" className={buttonVariants({ variant: "outline", size: "lg", className: "flex-1" })}>
              Xem hàng đợi
            </Link>
          )}
          <Link href="/home" className={buttonVariants({ variant: "dark", size: "lg", className: "flex-1" })}>
            Về trang chủ
          </Link>
        </div>
      </div>
    </MobileShell>
  );
}
