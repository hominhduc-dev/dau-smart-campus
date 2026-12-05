"use client";

import Link from "next/link";
import { useState } from "react";
import { Camera, Check } from "lucide-react";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { PhotoPlaceholder } from "@/components/incident-bits";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { useApp } from "@/lib/store";
import type { IncidentStatus } from "@/lib/types";

const OUTCOMES: { label: string; sub: string; to: IncidentStatus }[] = [
  { label: "Đã khắc phục", sub: "Chuyển sang chờ người báo xác nhận", to: "AWAITING_CONFIRMATION" },
  { label: "Cần linh kiện – tạm hoãn", sub: "SLA tạm dừng, hẹn lịch quay lại", to: "ON_HOLD" },
  { label: "Chuyển tổ khác / nhà thầu", sub: "Điều phối viên phân công lại", to: "NEW" },
];

export function CompleteForm({ id }: { id: string }) {
  const incident = useApp((s) => s.incidents.find((i) => i.id === id));
  const transition = useApp((s) => s.transition);
  const [out, setOut] = useState(0);
  const [photos, setPhotos] = useState(1);
  const [note, setNote] = useState("Đã thay bóng đèn, máy chiếu hoạt động bình thường. Đề xuất thay máy mới vì hỏng lặp lại.");
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <MobileShell>
        <div className="flex flex-1 flex-col items-center gap-3 px-5 py-10 text-center">
          <div className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-success-soft text-success">
            <Check className="h-9 w-9" strokeWidth={2.4} />
          </div>
          <h1 className="text-xl font-bold">Đã gửi kết quả</h1>
          <p className="max-w-[300px] text-[13.5px] leading-relaxed text-muted">
            {OUTCOMES[out].to === "AWAITING_CONFIRMATION"
              ? "Sự cố chuyển sang Chờ xác nhận. Người báo có 24 giờ để xác nhận, quá hạn hệ thống tự đóng."
              : OUTCOMES[out].to === "ON_HOLD"
                ? "Sự cố tạm hoãn, SLA dừng đếm cho tới khi bạn quay lại xử lý."
                : "Sự cố được trả về cho điều phối viên phân công lại."}
          </p>
          <Link href="/tech" className={buttonVariants({ variant: "dark", size: "lg", className: "mt-auto w-full" })}>
            Về danh sách việc
          </Link>
        </div>
      </MobileShell>
    );
  }

  return (
    <MobileShell>
      <PageHeader back={`/tech/${id}`} subtitle={`#${id} · ${incident?.roomCode ?? ""}`} title="Báo kết quả xử lý" />
      <div className="flex flex-1 flex-col gap-4 p-4">
        <fieldset>
          <legend className="mb-2 text-[12.5px] font-semibold text-[#334155]">Kết quả</legend>
          <div className="flex flex-col gap-2">
            {OUTCOMES.map((o, i) => (
              <button
                key={o.label}
                type="button"
                role="radio"
                aria-checked={out === i}
                onClick={() => setOut(i)}
                className={cn("flex min-h-12 items-center gap-2.5 rounded-control bg-white px-3.5 py-2 text-left", out === i ? "border-2 border-success" : "border border-line")}
              >
                <span className={cn("h-[18px] w-[18px] shrink-0 rounded-full", out === i ? "border-[5px] border-success" : "border-2 border-[#a3adbd]")} />
                <span className="text-[13.5px] font-medium">
                  {o.label}
                  <span className="block text-[11.5px] font-normal text-muted">{o.sub}</span>
                </span>
              </button>
            ))}
          </div>
        </fieldset>
        <div>
          <Label>Ảnh sau xử lý (bắt buộc)</Label>
          <div className="flex gap-2">
            {Array.from({ length: photos }).map((_, i) => (
              <PhotoPlaceholder key={i} tone="success" label="Sau sửa" className="h-[84px] w-[84px]" />
            ))}
            <button
              type="button"
              onClick={() => setPhotos((p) => Math.min(3, p + 1))}
              className="flex h-[84px] w-[84px] flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] border-dashed border-[#a3adbd] bg-white text-[11px] text-muted"
            >
              <Camera className="h-5 w-5" /> Chụp
            </button>
          </div>
        </div>
        <div className="flex gap-2.5">
          <div className="flex-1">
            <Label htmlFor="part">Vật tư đã dùng</Label>
            <Input id="part" className="h-11" defaultValue="Bóng đèn ELPLP97 × 1" />
          </div>
          <div className="w-[100px]">
            <Label htmlFor="tm">Thời gian</Label>
            <Input id="tm" className="h-11" defaultValue="25 phút" />
          </div>
        </div>
        <div>
          <Label htmlFor="note">Ghi chú cho người báo</Label>
          <Textarea id="note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      </div>
      <div className="sticky bottom-0 border-t border-line bg-white px-4 pb-6 pt-3">
        <Button
          variant="success"
          size="lg"
          className="w-full"
          disabled={photos === 0 && OUTCOMES[out].to === "AWAITING_CONFIRMATION"}
          onClick={() => {
            transition(id, OUTCOMES[out].to, note);
            setDone(true);
          }}
        >
          Gửi kết quả
        </Button>
      </div>
    </MobileShell>
  );
}
