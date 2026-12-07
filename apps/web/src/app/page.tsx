import { LoginForm } from "./login-form";

export const metadata = { title: "Đăng nhập" };

/** Từ 1024 px: chia đôi – giới thiệu bên trái, form bên phải (canvas WebLogin) */
const STATS = [
  { t: "QR", d: "Vị trí tự điền từ mã phòng, thiết bị" },
  { t: "Realtime", d: "Trạng thái và chat cập nhật ngay" },
  { t: "Offline", d: "Lưu trên máy, tự gửi khi có mạng" },
];

export default function LoginPage() {
  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-2">
      <section aria-label="Giới thiệu hệ thống" className="hidden flex-col gap-8 bg-ink px-[clamp(24px,5vw,72px)] py-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px] bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/dau-logo.png" alt="" width={42} height={42} className="h-[42px] w-[42px] object-contain" />
          </span>
          <span className="text-[17px] font-bold leading-tight">
            DAU Smart Campus
            <span className="block text-[12.5px] font-normal text-white/60">Trường Đại học Kiến trúc Đà Nẵng</span>
          </span>
        </div>
        <div className="mt-auto max-w-[520px]">
          <h2 className="text-[clamp(30px,3.4vw,44px)] font-bold leading-[1.15] tracking-[-0.025em]">Báo sự cố trong một phút, theo dõi tới khi xong.</h2>
          <p className="mt-4 text-base leading-relaxed text-white/75">
            Quét QR tại phòng học, gửi kèm ảnh, hệ thống tự phân loại và điều phối kỹ thuật viên. Mất mạng vẫn gửi được.
          </p>
        </div>
        <ul className="grid max-w-[560px] grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
          {STATS.map(({ t, d }) => (
            <li key={t} className="rounded-[14px] border border-white/15 p-3.5">
              <div className="text-[22px] font-bold">{t}</div>
              <div className="mt-1 text-[13px] text-white/75">{d}</div>
            </li>
          ))}
        </ul>
      </section>

      <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.75rem,env(safe-area-inset-top))] lg:max-w-[468px] lg:justify-center lg:py-12">
        <div className="flex flex-col items-center gap-2.5 text-center lg:items-start lg:gap-1.5 lg:text-left">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/dau-logo.png" alt="Logo Trường Đại học Kiến trúc Đà Nẵng" width={72} height={72} className="h-[72px] w-[72px] object-contain lg:hidden" />
          <h1 className="mt-1.5 text-2xl font-bold tracking-[-0.02em] lg:mt-0 lg:text-[26px]">
            <span className="lg:hidden">DAU Smart Campus</span>
            <span className="hidden lg:inline">Đăng nhập</span>
          </h1>
          <p className="max-w-[280px] text-[13.5px] leading-normal text-muted lg:max-w-none lg:text-sm">
            <span className="lg:hidden">Hệ thống quản lí và tối ưu vận hành trường Đại học – Trường Đại học Kiến trúc Đà Nẵng</span>
            <span className="hidden lg:inline">Dùng email trường để tiếp tục.</span>
          </p>
        </div>
        <LoginForm />
      </main>
    </div>
  );
}
