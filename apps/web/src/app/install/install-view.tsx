"use client";

import { useState, useSyncExternalStore } from "react";
import {
  ArrowDownToLine,
  Bell,
  CircleCheck,
  Compass,
  Download,
  EllipsisVertical,
  MonitorDown,
  Share,
  Smartphone,
  SquarePlus,
  TabletSmartphone,
  WifiOff,
  Zap,
} from "lucide-react";
import { MobileShell, PageHeader, TabBar } from "@/components/mobile/shell";
import { NotifySetup } from "@/components/notify-prompt";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { installState, installStateServer, promptInstall, subscribeInstall } from "@/lib/install-prompt";
import { detectPlatform, detectPlatformServer, subscribeNever, type Platform } from "@/lib/platform";

type Phone = Exclude<Platform, "desktop">;

const BENEFITS = [
  { Icon: Zap, t: "Mở nhanh từ màn hình chính" },
  { Icon: WifiOff, t: "Báo sự cố cả khi mất mạng" },
  { Icon: Bell, t: "Nhận thông báo đẩy" },
];

/** Mẩu giao diện hệ điều hành minh hoạ cho từng bước (không phải ảnh chụp) */
function Mock({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div aria-hidden className={cn("mt-2.5 inline-flex max-w-full items-center gap-2 rounded-[12px] border border-line bg-canvas px-3 py-2 text-[12.5px] text-ink", className)}>
      {children}
    </div>
  );
}

const AppIcon = ({ size = 40 }: { size?: number }) => (
  <span className="flex shrink-0 items-center justify-center rounded-[22%] border border-line bg-white" style={{ width: size, height: size }}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/dau-logo.png" alt="" width={size * 0.72} height={size * 0.72} className="object-contain" style={{ width: size * 0.72, height: size * 0.72 }} />
  </span>
);

const STEPS: Record<Phone, { title: string; desc: string; mock: React.ReactNode }[]> = {
  ios: [
    {
      title: "Mở trang bằng Safari",
      desc: "Đang xem trong Zalo, Messenger hay Facebook? Bấm ⋯ rồi chọn Mở bằng trình duyệt.",
      mock: (
        <Mock>
          <Compass className="h-4 w-4 text-brand" aria-hidden /> Safari
        </Mock>
      ),
    },
    {
      title: "Bấm nút Chia sẻ",
      desc: "Biểu tượng ô vuông có mũi tên hướng lên, ở thanh dưới cùng (trên iPad: góc trên bên phải).",
      mock: (
        <Mock className="px-4">
          <Share className="h-5 w-5 text-brand" aria-hidden />
        </Mock>
      ),
    },
    {
      title: "Chọn “Thêm vào MH chính”",
      desc: "Cuộn danh sách tác vụ xuống nếu chưa thấy mục này.",
      mock: (
        <Mock className="min-w-[200px] justify-between bg-white">
          Thêm vào MH chính <SquarePlus className="h-[18px] w-[18px]" aria-hidden />
        </Mock>
      ),
    },
    {
      title: "Bấm “Thêm” ở góc trên bên phải",
      desc: "Nếu có công tắc “Mở dưới dạng ứng dụng web”, hãy để bật.",
      mock: (
        <Mock className="min-w-[200px] justify-between">
          <span className="text-muted">Huỷ</span>
          <span className="font-semibold text-brand">Thêm</span>
        </Mock>
      ),
    },
    {
      title: "Mở DAU Smart Campus từ màn hình chính",
      desc: "Trên iPhone, chỉ khi mở từ biểu tượng này bạn mới bật được thông báo đẩy.",
      mock: (
        <Mock className="flex-col gap-1 px-4">
          <AppIcon size={40} />
          <span className="text-[11px]">DAU Campus</span>
        </Mock>
      ),
    },
  ],
  android: [
    {
      title: "Mở trang bằng Chrome",
      desc: "Samsung Internet hay Edge cũng có mục tương tự trong menu của trình duyệt.",
      mock: (
        <Mock>
          <Compass className="h-4 w-4 text-brand" aria-hidden /> Chrome
        </Mock>
      ),
    },
    {
      title: "Bấm nút menu ⋮",
      desc: "Ở góc trên bên phải, cạnh thanh địa chỉ.",
      mock: (
        <Mock className="px-3">
          <EllipsisVertical className="h-5 w-5" aria-hidden />
        </Mock>
      ),
    },
    {
      title: "Chọn “Cài đặt ứng dụng”",
      desc: "Một số máy ghi là “Thêm vào màn hình chính”.",
      mock: (
        <Mock className="min-w-[200px] bg-white">
          <ArrowDownToLine className="h-[18px] w-[18px] text-muted" aria-hidden /> Cài đặt ứng dụng
        </Mock>
      ),
    },
    {
      title: "Bấm “Cài đặt” để xác nhận",
      desc: "Biểu tượng DAU Smart Campus xuất hiện trên màn hình chính và trong danh sách ứng dụng.",
      mock: (
        <Mock className="min-w-[200px] justify-between bg-white">
          <span className="flex items-center gap-2">
            <AppIcon size={28} /> DAU Smart Campus
          </span>
          <span className="font-semibold text-brand">Cài đặt</span>
        </Mock>
      ),
    },
  ],
};

