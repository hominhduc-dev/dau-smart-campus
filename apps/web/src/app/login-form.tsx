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
import { useApp } from "@/lib/store";

const schema = z.object({
  email: z.string().email("Email không hợp lệ").endsWith("dau.edu.vn", "Dùng email trường (@dau.edu.vn)"),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự"),
});
type Form = z.infer<typeof schema>;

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
      <form onSubmit={handleSubmit(onSubmit)} className="mt-7 flex flex-col gap-3.5" noValidate>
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
      <div className="mt-5 border-t border-line pt-4">
        <div className="mb-2.5 text-center text-xs font-medium text-muted">Đăng nhập nhanh khi demo</div>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["STUDENT", "Sinh viên"],
              ["LECTURER", "Giảng viên"],
              ["TECHNICIAN", "Kỹ thuật viên"],
              ["MANAGER", "Quản lý"],
            ] as [Role, string][]
          ).map(([r, label]) => (
            <Button
              key={r}
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              onClick={() => {
                if (apiMode) return void enter(() => signIn(DEMO_ACCOUNTS[r], DEMO_PASSWORD));
                setRole(r);
                router.push(homeOf(r));
              }}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
    </>
  );
}
