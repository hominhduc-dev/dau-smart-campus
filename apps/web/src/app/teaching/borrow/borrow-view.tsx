"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { CheckCircle2, Info, Minus, Plus } from "lucide-react";
import { MobileShell, PageHeader, TabBar } from "@/components/mobile/shell";
import { Button } from "@/components/ui/button";
import { Card, Input, Label, SectionTitle } from "@/components/ui/primitives";
import { apiMode } from "@/lib/api";
import { campusApi } from "@/lib/campus-api";
import { cn } from "@/lib/cn";
import { BORROW_DEVICES } from "@/lib/future-data";

/** Giới hạn mỗi loại khi chưa có số tồn kho thật */
const MAX_PER_ITEM = 5;

export function BorrowView() {
  // Chế độ API: chưa có kho thiết bị trên máy chủ (ngoài phạm vi, D07) – không điền sẵn phòng, giờ, số lượng và không hiện tồn kho giả;
  // Phòng Thiết bị xác nhận số lượng khi duyệt phiếu POST /campus/loans
  const [room, setRoom] = useState(apiMode ? "" : "P.302 – Workshop thiết kế");
  const [from, setFrom] = useState(apiMode ? "" : "13:45 · 07/12");
  const [to, setTo] = useState(apiMode ? "" : "16:45 · 07/12");
  const [qty, setQty] = useState<Record<string, number>>(
    () => Object.fromEntries(BORROW_DEVICES.map((d) => [d.id, apiMode ? 0 : d.initialQty])),
  );
  const maxOf = (d: (typeof BORROW_DEVICES)[number]) => (apiMode ? MAX_PER_ITEM : d.avail);
  const [sent, setSent] = useState(false);

  const change = (id: string, delta: number, max: number) => {
    setSent(false);
    setQty((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(max, (prev[id] ?? 0) + delta)),
    }));
  };

  const selected = BORROW_DEVICES.filter((d) => (qty[d.id] ?? 0) > 0);
  const missingInfo = !room.trim() || !from.trim() || !to.trim();
  const totalCount = selected.reduce((acc, d) => acc + (qty[d.id] ?? 0), 0);
  const loanMut = useMutation({
    mutationFn: () =>
      campusApi.createLoan({
        room,
        receiveAt: from,
        returnAt: to,
        items: selected.map((d) => ({ name: d.name, qty: qty[d.id] ?? 0 })),
      }),
    onSuccess: () => setSent(true),
  });
  const submitLoan = () => {
    if (apiMode) loanMut.mutate();
    else setSent(true);
  };

  return (
    <MobileShell
      nav={<TabBar active="home" />}
      web={{
        active: "utilities",
        title: "Mượn thiết bị",
        sub: "Nhận và trả tại Phòng Thiết bị, tầng 1 · giảng viên được duyệt ưu tiên",
        back: "/teaching",
        backLabel: "Tiện ích giảng dạy",
      }}
    >
      <PageHeader title="Mượn thiết bị" back="/teaching" />

      <div className="flex flex-1 flex-col gap-4 p-4 lg:grid lg:grid-cols-[1.5fr_1fr] lg:items-start lg:gap-6 lg:p-0">
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3 p-4 lg:hidden">
            <div>
              <Label htmlFor="borrow-room-m">Dùng tại phòng</Label>
              <Input id="borrow-room-m" value={room} onChange={(e) => setRoom(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <Label htmlFor="borrow-from-m">Nhận lúc</Label>
                <Input id="borrow-from-m" value={from} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="borrow-to-m">Trả lúc</Label>
                <Input id="borrow-to-m" value={to} onChange={(e) => setTo(e.target.value)} />
              </div>
            </div>
          </Card>

          <section>
            <div className="lg:hidden">
              <SectionTitle>Thiết bị sẵn có</SectionTitle>
            </div>
            <Card className="overflow-hidden p-0">
              <div className="hidden grid-cols-[1.8fr_0.7fr_1.1fr_auto] gap-3 border-b border-line bg-canvas/60 px-4 py-2.5 text-xs font-semibold text-muted lg:grid">
                <span>Thiết bị</span>
                <span>Sẵn có</span>
                <span>Tình trạng</span>
                <span className="text-right">Số lượng mượn</span>
              </div>
              <div className="divide-y divide-[#eef1f4]">
                {BORROW_DEVICES.map((d) => {
                  const count = qty[d.id] ?? 0;
                  return (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-3 px-4 py-3.5 lg:grid lg:grid-cols-[1.8fr_0.7fr_1.1fr_auto]"
                    >
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-semibold">{d.name}</div>
                        <div className={cn("mt-0.5 text-xs lg:hidden", apiMode ? "text-muted" : d.avail > 0 ? "text-success" : "text-danger")}>
                          {apiMode ? "Số lượng xác nhận khi duyệt" : `Còn ${d.avail}/${d.total} trong kho`}
                        </div>
                      </div>
                      <div className={cn("hidden text-[13px] font-semibold tabular-nums lg:block", apiMode ? "text-muted" : d.avail > 0 ? "text-success" : "text-danger")}>
                        {apiMode ? "—" : `${d.avail}/${d.total}`}
                      </div>
                      <div className="hidden text-[13px] text-muted lg:block">{apiMode ? "Xác nhận khi duyệt" : d.status}</div>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          aria-label={`Giảm số lượng ${d.name}`}
                          disabled={count === 0}
                          onClick={() => change(d.id, -1, maxOf(d))}
                          className="flex h-11 w-11 items-center justify-center rounded-control border border-line bg-canvas text-ink disabled:opacity-40"
                        >
                          <Minus className="h-4 w-4" aria-hidden />
                        </button>
                        <span className="w-5 text-center text-sm font-bold tabular-nums">{count}</span>
                        <button
                          type="button"
                          aria-label={`Tăng số lượng ${d.name}`}
                          disabled={count >= maxOf(d)}
                          onClick={() => change(d.id, 1, maxOf(d))}
                          className="flex h-11 w-11 items-center justify-center rounded-control bg-violet-soft text-violet disabled:opacity-40"
                        >
                          <Plus className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </section>

          <div className="flex items-start gap-2.5 rounded-card bg-violet-soft p-3.5 text-xs leading-relaxed text-violet lg:hidden">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>
              Giảng viên được duyệt ưu tiên. Thiết bị có mã QR, quét khi nhận và khi trả để hệ thống ghi nhận tình trạng.
            </span>
          </div>
        </div>

        <Card className="hidden flex-col gap-3.5 p-5 lg:flex">
          <h2 className="text-[15px] font-bold">Thông tin mượn</h2>
          <div>
            <Label htmlFor="borrow-room-d">Dùng tại phòng</Label>
            <Input id="borrow-room-d" value={room} onChange={(e) => setRoom(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <Label htmlFor="borrow-from-d">Nhận lúc</Label>
              <Input id="borrow-from-d" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="borrow-to-d">Trả lúc</Label>
              <Input id="borrow-to-d" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </div>
          <div className="rounded-control bg-canvas px-3 py-2.5 text-[12.5px] text-ink">
            {selected.length > 0
              ? selected.map((d) => `${qty[d.id]} × ${d.name}`).join(", ")
              : "Chưa chọn thiết bị nào."}
          </div>
          <p className="text-xs leading-relaxed text-muted">
            Quét QR trên thiết bị khi nhận và khi trả để hệ thống ghi nhận tình trạng.
          </p>
          {sent ? (
            <div className="flex items-center justify-center gap-2 rounded-control bg-success-soft py-3 text-sm font-semibold text-success-ink">
              <CheckCircle2 className="h-4 w-4" aria-hidden />
              Đã gửi yêu cầu mượn {totalCount} thiết bị
            </div>
          ) : (
            <Button
              size="lg"
              disabled={totalCount === 0 || missingInfo || loanMut.isPending}
              onClick={submitLoan}
              className="w-full bg-violet hover:bg-violet/90"
            >
              Gửi yêu cầu mượn
            </Button>
          )}
        </Card>
      </div>

      <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-line bg-white px-4 pb-6 pt-3 lg:hidden">
        <div className="text-xs text-muted">
          <b className="text-ink">{totalCount} thiết bị</b> · nhận tại Phòng Thiết bị, tầng 1
        </div>
        {sent ? (
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            Đã gửi
          </span>
        ) : (
          <Button
            size="lg"
            disabled={totalCount === 0 || missingInfo || loanMut.isPending}
            onClick={submitLoan}
            className="bg-violet hover:bg-violet/90"
          >
            Gửi yêu cầu
          </Button>
        )}
      </div>
    </MobileShell>
  );
}