const CHOICES: { id: Phone; title: string; sub: string; Icon: typeof Smartphone }[] = [
  { id: "ios", title: "iPhone / iPad", sub: "iOS · Safari", Icon: Smartphone },
  { id: "android", title: "Android", sub: "Samsung, Xiaomi… · Chrome", Icon: TabletSmartphone },
];

/** Hướng dẫn cài PWA lên màn hình chính: hỏi iOS hay Android rồi hiện các bước tương ứng, cuối cùng bật thông báo */
export function InstallView() {
  const detected = useSyncExternalStore(subscribeNever, detectPlatform, detectPlatformServer);
  const install = useSyncExternalStore(subscribeInstall, installState, installStateServer);
  const [chosen, setChosen] = useState<Phone | null>(null);
  const [installMsg, setInstallMsg] = useState<string | null>(null);
  const installed = install === "installed";

  const oneTap = async () => {
    const ok = await promptInstall();
    setInstallMsg(ok ? "Đang cài… biểu tượng sẽ xuất hiện trên màn hình chính." : "Bạn đã huỷ. Có thể cài thủ công theo các bước bên dưới.");
  };

  return (
    <MobileShell
      nav={<TabBar active="me" />}
      web={{ active: "me", title: "Cài ứng dụng lên màn hình chính", sub: "Mở nhanh như ứng dụng, dùng được khi mất mạng và nhận thông báo đẩy.", back: "/profile", backLabel: "Cá nhân" }}
    >
      <PageHeader back="/profile" title="Cài ứng dụng" />
      <div className="flex flex-col gap-4 p-4 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-6 lg:p-0">
        <div className="flex flex-col gap-4 lg:gap-5">
          <section className="flex flex-col gap-4 rounded-card bg-ink p-5 text-white lg:flex-row lg:items-center lg:p-6">
            <div className="flex items-center gap-3.5 lg:flex-1">
              <AppIcon size={56} />
              <div>
                <h2 className="text-[17px] font-bold leading-tight">DAU Smart Campus</h2>
                <p className="mt-0.5 text-[13px] text-white/70">Thêm vào màn hình chính, không cần tải từ App Store hay CH Play.</p>
              </div>
            </div>
            <ul className="flex flex-col gap-2 lg:shrink-0">
              {BENEFITS.map(({ Icon, t }) => (
                <li key={t} className="flex items-center gap-2.5 text-[13px] text-white/90">
                  <Icon className="h-4 w-4 shrink-0 text-white/70" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          </section>

          {installed ? (
            <div role="status" className="flex items-center gap-3 rounded-card border border-line bg-white p-4">
              <CircleCheck className="h-6 w-6 shrink-0 text-success" aria-hidden />
              <div>
                <div className="text-[15px] font-bold">Đã cài trên thiết bị này</div>
                <p className="text-[13px] text-muted">Bạn đang mở DAU Smart Campus như một ứng dụng. Chỉ còn bước bật thông báo.</p>
              </div>
            </div>
          ) : (
            <>
              {install === "ready" && (
                <div className="flex flex-col gap-3 rounded-card border border-line bg-white p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-bold">Cài một chạm</div>
                    <p className="text-[13px] text-muted">Trình duyệt này cho cài trực tiếp, không cần làm theo các bước.</p>
                    {installMsg && <p className="mt-1 text-[12.5px] text-brand">{installMsg}</p>}
                  </div>
                  <Button onClick={() => void oneTap()}>
                    <Download className="h-[18px] w-[18px]" aria-hidden />
                    Cài ngay
                  </Button>
                </div>
              )}

              <fieldset className="flex flex-col gap-2.5">
                <legend className="mb-2.5 text-[15px] font-bold lg:text-base">Bạn đang dùng điện thoại nào?</legend>
                <div className="grid grid-cols-2 gap-2.5 lg:gap-3">
                  {CHOICES.map(({ id, title, sub, Icon }) => {
                    const on = chosen === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setChosen(id)}
                        className={cn(
                          "relative flex min-h-[112px] flex-col items-start gap-2 rounded-card border bg-white p-3.5 text-left transition-colors",
                          on ? "border-brand ring-1 ring-brand" : "border-line hover:border-line-strong",
                        )}
                      >
                        <span className={cn("flex h-10 w-10 items-center justify-center rounded-control", on ? "bg-brand text-white" : "bg-brand-soft text-brand")}>
                          <Icon className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden />
                        </span>
                        <span className="text-[14.5px] font-semibold leading-tight">
                          {title}
                          <span className="mt-0.5 block text-xs font-normal text-muted">{sub}</span>
                        </span>
                        {detected === id && (
                          <span className="absolute right-2.5 top-2.5 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">Máy này</span>
                        )}
                        {on && <CircleCheck className="absolute bottom-3 right-3 h-5 w-5 text-brand" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
                {detected === "desktop" && (
                  <p className="flex items-start gap-2 text-[12.5px] text-muted">
                    <MonitorDown className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    Đang dùng máy tính? Trên Chrome hoặc Edge, bấm biểu tượng cài ở cuối thanh địa chỉ rồi chọn Cài đặt.
                  </p>
                )}
              </fieldset>

              {chosen && (
                <section aria-label={`Các bước cài trên ${chosen === "ios" ? "iPhone" : "Android"}`} className="rounded-card border border-line bg-white p-4 lg:p-5">
                  <h2 className="text-[15px] font-bold">{chosen === "ios" ? "Cài trên iPhone / iPad" : "Cài trên Android"}</h2>
                  <ol className="mt-3 flex flex-col">
                    {STEPS[chosen].map((s, i, all) => (
                      <li key={s.title} className="relative flex gap-3 pb-5 last:pb-0">
                        {i < all.length - 1 && <span aria-hidden className="absolute bottom-0 left-[15px] top-9 w-px bg-line" />}
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[13px] font-bold text-brand">{i + 1}</span>
                        <div className="min-w-0 flex-1 pt-1">
                          <div className="text-[14px] font-semibold">{s.title}</div>
                          <p className="mt-0.5 text-[13px] leading-normal text-muted">{s.desc}</p>
                          {s.mock}
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </>
          )}
        </div>

        <div className="flex flex-col gap-4 lg:sticky lg:top-6">
          {(installed || chosen) && <NotifySetup platform={chosen ?? detected} />}
          {!installed && !chosen && (
            <p className="rounded-card border border-dashed border-line-strong p-4 text-[13px] text-muted">
              Chọn loại điện thoại để xem các bước cài. Sau khi cài xong, bạn sẽ bật thông báo ở bước cuối.
            </p>
          )}
        </div>
      </div>
    </MobileShell>
  );
}
