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
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(460px,560px)] lg:bg-white">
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

      <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col justify-center px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))] sm:px-6 lg:max-w-[480px] lg:bg-white lg:px-8 lg:py-10">
        <div className="rounded-card border border-line bg-white p-5 shadow-[0_8px_24px_rgba(14,23,38,0.05)] sm:p-7 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
          <div className="flex flex-col items-center gap-2 text-center lg:items-start lg:text-left">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/dau-logo.png" alt="Logo Trường Đại học Kiến trúc Đà Nẵng" width={64} height={64} className="h-16 w-16 object-contain lg:hidden" />
            <h1 className="mt-1 text-[22px] font-bold tracking-tight sm:text-2xl">
              <span className="lg:hidden">DAU Smart Campus</span>
              <span className="hidden lg:inline">Đăng nhập</span>
            </h1>
            <p className="max-w-[300px] text-[13px] leading-relaxed text-muted sm:text-[13.5px] lg:max-w-none">
              Báo cáo và theo dõi xử lý sự cố cơ sở vật chất – Trường Đại học Kiến trúc Đà Nẵng
            </p>
          </div>
          <LoginForm />
        </div>
        <p className="mt-5 text-center text-xs text-muted lg:hidden">
          ĐH Kiến trúc Đà Nẵng · Hỗ trợ báo sự cố ngoại tuyến (PWA)
        </p>
      </main>
    </div>
  );
}
