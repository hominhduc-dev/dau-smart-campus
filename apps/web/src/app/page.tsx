import { Bell, QrCode, Sparkles, WifiOff } from "lucide-react";
import { LoginForm } from "./login-form";

export const metadata = { title: "Đăng nhập" };

/** Từ 1024 px: chia đôi – giới thiệu bên trái, form bên phải (canvas WebLogin) */
const POINTS = [
  { Icon: QrCode, t: "Quét QR tại phòng, báo sự cố trong vài giây" },
  { Icon: Sparkles, t: "AI đề xuất loại sự cố và mức ưu tiên" },
  { Icon: Bell, t: "Theo dõi tiến độ và nhận cảnh báo khẩn theo thời gian thực" },
  { Icon: WifiOff, t: "Mất mạng vẫn báo được, có mạng tự gửi lại" },
];

export default function LoginPage() {
  return (
    <div className="min-h-dvh bg-[#e9edf2] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(480px,560px)] lg:bg-white">
      <section aria-label="Giới thiệu hệ thống" className="hidden flex-col justify-between bg-brand-ink p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-control bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/dau-logo.png" alt="" width={38} height={38} className="h-[38px] w-[38px] object-contain" />
          </span>
          <span className="text-[17px] font-bold leading-tight">
            DAU Smart Campus
            <span className="block text-[13px] font-medium text-white/70">Trường Đại học Kiến trúc Đà Nẵng</span>
          </span>
        </div>
        <div className="max-w-[560px]">
          <h2 className="text-[40px] font-bold leading-[1.15] tracking-[-0.02em]">Cơ sở vật chất hỏng ở đâu, báo ngay ở đó.</h2>
          <ul className="mt-8 flex flex-col gap-4">
            {POINTS.map(({ Icon, t }) => (
              <li key={t} className="flex items-center gap-3.5 text-[15.5px] text-white/90">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-white/10">
                  <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-[13px] text-white/60">Đồ án tốt nghiệp · Hệ thống quản lý sự cố cơ sở vật chất thời gian thực</p>
      </section>

      <main className="mx-auto flex min-h-dvh w-full max-w-(--app-w) flex-col bg-canvas px-6 pb-6 pt-8 lg:max-w-[460px] lg:justify-center lg:bg-white lg:px-0">
        <div className="flex flex-col items-center gap-2.5 text-center lg:items-start lg:text-left">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/dau-logo.png" alt="Logo Trường Đại học Kiến trúc Đà Nẵng" width={72} height={72} className="h-[72px] w-[72px] object-contain lg:hidden" />
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight">
            <span className="lg:hidden">DAU Smart Campus</span>
            <span className="hidden lg:inline">Đăng nhập</span>
          </h1>
          <p className="max-w-[280px] text-[13.5px] leading-relaxed text-muted lg:max-w-none">
            Báo cáo và theo dõi xử lý sự cố cơ sở vật chất – Trường Đại học Kiến trúc Đà Nẵng
          </p>
        </div>
        <LoginForm />
      </main>
    </div>
  );
}
