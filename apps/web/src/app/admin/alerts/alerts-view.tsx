"use client";

import Link from "next/link";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { AdminShell, Panel } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { Badge, Input, Label, Textarea } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { EMERGENCY } from "@/lib/mock-data";

const TYPES = ["Toàn trường", "Theo khoa", "Theo lớp", "Theo khu vực", "Cá nhân", "Khẩn cấp"] as const;
type AlertType = (typeof TYPES)[number];

const AREAS = [
  "Xưởng điêu khắc 1 & 2 · Tầng 1 (≈ 240 người)",
  "Khối nhà số 2 · toàn bộ (≈ 1.240 người)",
  "Toà nhà chính · toàn bộ 8 tầng (≈ 6.480 người)",
];
const LEVELS = ["Nghiêm trọng – sơ tán", "Cảnh báo", "Thông tin"];
const CHANNELS = ["Push (FCM)", "Realtime trong ứng dụng", "Email", "Yêu cầu xác nhận an toàn"] as const;

const HISTORY = [
  { k: "KHU VỰC", tone: "warn" as const, t: "Tạm ngắt điện khối nhà số 1, tầng 2–3", meta: "Hôm nay 08:00 · 860 người · 92% đã xem" },
  { k: "LỚP", tone: "violet" as const, t: "Workshop đổi sang phòng P.308", meta: "Hôm nay 14:25 · 42 người · tự động từ sự cố" },
  { k: "KHOA", tone: "success" as const, t: "Lịch bảo vệ đồ án đợt 1", meta: "Hôm qua · 1.120 người" },
  { k: "TOÀN TRƯỜNG", tone: "neutral" as const, t: "Lịch nghỉ Tết Dương lịch 2027", meta: "Hôm qua · 6.480 người" },
];

const selectCls = "h-11 w-full rounded-control border border-line-strong bg-white px-3 text-[13.5px]";

