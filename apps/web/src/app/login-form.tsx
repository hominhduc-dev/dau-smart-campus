"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Eye, EyeOff } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/primitives";
import { useSignedInRedirect } from "@/components/use-signed-in-redirect";
import { ApiError, apiMode, homeOf } from "@/lib/api";
import type { Role } from "@/lib/types";
import { useApp } from "@/lib/store";

const SCHOOL_EMAIL_RE = /^[^\s@]+@(st\.)?dau\.edu\.vn$/i;

function normalizeLoginEmail(raw: string): string {
  const e = raw.trim().toLowerCase();
  return e && !e.includes("@") ? `${e}@dau.edu.vn` : e;
}

const schema = z.object({
  email: z
    .string()
    .transform(normalizeLoginEmail)
    .pipe(
      z
        .string()
        .email("Email không hợp lệ")
        .refine((v) => SCHOOL_EMAIL_RE.test(v), "Dùng email trường (@dau.edu.vn)"),
    ),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự"),
});
type Form = z.infer<typeof schema>;

function mockRoleOf(email: string): Role {
  const local = normalizeLoginEmail(email).split("@")[0] ?? "";
  if (local.startsWith("ql") || local.startsWith("quantri")) return "MANAGER";
  if (local.startsWith("ktv") || local.startsWith("lc") || local.includes("_ktv")) return "TECHNICIAN";
  if (local === "gv" || local.startsWith("gv") || local.includes("_gv")) return "LECTURER";
  return "STUDENT";
}

export function LoginForm() {
  const router = useRouter();
  // Đã đăng nhập mà mở lại trang này → về trang của vai trò, không hiện form
  const redirecting = useSignedInRedirect();
  const setRole = useApp((s) => s.setRole);
  const signIn = useApp((s) => s.signIn);
  const requestNotifyPrompt = useApp((s) => s.requestNotifyPrompt);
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
    defaultValues: { email: "", password: "" },
  });

  /** POST /auth/login → JWT; lỗi 401 hiện trạng thái lỗi đăng nhập của thiết kế */
  const enter = async (run: () => Promise<string>) => {
    setAuthError(false);
    setNetError(null);
    try {
      const next = await run();
      requestNotifyPrompt();
      router.push(next);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setAuthError(true);
      else setNetError(e instanceof ApiError ? e.message : "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.");
    }
  };

  const onSubmit = async (v: Form) => {
    const email = normalizeLoginEmail(v.email);
    if (apiMode) return enter(() => signIn(email, v.password));
    if (v.password === "sai123") return setAuthError(true);
    const role = mockRoleOf(email);
    setRole(role);
    requestNotifyPrompt();
    router.push(homeOf(role));
  };

  if (redirecting) return null;

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-7 flex flex-col gap-3.5 lg:mt-6" noValidate>
        <div>
          <Label htmlFor="email">Email trường</Label>
          <Input
            id="email"
            type="text"
            inputMode="email"
            autoComplete="username"
            placeholder="sv1, gv, ktv1, ql1 hoặc email@dau.edu.vn"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
          {errors.email && <p className="mt-1 text-xs text-danger">{errors.email.message}</p>}
        </div>
        <div>
          <Label htmlFor="password">Mật khẩu</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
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
      <div className="mt-6 flex items-center justify-center gap-1.5 text-sm text-muted">
        <span>Chưa có tài khoản?</span>
        <Link href="/register" className="inline-flex min-h-11 items-center font-semibold text-brand hover:underline">
          Đăng ký bằng @dau.edu.vn
        </Link>
      </div>
    </>
  );
}
