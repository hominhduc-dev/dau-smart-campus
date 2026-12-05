import { LoginForm } from "./login-form";

export const metadata = { title: "Đăng nhập" };

export default function LoginPage() {
  return (
    <div className="min-h-dvh bg-[#e9edf2]">
      <main className="mx-auto flex min-h-dvh max-w-(--app-w) flex-col bg-canvas px-6 pb-6 pt-8">
        <div className="flex flex-col items-center gap-2.5 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/dau-logo.png" alt="Logo Trường Đại học Kiến trúc Đà Nẵng" width={72} height={72} className="h-[72px] w-[72px] object-contain" />
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight">DAU Smart Campus</h1>
          <p className="max-w-[280px] text-[13.5px] leading-relaxed text-muted">
            Báo cáo và theo dõi xử lý sự cố cơ sở vật chất – Trường Đại học Kiến trúc Đà Nẵng
          </p>
        </div>
        <LoginForm />
      </main>
    </div>
  );
}
