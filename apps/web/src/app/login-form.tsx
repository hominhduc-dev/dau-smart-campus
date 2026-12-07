"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Eye, EyeOff } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/primitives";
import { ApiError, apiMode, DEMO_ACCOUNTS, DEMO_PASSWORD, homeOf } from "@/lib/api";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/cn";
import { useApp } from "@/lib/store";

const schema = z.object({
  email: z.string().email("Email không hợp lệ").endsWith("dau.edu.vn", "Dùng email trường (@dau.edu.vn)"),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự"),
});
type Form = z.infer<typeof schema>;

/** Thẻ vai trò theo canvas Login/WebLogin; canvas gộp SV/GV, code tách GV để vào được Tiện ích giảng dạy */
const DEMO_ROLES: { role: Role; tag: string; tagCls: string; label: string; desc: string; short: string }[] = [
  { role: "STUDENT", tag: "SV", tagCls: "bg-brand-soft text-brand", label: "Sinh viên", desc: "Báo sự cố, theo dõi, nhận cảnh báo", short: "Báo sự cố, theo dõi" },
  { role: "LECTURER", tag: "GV", tagCls: "bg-brand-soft text-brand-ink", label: "Giảng viên", desc: "Báo sự cố, điểm danh, mượn thiết bị", short: "Báo sự cố, tiện ích giảng dạy" },
  { role: "TECHNICIAN", tag: "KTV", tagCls: "bg-success-soft text-success", label: "Kỹ thuật viên", desc: "Nhận việc, xác nhận có mặt, báo hoàn thành", short: "Nhận và xử lý việc" },
  { role: "MANAGER", tag: "QL", tagCls: "bg-ink text-white", label: "Quản lý / Điều phối", desc: "Mở Web Admin", short: "Mở Web Admin" },
];

export function LoginForm() {
  const router = useRouter();
  const setRole = useApp((s) => s.setRole);
  const signIn = useApp((s) => s.signIn);
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState(false);
  /** Lỗi khác 401 (mất mạng, API chưa chạy) */
  const [netError, setNetError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    // Chế độ API điền sẵn tài khoản demo do seed tạo
    defaultValues: apiMode ? { email: DEMO_ACCOUNTS.STUDENT, password: DEMO_PASSWORD } : { email: "sinhvien@st.dau.edu.vn", password: "matkhau" },
  });

  /** POST /auth/login → JWT; lỗi 401 hiện trạng thái lỗi đăng nhập của thiết kế */
  const enter = async (run: () => Promise<string>) => {
    setNetError(null);
    try {
      router.push(await run());
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setAuthError(true);
      else setNetError(e instanceof ApiError ? e.message : "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.");
    }
  };

  const onSubmit = async (v: Form) => {
    if (apiMode) return enter(() => signIn(v.email, v.password));
    if (v.password === "sai123") return setAuthError(true);
    setRole("STUDENT");
    router.push("/home");
  };

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-7 flex flex-col gap-3.5 lg:mt-6" noValidate>
        <div>
          <Label htmlFor="email">Email trường</Label>
          <Input id="email" type="email" autoComplete="username" aria-invalid={!!errors.email} {...register("email")} />
          {errors.email && <p className="mt-1 text-xs text-danger">{errors.email.message}</p>}
        </div>
        <div>
          <Label htmlFor="password">Mật khẩu</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              className="pr-11"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiển thị mật khẩu"}
              className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-r-control text-muted hover:text-ink"
            >
              {showPassword ? <EyeOff className="h-[18px] w-[18px]" aria-hidden /> : <Eye className="h-[18px] w-[18px]" aria-hidden />}
            </button>
          </div>
          {errors.password && <p className="mt-1 text-xs text-danger">{errors.password.message}</p>}
        </div>
        {authError && (
          <div role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
            Email hoặc mật khẩu không đúng. Sai 5 lần liên tiếp sẽ tạm khoá đăng nhập 15 phút.
          </div>
        )}
        {netError && (
          <div role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
            {netError}
          </div>
        )}
        <Button type="submit" size="lg" disabled={isSubmitting}>
          Đăng nhập
        </Button>
      </form>
      <div className="mt-auto pt-7 lg:mt-6 lg:pt-0">
        <div className="mb-2.5 flex items-center gap-2.5 text-xs text-muted lg:text-[12.5px]">
          <span className="h-px flex-1 bg-line-strong" aria-hidden />
          Đăng nhập nhanh khi demo
          <span className="h-px flex-1 bg-line-strong" aria-hidden />
        </div>
        <div className="flex flex-col gap-2 lg:grid lg:grid-cols-2">
          {DEMO_ROLES.map(({ role: r, tag, tagCls, label, desc, short }) => (
            <button
              key={r}
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                if (apiMode) return void enter(() => signIn(DEMO_ACCOUNTS[r], DEMO_PASSWORD));
                setRole(r);
                router.push(homeOf(r));
              }}
              className="flex min-h-11 items-center gap-3 rounded-[14px] border border-line bg-white px-3.5 py-3 text-left hover:border-line-strong disabled:opacity-60"
            >
              <span className={cn("flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] text-[11px] font-bold", tagCls)}>{tag}</span>
              <span className="min-w-0 flex-1 text-[13.5px] font-semibold">
                {label}
                <span className="block text-[11.5px] font-normal text-muted lg:hidden">{desc}</span>
                <span className="hidden text-xs font-normal text-muted lg:block">{short}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
