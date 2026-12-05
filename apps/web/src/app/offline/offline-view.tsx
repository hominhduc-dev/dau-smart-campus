"use client";

import Link from "next/link";
import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { Button } from "@/components/ui/button";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { postReport } from "@/lib/offline-queue";
import { useApp } from "@/lib/store";

export function OfflineView() {
  const queue = useApp((s) => s.queue);
  const online = useApp((s) => s.online);
  const setOnline = useApp((s) => s.setOnline);
  const flushQueue = useApp((s) => s.flushQueue);
  const pending = queue.filter((q) => !q.sentAs).length;
  const [replay, setReplay] = useState<Record<string, string>>({});

  /** Demo RQ1: gửi lại đúng báo cáo đã gửi – server phải trả về bản cũ, không tạo sự cố mới */
  const resend = async (key: string) => {
    const q = queue.find((x) => x.idempotencyKey === key);
    if (!q) return;
    try {
      const r = await postReport(q);
      setReplay((m) => ({ ...m, [key]: r.duplicate ? `Máy chủ nhận ra bản trùng, trả lại #${r.id}, không tạo sự cố mới` : `Máy chủ tạo mới #${r.id}` }));
    } catch {
      setReplay((m) => ({ ...m, [key]: "Không gửi được – đang mất mạng" }));
    }
  };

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
            <div className="mt-1 break-all font-mono text-[11px] text-muted">Idempotency-Key: {q.idempotencyKey}</div>
            {q.sentAs && online && (
              <button type="button" onClick={() => resend(q.idempotencyKey)} className="mt-2 flex min-h-9 items-center gap-1.5 text-xs font-semibold text-brand">
                <RotateCcw size={14} aria-hidden />
                Thử gửi lại báo cáo này
              </button>
            )}
            {replay[q.idempotencyKey] && (
              <p role="status" className="mt-1 rounded-lg bg-success-soft px-2.5 py-1.5 text-xs text-success-ink">
                {replay[q.idempotencyKey]}
              </p>
            )}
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
        {online && pending > 0 && (
          <Button size="lg" onClick={() => void flushQueue()}>
            Gửi lại {pending} báo cáo ngay
          </Button>
        )}
        <Button variant={online ? "outline" : "primary"} size="lg" onClick={() => setOnline(!online)}>
          {online ? "Mô phỏng mất mạng" : "Mô phỏng có mạng trở lại"}
        </Button>
        <p className="text-center text-[11.5px] text-muted">Nút mô phỏng dùng khi demo. Tắt mạng thật (chế độ máy bay) cũng hoạt động tương tự.</p>
      </div>
    </MobileShell>
  );
}
