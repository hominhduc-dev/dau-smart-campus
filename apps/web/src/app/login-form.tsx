"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/primitives";
import { ApiError, apiMode, DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/api";
import { useApp } from "@/lib/store";
import type { Role } from "@/lib/types";

const schema = z.object({
  email: z.string().email("Email không hợp lệ").endsWith("dau.edu.vn", "Dùng email trường (@dau.edu.vn)"),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự"),
});
type Form = z.infer<typeof schema>;

const ROLES: { role: Role; code: string; title: string; sub: string; href: string; cls: string }[] = [
  { role: "STUDENT", code: "SV", title: "Sinh viên / Giảng viên", sub: "Báo sự cố, theo dõi, nhận cảnh báo", href: "/home", cls: "bg-brand-soft text-brand" },
  { role: "TECHNICIAN", code: "KTV", title: "Kỹ thuật viên", sub: "Nhận việc, xác nhận có mặt, báo hoàn thành", href: "/tech", cls: "bg-[#e3f4ee] text-success" },
  { role: "MANAGER", code: "QL", title: "Quản lý / Điều phối", sub: "Mở Web Admin", href: "/admin", cls: "bg-ink text-white" },
];

export function LoginForm() {
  const router = useRouter();
  const setRole = useApp((s) => s.setRole);
  const signIn = useApp((s) => s.signIn);
  const signInAs = useApp((s) => s.signInAs);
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
          <Input id="password" type="password" autoComplete="current-password" aria-invalid={!!errors.password} {...register("password")} />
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
        <button type="button" onClick={() => setAuthError((v) => !v)} className="min-h-11 text-[12.5px] font-medium text-muted">
          {authError ? "Ẩn trạng thái lỗi" : "Xem trạng thái lỗi đăng nhập"}
        </button>
      </form>

      <div className="mt-auto pt-6 lg:mt-8">
        <div className="mb-2.5 flex items-center gap-2.5 text-xs text-muted">
          <span className="h-px flex-1 bg-line-strong" />
          Đăng nhập nhanh khi demo
          <span className="h-px flex-1 bg-line-strong" />
        </div>
        <div className="flex flex-col gap-2">
          {ROLES.map((r) => (
            <button
              key={r.role}
              type="button"
              onClick={() => {
                if (apiMode) return void enter(() => signInAs(r.role));
                setRole(r.role);
                router.push(r.href);
              }}
              className="flex min-h-11 items-center gap-3 rounded-[14px] border border-line bg-white px-3.5 py-3 text-left"
            >
              <span className={`flex h-[34px] w-[34px] items-center justify-center rounded-[10px] text-[11px] font-bold ${r.cls}`}>{r.code}</span>
              <span className="flex-1 text-[13.5px] font-semibold">
                {r.title}
                <span className="block text-[11.5px] font-normal text-muted">{r.sub}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
