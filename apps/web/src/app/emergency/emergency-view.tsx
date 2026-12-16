"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AlertTriangle, Check, ChevronDown, Map as MapIcon, Phone } from "lucide-react";
import { useEmergencyLock } from "@/components/emergency-takeover";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { EmptyState } from "@/components/ui/primitives";
import { homeOf } from "@/lib/api";
import { useApp } from "@/lib/store";

export function EmergencyView() {
  const router = useRouter();
  const ack = useApp((s) => s.emergencyAck);
  const ackEmergency = useApp((s) => s.ackEmergency);
  const seenEmergency = useApp((s) => s.seenEmergency);
  const EMERGENCY = useApp((s) => s.emergency);
  // Chế độ API: mở màn này = đã xem cảnh báo (Phòng Quản trị thấy số "Đã xem" tăng)
  const active = useApp((s) => s.emergencyActive);
  // Quản lý mở màn này để xem trước (từ trang Phát thông báo) → quay về khu Quản trị, không lạc sang PWA SV
  const role = useApp((s) => s.role);
  const manager = role === "MANAGER";
  const back = manager ? "/admin/alerts" : "/notifications";
  const backLabel = manager ? "Thông báo & cảnh báo khẩn" : "Thông báo";
  const [savingSafe, setSavingSafe] = useState(false);
  // Chưa báo an toàn: không có nút thu nhỏ, mọi trang khác bị khoá (D44)
  const locked = useEmergencyLock();
  useEffect(() => {
    if (active) seenEmergency();
  }, [active, seenEmergency, EMERGENCY.id]);

  const onSafe = async () => {
    if (savingSafe) return;
    setSavingSafe(true);
    try {
      await ackEmergency("safe");
      router.replace(manager ? "/admin/alerts" : homeOf(role));
    } finally {
      setSavingSafe(false);
    }
  };

  // Chế độ API: không có cảnh báo đang hiệu lực (hoặc đã kết thúc) thì không hiện nội dung cũ / giả lập
  if (!active)
    return (
      <MobileShell web={{ active: "notif", title: "Cảnh báo khẩn cấp", back, backLabel }}>
        <PageHeader back={back} title="Cảnh báo khẩn cấp" />
        <EmptyState title="Không có cảnh báo khẩn đang hiệu lực" hint="Khi Phòng Quản trị phát cảnh báo cho khu vực của bạn, màn này hiện hướng dẫn và nút báo an toàn." />
      </MobileShell>
    );

  return (
    <div className="min-h-dvh bg-[#991b1b]">
      <main role="alertdialog" aria-labelledby="emergency-title" aria-describedby="emergency-desc" className="mx-auto flex min-h-dvh max-w-(--app-w) flex-col px-5 pb-7 pt-5 text-white lg:grid lg:max-w-[1120px] lg:grid-cols-2 lg:content-start lg:gap-x-14 lg:px-10 lg:pt-8">
        <div className="flex items-center justify-between lg:col-span-2">
          {locked ? (
            <span className="text-[12.5px] font-semibold text-[#fecaca]">Bấm “Tôi đã an toàn” để dùng các chức năng khác</span>
          ) : (
            <Link href={back} aria-label={`Thu nhỏ, quay lại ${backLabel.toLowerCase()}`} className="flex h-11 w-11 items-center justify-center rounded-control bg-white/15">
              <ChevronDown className="h-5 w-5" />
            </Link>
          )}
          <span className="rounded-full bg-black/25 px-2.5 py-1 text-xs font-semibold">Cập nhật {EMERGENCY.at}</span>
        </div>

        {/* Từ 1024 px: cột trái là nội dung cảnh báo, cột phải là việc cần làm và nút phản hồi */}
        <div className="contents lg:col-start-1 lg:flex lg:flex-col lg:pt-6">

        <div className="mt-6 flex items-center gap-3.5">
          <div className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-[18px] bg-white text-[#991b1b]">
            <AlertTriangle className="h-8 w-8" strokeWidth={2.2} />
          </div>
          <div className="text-[13px] font-extrabold tracking-[.08em]">
            CẢNH BÁO KHẨN CẤP
            <div className="mt-0.5 text-xs font-medium tracking-normal text-[#fecaca]">Khu vực: {EMERGENCY.zone}</div>
          </div>
        </div>
        <h1 id="emergency-title" className="mt-4 text-[28px] font-extrabold leading-tight lg:text-[40px]">{EMERGENCY.title}</h1>
        <p id="emergency-desc" className="mt-2.5 text-[12.5px] text-[#fecaca]">
          Đã xác nhận bởi {EMERGENCY.confirmedBy} lúc {EMERGENCY.at} · Đội PCCC nội bộ đang xử lý
        </p>
        </div>

        <div className="contents lg:col-start-2 lg:row-start-2 lg:flex lg:flex-col lg:pt-6">
        <ol className="mt-5 flex flex-col gap-3 rounded-[18px] bg-black/20 p-4">
          {EMERGENCY.steps.map((s, i) => (
            <li key={s} className="flex items-start gap-3 text-sm leading-relaxed">
              <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-white text-[13px] font-bold text-[#991b1b]">{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>

        <Link href="/map" className="mt-3 flex min-h-11 items-center gap-2 text-[13.5px] font-semibold">
          <MapIcon className="h-[18px] w-[18px]" /> Xem lối thoát trên sơ đồ toà nhà
        </Link>

        <div className="mt-auto flex flex-col gap-2.5 pt-6 lg:mt-4">
          {ack === "help" && (
            <div role="status" className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-warn-soft px-3 py-2 text-center text-[13.5px] font-bold text-accent-ink">
              <Check className="h-5 w-5 shrink-0" strokeWidth={2.4} />
              Đã gửi yêu cầu hỗ trợ – đội PCCC sẽ liên hệ
            </div>
          )}
          {ack !== "safe" ? (
            // Sau "Tôi cần hỗ trợ" vẫn phải báo an toàn khi đã an toàn mới mở khoá ứng dụng
            <button type="button" disabled={savingSafe} onClick={() => void onSafe()} className="h-14 rounded-2xl bg-white text-base font-extrabold text-[#991b1b] disabled:opacity-70">
              {savingSafe ? "Đang gửi…" : "Tôi đã an toàn"}
            </button>
          ) : (
            <div
              role="status"
              className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-success-soft text-[15px] font-bold text-success-ink"
            >
              <Check className="h-5 w-5" strokeWidth={2.4} />
              Đã báo an toàn
            </div>
          )}
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => ackEmergency("help")}
              className="h-[50px] flex-1 rounded-[14px] border-[1.5px] border-white/60 text-sm font-semibold"
            >
              Tôi cần hỗ trợ
            </button>
            <a href="tel:114" className="flex h-[50px] flex-1 items-center justify-center gap-1.5 rounded-[14px] border-[1.5px] border-white/60 text-sm font-semibold">
              <Phone className="h-4 w-4" /> Gọi 114
            </a>
          </div>
        </div>
        </div>
      </main>
    </div>
  );
}
