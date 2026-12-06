"use client";

import Link from "next/link";
import { ChevronLeft, Trash2, Wifi, WifiOff } from "lucide-react";
import { MobileShell } from "@/components/mobile/shell";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { useApp } from "@/lib/store";

/** Hàng đợi gửi báo cáo khi mất mạng (OfflineQueue.dc.html) */
export function OfflineView() {
  const queue = useApp((s) => s.queue);
  const online = useApp((s) => s.online);
  const setOnline = useApp((s) => s.setOnline);
  const discardQueued = useApp((s) => s.discardQueued);
  const sent = queue.filter((q) => q.sentAs).length;
  const failed = queue.filter((q) => !q.sentAs && q.failed).length;

  return (
    <MobileShell banner={false} web={{ active: "offline", title: "Hàng đợi gửi báo cáo", sub: "Báo cáo tạo khi mất mạng được lưu trên máy và tự gửi lại khi có mạng." }}>
      {online ? (
        <div role="status" className="flex items-center gap-2.5 bg-success px-4 py-3 lg:rounded-card text-[13px] text-white">
          <Wifi className="h-[18px] w-[18px] shrink-0" aria-hidden />
          <span className="flex-1">
            <b>Đã có mạng</b> · {sent > 0 ? `Đã gửi ${sent} báo cáo trong hàng đợi` : "Báo cáo mới được gửi ngay"}
            {failed > 0 && ` · ${failed} báo cáo không gửi được`}
          </span>
        </div>
      ) : (
        <div role="status" className="flex items-center gap-2.5 bg-[#334155] px-4 py-3 lg:rounded-card text-[13px] text-white">
          <WifiOff className="h-[18px] w-[18px] shrink-0" aria-hidden />
          <span className="flex-1">
            <b>Đang ngoại tuyến</b> · Báo cáo được lưu trên máy và tự gửi khi có mạng
          </span>
        </div>
      )}

      <div className="flex items-center gap-2 px-4 pb-1 pt-3 lg:hidden">
        <Link href="/home" aria-label="Quay lại" className="flex h-11 w-11 items-center justify-center rounded-control hover:bg-white">
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </Link>
        <h1 className="text-lg font-bold">Hàng đợi gửi báo cáo</h1>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 px-4 py-2 lg:grid lg:flex-none lg:grid-cols-2 lg:content-start lg:gap-4 lg:px-0 lg:py-5">
        {queue.length === 0 && <EmptyState title="Hàng đợi trống" hint="Báo cáo tạo khi mất mạng sẽ nằm ở đây cho tới khi gửi được." />}
        {queue.map((q) => (
          <div key={q.idempotencyKey} className="rounded-card border border-line bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted">
                {q.roomCode} · {q.createdAt}
              </span>
              {q.sentAs ? (
                <Badge tone="success">Đã gửi</Badge>
              ) : q.failed ? (
                <Badge tone="danger">Không gửi được</Badge>
              ) : (
                <Badge tone="warn">Chờ gửi</Badge>
              )}
            </div>
            <div className="mt-1 text-[14.5px] font-semibold">{q.title}</div>
            <div className="mt-1 text-xs text-muted">
              {q.photos} ảnh · {q.sizeMb.toString().replace(".", ",")} MB ·{" "}
              {q.sentAs ? (
                <Link href={`/incidents/${q.sentAs}`} className="font-semibold text-brand">
                  đã tạo #{q.sentAs}
                </Link>
              ) : (
                "lưu trên máy"
              )}
            </div>
            {!q.sentAs && q.failed && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-line pt-2.5">
                {/* Server từ chối hẳn (D33): gửi lại cũng không khác – người dùng xem lý do rồi báo lại nếu cần */}
                <p className="min-w-0 flex-1 text-xs text-danger-strong">Máy chủ từ chối: {q.failed}</p>
                <button
                  type="button"
                  onClick={() => discardQueued(q.idempotencyKey)}
                  className="flex h-11 items-center gap-1.5 rounded-control border border-line-strong bg-white px-3 text-[13px] font-semibold"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                  Xoá khỏi hàng đợi
                </button>
              </div>
            )}
          </div>
        ))}

        <div className="rounded-card border border-line bg-[#f8fafc] p-3.5 lg:col-start-2 lg:row-span-6 lg:row-start-1 lg:self-start">
          <div className="mb-2 text-[12.5px] font-bold">Cách hệ thống đảm bảo không mất báo cáo</div>
          <ol className="list-decimal pl-[18px] text-[12.5px] leading-[1.55] text-[#334155]">
            <li>Báo cáo và ảnh được lưu vào IndexedDB trên điện thoại.</li>
            <li>Mỗi báo cáo có một mã idempotency riêng.</li>
            <li>Khi có mạng, Service Worker tự gửi lại (Background Sync).</li>
            <li>Máy chủ dùng mã idempotency để bỏ qua bản gửi trùng.</li>
          </ol>
        </div>
      </div>

      <div className="sticky bottom-0 mt-auto flex flex-col gap-2 border-t border-line bg-white px-4 pb-6 pt-3 lg:static lg:mt-0 lg:w-[360px] lg:rounded-card lg:border lg:p-4">
        <button
          type="button"
          onClick={() => setOnline(!online)}
          className={online ? "h-12 rounded-[14px] border border-line-strong bg-white text-sm font-semibold" : "h-12 rounded-[14px] bg-brand text-sm font-semibold text-white"}
        >
          {online ? "Mô phỏng mất mạng" : "Mô phỏng có mạng trở lại"}
        </button>
        <div className="text-center text-[11.5px] text-muted">Nút mô phỏng dùng khi demo trước hội đồng</div>
      </div>
    </MobileShell>
  );
}
