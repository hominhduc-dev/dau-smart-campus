"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { MobileShell, PageHeader, TabBar } from "@/components/mobile/shell";
import { Button } from "@/components/ui/button";
import { Card, Input, Label, Switch, Textarea } from "@/components/ui/primitives";
import { apiMode, createEvent } from "@/lib/api";
import { cn } from "@/lib/cn";

const AUDIENCE = ["Lớp 23KT2", "Khoa Kiến trúc", "Toàn trường"] as const;

export function NewEventView() {
  const qc = useQueryClient();
  const [title, setTitle] = useState("Seminar: Vật liệu tái chế trong kiến trúc");
  const [date, setDate] = useState("2026-12-17");
  const [time, setTime] = useState("09:00 – 11:00");
  const [place, setPlace] = useState("Hội trường P.101 (120 chỗ)");
  const [desc, setDesc] = useState("Giới thiệu các vật liệu tái chế đang dùng trong công trình tại Việt Nam, kèm phần thảo luận nhóm.");
  const [scope, setScope] = useState<(typeof AUDIENCE)[number]>("Khoa Kiến trúc");
  const [openReg, setOpenReg] = useState(true);
  const [qrCheckin, setQrCheckin] = useState(true);
  const [pushNotice, setPushNotice] = useState(false);
  const [status, setStatus] = useState<"idle" | "draft" | "published">("idle");
  const createMut = useMutation({
    mutationFn: () =>
      createEvent(
        {
          type: "Hội thảo",
          org: scope,
          title: title.trim(),
          eventDate: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "2026-12-17",
          timeLabel: time,
          place,
          capacity: 120,
          description: desc,
        },
        crypto.randomUUID(),
      ),
    onSuccess: () => {
      setStatus("published");
      void qc.invalidateQueries({ queryKey: ["events"] });
    },
  });
  const publishEvent = () => {
    if (apiMode) createMut.mutate();
    else setStatus("published");
  };

  return (
    <MobileShell
      nav={<TabBar active="home" />}
      web={{
        active: "utilities",
        title: "Tạo sự kiện",
        sub: "Seminar, workshop cho lớp hoặc khoa",
        back: "/teaching",
        backLabel: "Tiện ích giảng dạy",
      }}
    >
      <PageHeader title="Tạo sự kiện" back="/teaching" />

      <div className="flex flex-1 flex-col gap-3.5 p-4 lg:grid lg:grid-cols-[1.5fr_1fr] lg:items-start lg:gap-6 lg:p-0">
        <div className="flex flex-col gap-3.5">
          <Card className="flex flex-col gap-3.5 p-4 lg:p-5">
            <div>
              <Label htmlFor="ev-title">Tên sự kiện</Label>
              <Input id="ev-title" value={title} onChange={(e) => { setTitle(e.target.value); setStatus("idle"); }} />
            </div>
            <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
              <div>
                <Label htmlFor="ev-date">Ngày</Label>
                <Input id="ev-date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="ev-time">Giờ</Label>
                <Input id="ev-time" value={time} onChange={(e) => setTime(e.target.value)} />
              </div>
              <div className="col-span-2 lg:col-span-1">
                <Label htmlFor="ev-place">Địa điểm</Label>
                <Input id="ev-place" value={place} onChange={(e) => setPlace(e.target.value)} />
              </div>
            </div>
            <p className="text-xs font-medium text-success">Phòng trống, âm thanh và máy chiếu đang hoạt động tốt</p>
            <div>
              <Label htmlFor="ev-desc">Mô tả</Label>
              <Textarea id="ev-desc" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} />
            </div>
          </Card>

          <Card className="p-4 lg:p-5">
            <div className="mb-2.5 text-[13.5px] font-semibold">Ai được tham gia</div>
            <div className="flex flex-wrap gap-2">
              {AUDIENCE.map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={scope === a}
                  onClick={() => setScope(a)}
                  className={cn(
                    "min-h-11 rounded-full px-4 text-[13px] font-semibold",
                    scope === a ? "bg-violet text-white" : "border border-line bg-white text-ink",
                  )}
                >
                  {a}
                </button>
              ))}
            </div>
          </Card>

          <Card className="divide-y divide-[#eef1f4] px-4 py-1 lg:px-5">
            <div className="flex min-h-[60px] items-center justify-between gap-3 py-2">
              <div>
                <div className="text-[13.5px] font-semibold">Mở đăng ký</div>
                <div className="text-xs text-muted">Giới hạn theo sức chứa phòng</div>
              </div>
              <Switch checked={openReg} onChange={setOpenReg} label="Mở đăng ký" />
            </div>
            <div className="flex min-h-[60px] items-center justify-between gap-3 py-2">
              <div>
                <div className="text-[13.5px] font-semibold">Check-in bằng QR</div>
                <div className="text-xs text-muted">Tính vào điểm rèn luyện</div>
              </div>
              <Switch checked={qrCheckin} onChange={setQrCheckin} label="Check-in bằng QR" />
            </div>
            <div className="flex min-h-[60px] items-center justify-between gap-3 py-2">
              <div>
                <div className="text-[13.5px] font-semibold">Gửi thông báo đẩy</div>
                <div className="text-xs text-muted">Gửi cho người trong phạm vi đã chọn</div>
              </div>
              <Switch checked={pushNotice} onChange={setPushNotice} label="Gửi thông báo đẩy" />
            </div>

            <div className="hidden items-center justify-end gap-2.5 py-4 lg:flex">
              <Button variant="outline" onClick={() => setStatus("draft")}>
                Lưu nháp
              </Button>
              <Button className="bg-violet hover:bg-violet/90" disabled={createMut.isPending} onClick={publishEvent}>
                Đăng sự kiện
              </Button>
            </div>
          </Card>

          {status !== "idle" && (
            <div className="flex items-center gap-2 rounded-card bg-success-soft px-4 py-3 text-sm font-semibold text-success-ink">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
              {status === "draft" ? "Đã lưu bản nháp sự kiện." : "Đã đăng sự kiện và cập nhật lên danh sách sự kiện."}
            </div>
          )}
        </div>

        <aside className="hidden flex-col gap-3 lg:flex">
          <div className="text-[13px] font-semibold text-muted">Xem trước thẻ sự kiện</div>
          <Card className="flex items-center gap-3.5 p-4">
            <div className="flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-control bg-violet text-white">
              <span className="text-[10px] font-semibold">TH 12</span>
              <span className="text-lg font-bold leading-tight">17</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-bold uppercase text-violet">Hội thảo · {scope}</div>
              <div className="mt-0.5 truncate text-[14px] font-bold">{title || "Tên sự kiện"}</div>
              <div className="mt-0.5 truncate text-xs text-muted">
                {time.split("–")[0]?.trim()} · {place.split("(")[0]?.trim()}
              </div>
            </div>
          </Card>
          <div className="rounded-card bg-violet-soft p-3.5 text-xs leading-relaxed text-violet">
            Sự kiện cấp lớp và khoa được đăng ngay, admin vẫn xem được trong mục Quản lý sự kiện.
          </div>
        </aside>
      </div>

      <div className="sticky bottom-0 flex gap-2.5 border-t border-line bg-white px-4 pb-6 pt-3 lg:hidden">
        <Button variant="outline" size="lg" className="flex-1" onClick={() => setStatus("draft")}>
          Lưu nháp
        </Button>
        <Button size="lg" className="flex-1 bg-violet hover:bg-violet/90" disabled={createMut.isPending} onClick={publishEvent}>
          Đăng sự kiện
        </Button>
      </div>
    </MobileShell>
  );
}
