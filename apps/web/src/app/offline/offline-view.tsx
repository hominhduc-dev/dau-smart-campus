"use client";

import Link from "next/link";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { Button } from "@/components/ui/button";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { useApp } from "@/lib/store";

export function OfflineView() {
  const queue = useApp((s) => s.queue);
  const online = useApp((s) => s.online);
  const setOnline = useApp((s) => s.setOnline);

  return (
    <MobileShell>
      <PageHeader back="/home" title="Hàng đợi gửi báo cáo" subtitle={online ? "Đang trực tuyến" : "Đang ngoại tuyến"} />
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        {queue.length === 0 && <EmptyState title="Hàng đợi trống" hint="Báo cáo tạo khi mất mạng sẽ nằm ở đây cho tới khi gửi được." />}
        {queue.map((q) => (
          <Card key={q.idempotencyKey} className="p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted">
                {q.roomCode} · {q.createdAt}
              </span>
              {q.sentAs ? <Badge tone="success">Đã gửi</Badge> : <Badge tone="warn">Chờ gửi</Badge>}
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
            <div className="mt-1 font-mono text-[11px] text-muted">Idempotency-Key: {q.idempotencyKey}</div>
          </Card>
        ))}

        <Card className="bg-[#f8fafc] p-3.5">
          <div className="mb-2 text-[12.5px] font-bold">Cách hệ thống đảm bảo không mất báo cáo</div>
          <ol className="list-decimal pl-4 text-[12.5px] leading-relaxed text-[#334155]">
            <li>Báo cáo và ảnh được lưu vào IndexedDB trên điện thoại.</li>
            <li>Mỗi báo cáo mang một Idempotency-Key riêng.</li>
            <li>Có mạng lại, Service Worker tự gửi (Background Sync).</li>
            <li>Máy chủ dùng khoá này để bỏ qua bản gửi trùng.</li>
          </ol>
        </Card>
      </div>
      <div className="sticky bottom-0 flex flex-col gap-2 border-t border-line bg-white px-4 pb-6 pt-3">
        <Button variant={online ? "outline" : "primary"} size="lg" onClick={() => setOnline(!online)}>
          {online ? "Mô phỏng mất mạng" : "Mô phỏng có mạng trở lại"}
        </Button>
        <p className="text-center text-[11.5px] text-muted">Nút mô phỏng dùng khi demo trước hội đồng</p>
      </div>
    </MobileShell>
  );
}
