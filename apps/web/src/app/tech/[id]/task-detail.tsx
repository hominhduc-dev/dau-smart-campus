"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, MapPin, MessageCircle, Navigation, QrCode, Sparkles, Undo2 } from "lucide-react";
import { EnsureRole } from "@/components/ensure-role";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { PhotoPlaceholder, SlaCountdown } from "@/components/incident-bits";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/primitives";
import { WorkReports } from "@/components/work-reports";
import { cn } from "@/lib/cn";
import { PRIORITY } from "@/lib/labels";
import { useEquipmentInfo } from "@/lib/equipment-info";
import { roomByCode, userById } from "@/lib/mock-data";
import { useApp } from "@/lib/store";
import { lastCheckIn, workingStatus } from "@/lib/work";
import { CheckInSheet } from "./check-in";

const STEPS = ["Được phân công", "Nhận việc", "Có mặt tại phòng", "Báo kết quả"] as const;

export function TechTaskDetail({ id }: { id: string }) {
  const incident = useApp((s) => s.incidents.find((i) => i.id === id));
  // Chế độ API: mở thẳng đường dẫn thì chờ tải danh sách xong mới kết luận "không tìm thấy"
  const loaded = useApp((s) => s.loaded);
  const transition = useApp((s) => s.transition);
  const [scanning, setScanning] = useState(false);
  const eq = useEquipmentInfo(incident?.equipmentCode);

  if (!incident && !loaded) {
    return (
      <MobileShell web={{ variant: "tech", techActive: "tasks", title: `Công việc #${id}`, back: "/tech", backLabel: "Việc của tôi" }}>
        <PageHeader back="/tech" title={`#${id}`} />
        <EmptyState title="Đang tải…" />
      </MobileShell>
    );
  }

  if (!incident) {
    return (
      <MobileShell web={{ variant: "tech", techActive: "tasks", title: "Không tìm thấy công việc", back: "/tech", backLabel: "Việc của tôi" }}>
        <PageHeader back="/tech" title="Không tìm thấy công việc" />
        <EmptyState title={`Không có công việc #${id}`} />
      </MobileShell>
    );
  }

  const room = roomByCode(incident.roomCode);
  const reporter = userById(incident.reporterId);
  // Quá hạn SLA: tiếp tục từ bước đang làm trước khi quá hạn
  const working = workingStatus(incident);
  const step = working === "ASSIGNED" || working === "NEW" ? 1 : working === "ACCEPTED" ? 2 : working === "IN_PROGRESS" || working === "ON_HOLD" ? 3 : 4;
  const onHold = working === "ON_HOLD";
  const checkIn = lastCheckIn(incident);
  const stepSub = [
    `Hệ thống điều phối · ${[...incident.history].reverse().find((h) => h.status === "ASSIGNED")?.at ?? incident.createdAt}`,
    step > 1 ? `Đã nhận lúc ${[...incident.history].reverse().find((h) => h.status === "ACCEPTED")?.at ?? "—"}` : "Xác nhận bạn sẽ xử lý việc này",
    onHold
      ? "Tạm hoãn – quét QR lại khi quay lại xử lý"
      : step > 2
        ? checkIn
          ? `Đã quét QR ${checkIn.presence?.via === "equipment" ? `thiết bị ${checkIn.presence.code}` : "phòng"} lúc ${checkIn.at}`
          : `Có mặt lúc ${[...incident.history].reverse().find((h) => h.status === "IN_PROGRESS")?.at ?? "—"}`
        : "Quét QR tại cửa phòng hoặc trên thiết bị để xác nhận",
    "Ảnh sau xử lý, vật tư, ghi chú",
  ];

  return (
    <MobileShell
      web={{
        variant: "tech",
        techActive: "tasks",
        title: incident.title,
        sub: `#${incident.id} · ${incident.roomCode} · Ưu tiên ${PRIORITY[incident.priority].label}`,
        back: "/tech",
        backLabel: "Việc của tôi",
        right: (
          <Link
            href={`/incidents/${incident.id}`}
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-control border border-line bg-white px-3.5 text-[14px] font-semibold text-brand hover:bg-brand-soft"
          >
            <MessageCircle className="h-[18px] w-[18px]" aria-hidden />
            Trao đổi sự cố
          </Link>
        ),
      }}
    >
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
      <div className="flex flex-1 flex-col lg:grid lg:flex-none lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-6">
        <div className="flex flex-col gap-2.5 p-4 pb-2 lg:gap-4 lg:p-0">
          <div className="flex items-center gap-3 rounded-card border border-[#fed7aa] bg-[#fff7ed] px-3.5 py-3 lg:px-5 lg:py-4">
            <div className="flex-1">
              <div className="text-xs text-accent-ink">
                Hạn xử lý · {incident.slaDeadline}
                {incident.slaPaused && " · đồng hồ dừng khi tạm hoãn"}
              </div>
              <SlaCountdown minutes={incident.slaRemainingMin} deadlineAt={incident.slaDeadlineAt} live={!incident.slaPaused} className="text-2xl font-bold text-accent-ink" />
            </div>
            <div className="max-w-[130px] text-right text-[11.5px] text-accent-ink lg:max-w-[180px]">Quá hạn sẽ tự chuyển cấp cho tổ trưởng</div>
          </div>

          <Card className="flex flex-col gap-2 p-3.5 lg:gap-3 lg:p-5">
            <div className="flex items-center justify-between gap-2">
              <Link href={room ? `/rooms/${room.slug}` : "/map"} className="flex min-w-0 flex-1 items-center gap-2.5">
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
              <Link
                href={`/tech/${incident.id}/navigate`}
                className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-control bg-success-soft px-3 text-xs font-semibold text-success-ink"
              >
                <Navigation className="h-3.5 w-3.5" aria-hidden />
                Dẫn đường
              </Link>
            </div>
            {incident.photos > 0 && (
              <div className="flex gap-2">
                {Array.from({ length: Math.min(incident.photos, 2) }).map((_, i) => (
                  <PhotoPlaceholder key={i} className="h-[70px] flex-1 lg:h-[110px]" />
                ))}
              </div>
            )}
            <p className="text-[13px] leading-relaxed text-[#334155] lg:text-[14px]">
              “{incident.description}” — {incident.reporterName ?? reporter?.name}, {incident.createdAt}
            </p>
            {incident.ai && (
              <p className="rounded-[10px] bg-[#f5f3ff] px-2.5 py-2 text-[12.5px] leading-snug text-[#4c1d95]">
                <Sparkles className="mr-1 inline h-3.5 w-3.5" />
                <b>AI gợi ý:</b> {incident.ai.hint ?? incident.ai.note}
              </p>
            )}
          </Card>

          {incident.reports && incident.reports.length > 0 && (
            <Card className="p-3.5 lg:p-5">
              <div className="mb-2 text-[12.5px] font-bold">Kết quả đã báo</div>
              <WorkReports reports={incident.reports} />
            </Card>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-2.5 lg:sticky lg:top-6 lg:flex-none lg:gap-4">
          <Card className="mx-4 p-3.5 lg:mx-0 lg:p-5">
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

          <div className="sticky bottom-0 mt-auto border-t border-line bg-white px-4 pb-6 pt-3 lg:static lg:mt-0 lg:rounded-card lg:border lg:p-4">
            {step === 1 && (
              <Button variant="success" size="lg" className="w-full" onClick={() => transition(incident.id, "ACCEPTED")}>
                Nhận việc
              </Button>
            )}
            {(step === 2 || onHold) && (
              <div className="flex gap-2">
                <Button variant="success" size="lg" className="flex-1" onClick={() => setScanning(true)}>
                  <QrCode className="h-5 w-5" /> {onHold ? "Quét QR để tiếp tục" : "Quét QR xác nhận có mặt"}
                </Button>
                <Link href={`/tech/${incident.id}/complete`} aria-label="Trả việc về điều phối" className={buttonVariants({ variant: "outline", size: "lg", className: "w-[52px] px-0" })}>
                  <Undo2 className="h-5 w-5" aria-hidden />
                </Link>
              </div>
            )}
            {step === 3 && !onHold && (
              <Link href={`/tech/${incident.id}/complete`} className={buttonVariants({ size: "lg", className: "w-full" })}>
                Báo kết quả xử lý
              </Link>
            )}
            {step === 4 && (
              <p className="text-center text-sm font-semibold text-success">
                {incident.status === "RESOLVED" ? "Người báo đã xác nhận hoàn thành" : "Đã gửi kết quả · chờ người báo xác nhận"}
              </p>
            )}
          </div>
        </div>
      </div>
      {scanning && <CheckInSheet id={incident.id} roomCode={incident.roomCode} onClose={() => setScanning(false)} />}
    </MobileShell>
  );
}
