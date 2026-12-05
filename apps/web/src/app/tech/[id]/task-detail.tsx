"use client";

import Link from "next/link";
import { Check, MapPin, MessageCircle, QrCode, Sparkles } from "lucide-react";
import { EnsureRole } from "@/components/ensure-role";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { PhotoPlaceholder, SlaCountdown } from "@/components/incident-bits";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { PRIORITY } from "@/lib/labels";
import { equipmentByCode, roomByCode, userById } from "@/lib/mock-data";
import { useApp } from "@/lib/store";

const STEPS = ["Được phân công", "Nhận việc", "Có mặt tại phòng", "Báo kết quả"] as const;

export function TechTaskDetail({ id }: { id: string }) {
  const incident = useApp((s) => s.incidents.find((i) => i.id === id));
  // Chế độ API: mở thẳng đường dẫn thì chờ tải danh sách xong mới kết luận "không tìm thấy"
  const loaded = useApp((s) => s.loaded);
  const transition = useApp((s) => s.transition);

  if (!incident && !loaded) {
    return (
      <MobileShell>
        <PageHeader back="/tech" title={`#${id}`} />
        <EmptyState title="Đang tải…" />
      </MobileShell>
    );
  }

  if (!incident) {
    return (
      <MobileShell>
        <PageHeader back="/tech" title="Không tìm thấy công việc" />
        <EmptyState title={`Không có công việc #${id}`} />
      </MobileShell>
    );
  }

  const room = roomByCode(incident.roomCode);
  const eq = equipmentByCode(incident.equipmentCode);
  const reporter = userById(incident.reporterId);
  const step =
    incident.status === "ASSIGNED" || incident.status === "NEW" || incident.status === "OVERDUE"
      ? 1
      : incident.status === "ACCEPTED"
        ? 2
        : incident.status === "IN_PROGRESS" || incident.status === "ON_HOLD"
          ? 3
          : 4;
  const stepSub = [
    `Hệ thống điều phối · ${incident.history.find((h) => h.status === "ASSIGNED")?.at ?? incident.createdAt}`,
    step > 1 ? `Đã nhận lúc ${incident.history.find((h) => h.status === "ACCEPTED")?.at ?? "—"}` : "Xác nhận bạn sẽ xử lý việc này",
    step > 2 ? `Đã quét QR tại phòng lúc ${incident.history.find((h) => h.status === "IN_PROGRESS")?.at ?? "—"}` : "Quét QR tại cửa phòng để xác nhận",
    "Ảnh sau xử lý, vật tư, ghi chú",
  ];

  return (
    <MobileShell>
      <EnsureRole role="TECHNICIAN" />
      <PageHeader
        back="/tech"
        subtitle={`#${incident.id} · Ưu tiên ${PRIORITY[incident.priority].label}`}
        title={incident.title}
        right={
          <Link href={`/incidents/${incident.id}`} aria-label="Mở trao đổi" className="flex h-11 w-11 items-center justify-center rounded-control bg-brand-soft text-brand">
            <MessageCircle className="h-5 w-5" />
          </Link>
        }
      />
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-center gap-3 rounded-card border border-[#fed7aa] bg-[#fff7ed] px-3.5 py-3">
          <div className="flex-1">
            <div className="text-xs text-accent-ink">Hạn SLA · {incident.slaDeadline}</div>
            <SlaCountdown minutes={incident.slaRemainingMin} live className="text-2xl font-bold text-accent-ink" />
          </div>
          <div className="max-w-[130px] text-right text-[11.5px] text-accent-ink">Quá hạn sẽ tự chuyển cấp cho tổ trưởng</div>
        </div>

        <Card className="flex flex-col gap-2 p-3.5">
          <Link href={room ? `/rooms/${room.slug}` : "/map"} className="flex items-center gap-2.5">
            <MapPin className="h-[18px] w-[18px] shrink-0 text-brand" />
            <span className="text-[13.5px]">
              <b>{incident.roomCode.startsWith("P.") ? `Phòng ${incident.roomCode}` : incident.roomCode}</b>
              {room ? ` · Tầng ${room.floor}, ${room.block.charAt(0).toLowerCase()}${room.block.slice(1)}` : ""}
              {eq && (
                <span className="block text-xs text-muted">
                  Thiết bị {eq.code} · {eq.name.split(" ").slice(2).join(" ") || eq.name} · hỏng {eq.failures90d} lần/90 ngày
                </span>
              )}
            </span>
          </Link>
          {incident.photos > 0 && (
            <div className="flex gap-2">
              {Array.from({ length: Math.min(incident.photos, 2) }).map((_, i) => (
                <PhotoPlaceholder key={i} className="h-[70px] flex-1" />
              ))}
            </div>
          )}
          <p className="text-[13px] leading-relaxed text-[#334155]">
            “{incident.description}” — {reporter?.name}, {incident.createdAt}
          </p>
          {incident.ai && (
            <p className="rounded-[10px] bg-[#f5f3ff] px-2.5 py-2 text-[12.5px] leading-snug text-[#4c1d95]">
              <Sparkles className="mr-1 inline h-3.5 w-3.5" />
              <b>AI gợi ý:</b> {incident.ai.hint ?? incident.ai.note}
            </p>
          )}
        </Card>

        <Card className="p-3.5">
          <div className="mb-2.5 text-[12.5px] font-bold">Tiến trình</div>
          <ol className="flex flex-col gap-2.5">
            {STEPS.map((t, i) => (
              <li key={t} className="flex items-start gap-2.5">
                <span
                  className={cn(
                    "flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                    i < step ? "bg-success text-white" : i === step ? "border-2 border-success bg-white text-success" : "bg-[#eef1f4] text-subtle",
                  )}
                >
                  {i < step ? <Check className="h-3 w-3" strokeWidth={3} /> : i + 1}
                </span>
                <span className={cn("flex-1", i > step && "text-muted")}>
                  <span className="block text-[13.5px] font-semibold">{t}</span>
                  <span className="block text-[11.5px] text-muted">{stepSub[i]}</span>
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <div className="sticky bottom-0 border-t border-line bg-white px-4 pb-6 pt-3">
        {step === 1 && (
          <Button variant="success" size="lg" className="w-full" onClick={() => transition(incident.id, "ACCEPTED")}>
            Nhận việc
          </Button>
        )}
        {step === 2 && (
          <Button variant="success" size="lg" className="w-full" onClick={() => transition(incident.id, "IN_PROGRESS", "Quét QR " + incident.roomCode)}>
            <QrCode className="h-5 w-5" /> Quét QR xác nhận có mặt
          </Button>
        )}
        {step === 3 && (
          <Link href={`/tech/${incident.id}/complete`} className={buttonVariants({ size: "lg", className: "w-full" })}>
            Báo kết quả xử lý
          </Link>
        )}
        {step === 4 && <p className="text-center text-sm font-semibold text-success">Đã gửi kết quả · chờ người báo xác nhận</p>}
      </div>
    </MobileShell>
  );
}