export function AlertsView() {
  const [type, setType] = useState<AlertType>("Khẩn cấp");
  const [title, setTitle] = useState(EMERGENCY.title);
  const [body, setBody] = useState(EMERGENCY.steps.join(" "));
  const [channels, setChannels] = useState<Record<string, boolean>>({ "Push (FCM)": true, "Realtime trong ứng dụng": true, Email: true, "Yêu cầu xác nhận an toàn": true });
  const [sent, setSent] = useState(false);
  const emergency = type === "Khẩn cấp";

  return (
    <AdminShell
      active="alerts"
      title="Thông báo & cảnh báo khẩn"
      subtitle="Gửi theo đối tượng và khu vực · Cảnh báo an toàn luôn cần người có thẩm quyền xác nhận"
    >
      <div className="flex flex-wrap items-start gap-4">
        <Panel className="flex flex-[3_1_520px] flex-col gap-4">
          <div>
            <span className="mb-2 block text-[12.5px] font-semibold text-[#334155]">Loại thông báo</span>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => {
                const on = t === type;
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setType(t)}
                    className={cn(
                      "h-9 rounded-full border px-3.5 text-[13px] font-medium",
                      on ? (t === "Khẩn cấp" ? "border-danger bg-danger text-white" : "border-ink bg-ink text-white") : "border-line-strong bg-white",
                    )}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="flex-[1_1_220px]">
              <Label htmlFor="area">Khu vực nhận</Label>
              <select id="area" className={selectCls}>
                {AREAS.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </div>
            <div className="flex-[1_1_200px]">
              <Label htmlFor="lv">Mức độ</Label>
              <select id="lv" className={selectCls}>
                {LEVELS.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <Label htmlFor="tt">Tiêu đề</Label>
            <Input id="tt" value={title} onChange={(e) => setTitle(e.target.value)} className="h-11 text-[13.5px]" />
          </div>
          <div>
            <Label htmlFor="ct">Nội dung hướng dẫn</Label>
            <Textarea id="ct" rows={3} value={body} onChange={(e) => setBody(e.target.value)} />
          </div>
          <fieldset className="flex flex-wrap gap-x-5 gap-y-1">
            <legend className="sr-only">Kênh gửi</legend>
            {CHANNELS.map((c) => (
              <label key={c} className="flex min-h-9 items-center gap-2 text-[13px]">
                <input
                  type="checkbox"
                  checked={channels[c]}
                  onChange={(e) => setChannels({ ...channels, [c]: e.target.checked })}
                  className="h-[18px] w-[18px] accent-brand"
                />
                {c}
              </label>
            ))}
          </fieldset>

          {emergency && (
            <div className="flex items-start gap-3 rounded-control border border-violet/20 bg-violet-soft p-3.5">
              <Sparkles size={20} className="mt-px shrink-0 text-violet" aria-hidden />
              <p className="text-[13px] leading-relaxed">
                <b>AI phân tích báo cáo #SC-0130:</b> nguy cơ cháy, mức <b>Nghiêm trọng</b> (độ tin cậy 0,87) dựa trên mô tả “có khói” và 3 báo
                cáo cùng khu trong 4 phút. AI chỉ đề xuất — người có thẩm quyền quyết định phát sơ tán.
              </p>
            </div>
          )}

          {!sent ? (
            <div className="flex flex-wrap gap-2.5">
              <Button variant={emergency ? "danger" : "primary"} size="lg" className="flex-[2_1_220px]" onClick={() => setSent(true)}>
                {emergency ? "Tôi xác nhận & phát cảnh báo" : "Gửi thông báo"}
              </Button>
              <Button variant="outline" size="lg" className="flex-[1_1_140px]">
                Lưu nháp
              </Button>
            </div>
          ) : (
            <div role="status" className="flex flex-wrap gap-5 rounded-control bg-ink p-4 text-white">
              <div className="basis-full text-[13px] text-[#b8c2d3]">Đã phát lúc {EMERGENCY.at} bởi {EMERGENCY.confirmedBy} · theo dõi realtime</div>
              {[
                ["1.240", "Đã gửi", ""],
                ["1.108", "Đã xem", ""],
                ["612", "Báo an toàn", "text-[#86efac]"],
                ["3", "Cần hỗ trợ", "text-[#fca5a5]"],
              ].map(([v, l, c]) => (
                <div key={l}>
                  <div className={cn("text-2xl font-bold tabular-nums", c)}>{v}</div>
                  <div className="text-xs text-[#b8c2d3]">{l}</div>
                </div>
              ))}
              <button type="button" onClick={() => setSent(false)} className="ml-auto self-end text-xs text-[#b8c2d3] underline">
                Soạn thông báo mới
              </button>
            </div>
          )}
        </Panel>

        <aside className="flex min-w-0 flex-[2_1_300px] flex-col gap-4">
          <Panel title="Xem trước trên điện thoại">
            <div className="rounded-[22px] bg-ink p-3.5">
              <div className={cn("rounded-[14px] p-3 text-white", emergency ? "bg-danger-strong" : "bg-[#1e293b]")}>
                <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-wider">
                  <span className="flex h-[18px] w-[18px] items-center justify-center rounded-[5px] bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/dau-logo.png" alt="" width={14} height={14} className="h-3.5 w-3.5 object-contain" />
                  </span>
                  DAU SMART CAMPUS · {emergency ? "KHẨN CẤP" : type.toUpperCase()}
                </div>
                <div className="mt-1 text-[13.5px] font-bold leading-snug">{title || "Tiêu đề thông báo"}</div>
                <div className="mt-1 line-clamp-2 text-xs text-[#fecaca]">{body}</div>
              </div>
            </div>
            <Link href="/emergency" className="mt-2.5 inline-block text-[12.5px] font-semibold text-brand">
              Xem màn hình cảnh báo trên PWA
            </Link>
          </Panel>
          <Panel title="Đã gửi gần đây">
            <ul className="flex flex-col">
              {HISTORY.map((h) => (
                <li key={h.t} className="flex items-start gap-2.5 border-b border-[#eef1f4] py-2.5 first:pt-0 last:border-0 last:pb-0">
                  <Badge tone={h.tone} pill={false} className="px-1.5 py-0.5 text-[10.5px]">
                    {h.k}
                  </Badge>
                  <div className="flex-1 text-[13px]">
                    {h.t}
                    <div className="text-[11.5px] text-muted">{h.meta}</div>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </aside>
      </div>
    </AdminShell>
  );
}
