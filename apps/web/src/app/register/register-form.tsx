"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowLeft, Eye, EyeOff, MailCheck } from "lucide-react";
import { z } from "zod";
import { useSignedInRedirect } from "@/components/use-signed-in-redirect";
import { Button } from "@/components/ui/button";
import { OtpInput } from "@/components/ui/otp-input";
import { Input, Label } from "@/components/ui/primitives";
import { ApiError, apiMode, homeOf, requestRegisterOtp } from "@/lib/api";
import { useApp } from "@/lib/store";

const DAU_GMAIL_RE = /^[a-z0-9._-]+_\d+@dau\.edu\.vn$/i;

const schema = z
  .object({
    name: z.string().trim().min(2, "Họ tên cần ít nhất 2 ký tự").max(80, "Họ tên tối đa 80 ký tự"),
    email: z
      .string()
      .trim()
      .email("Email không hợp lệ")
      .max(120, "Email tối đa 120 ký tự")
      .refine((v) => DAU_GMAIL_RE.test(v), "Chỉ cho phép đăng ký bằng Gmail sinh viên theo định dạng ten_mssv@dau.edu.vn"),
    unit: z.string().trim().min(2, "Nhập lớp hoặc khoa (ít nhất 2 ký tự)").max(80, "Tối đa 80 ký tự"),
    password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(200, "Mật khẩu tối đa 200 ký tự"),
    confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

type Form = z.infer<typeof schema>;
type PendingDraft = { name: string; email: string; unit: string; password: string };

export function RegisterForm() {
  const router = useRouter();
  // Đã đăng nhập mà mở lại trang này → về trang của vai trò, không hiện form
  const redirecting = useSignedInRedirect();
  const setRole = useApp((s) => s.setRole);
  const signUp = useApp((s) => s.signUp);
  const requestNotifyPrompt = useApp((s) => s.requestNotifyPrompt);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [draft, setDraft] = useState<PendingDraft | null>(null);
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [infoNote, setInfoNote] = useState<string | null>(null);
  /** Giữ cùng Idempotency-Key khi gửi lại cùng email nếu rớt mạng, đổi email thì sinh khoá mới */
  const [idem, setIdem] = useState<{ email: string; key: string } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", unit: "", password: "", confirmPassword: "" },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const sendOtp = async (email: string) => {
    setSubmitError(null);
    setInfoNote(null);
    if (!apiMode) {
      setCooldown(60);
      setInfoNote("Chế độ demo: nhập mã 123456 để hoàn tất đăng ký.");
      return true;
    }
    setSendingOtp(true);
    try {
      const r = await requestRegisterOtp(email);
      setCooldown(r.resendAfter);
      setInfoNote(`Mã xác thực có hiệu lực trong ${Math.max(1, Math.ceil(r.expiresIn / 60))} phút. Kiểm tra hộp thư đến hoặc thư rác.`);
      return true;
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.code === "OTP_COOLDOWN") {
          const m = e.message.match(/(\d+)/);
          if (m) setCooldown(Number(m[1]));
        }
        setSubmitError(e.message);
      } else {
        setSubmitError("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.");
      }
      return false;
    } finally {
      setSendingOtp(false);
    }
  };

  /** Bước 1: kiểm tra biểu mẫu và gửi mã OTP tới Gmail trường @dau.edu.vn */
  const onStepOne = async (v: Form) => {
    const email = v.email.trim().toLowerCase();
    const ok = await sendOtp(email);
    if (!ok) return;
    setDraft({ name: v.name.trim(), email, unit: v.unit.trim(), password: v.password });
    setOtp("");
  };

  /** Bước 2: xác thực mã OTP 6 chữ số và tạo tài khoản Sinh viên */
  const onVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (otp.length !== 6) {
      setSubmitError("Vui lòng nhập đủ 6 chữ số xác thực");
      return;
    }
    setSubmitError(null);
    if (!apiMode) {
      if (otp !== "123456") {
        setSubmitError("Chế độ demo: nhập mã 123456 để tiếp tục");
        return;
      }
      setRole("STUDENT");
      requestNotifyPrompt();
      router.push(homeOf("STUDENT"));
      return;
    }
    const key = idem?.email === draft.email ? idem.key : crypto.randomUUID();
    setIdem({ email: draft.email, key });
    setVerifying(true);
    try {
      const nextPath = await signUp({ ...draft, otp }, key);
      requestNotifyPrompt();
      router.push(nextPath);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "EMAIL_TAKEN") setIdem(null);
        setSubmitError(err.message);
      } else {
        setSubmitError("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.");
      }
    } finally {
      setVerifying(false);
    }
  };

  if (draft) {
    return (
      <form onSubmit={onVerify} className="mt-6 flex flex-col gap-4" noValidate>
        <div className="flex items-start gap-3 rounded-card border border-line bg-white p-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-brand-soft text-brand">
            <MailCheck className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold text-ink">Kiểm tra hộp thư Gmail trường</p>
            <p className="mt-0.5 break-words text-xs leading-relaxed text-muted">
              Mã xác thực 6 chữ số đã được gửi tới <span className="font-semibold text-ink">{draft.email}</span>.
            </p>
          </div>
        </div>

        <div>
          <Label htmlFor="reg-otp">Mã xác thực (OTP)</Label>
          <OtpInput
            id="reg-otp"
            value={otp}
            onChange={(v) => {
              setOtp(v);
              if (submitError) setSubmitError(null);
            }}
            disabled={verifying}
            invalid={!!submitError}
            autoFocus
          />
          {infoNote && !submitError && <p className="mt-2 text-xs leading-relaxed text-muted">{infoNote}</p>}
        </div>

        {submitError && (
          <div role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
            {submitError}
          </div>
        )}

        <Button type="submit" size="lg" disabled={verifying || otp.length < 6}>
          {verifying ? "Đang xác thực..." : "Xác thực & hoàn tất đăng ký"}
        </Button>

        <div className="flex items-center justify-between gap-2 text-xs text-muted">
          <button
            type="button"
            disabled={verifying}
            onClick={() => {
              setDraft(null);
              setOtp("");
              setSubmitError(null);
              setInfoNote(null);
            }}
            className="inline-flex min-h-11 items-center gap-1.5 font-medium text-muted hover:text-ink disabled:opacity-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Đổi thông tin / email
          </button>

          <button
            type="button"
            disabled={cooldown > 0 || sendingOtp || verifying}
            onClick={() => void sendOtp(draft.email)}
            className="inline-flex min-h-11 items-center font-semibold text-brand hover:underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
          >
            {sendingOtp ? "Đang gửi lại..." : cooldown > 0 ? `Gửi lại mã (${cooldown}s)` : "Gửi lại mã"}
          </button>
        </div>
      </form>
    );
  }

  if (redirecting) return null;

  return (
    <>
      <form onSubmit={handleSubmit(onStepOne)} className="mt-6 flex flex-col gap-3.5" noValidate>
        <div>
          <Label htmlFor="reg-name">Họ và tên</Label>
          <Input
            id="reg-name"
            type="text"
            autoComplete="name"
            placeholder="Nguyễn Văn A"
            aria-invalid={!!errors.name}
            {...register("name")}
          />
          {errors.name && <p className="mt-1 text-xs text-danger">{errors.name.message}</p>}
        </div>

        <div>
          <Label htmlFor="reg-email">Gmail sinh viên (ten_mssv@dau.edu.vn)</Label>
          <Input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="ten_mssv@dau.edu.vn"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
          {errors.email ? (
            <p className="mt-1 text-xs text-danger">{errors.email.message}</p>
          ) : (
            <p className="mt-1 text-xs text-muted">Mã xác thực 6 chữ số sẽ gửi về địa chỉ ten_mssv@dau.edu.vn này</p>
          )}
        </div>

        <div>
          <Label htmlFor="reg-unit">Lớp / Khoa</Label>
          <Input
            id="reg-unit"
            type="text"
            autoComplete="organization"
            placeholder="Lớp 22CT3 · Khoa CNTT"
            aria-invalid={!!errors.unit}
            {...register("unit")}
          />
          {errors.unit && <p className="mt-1 text-xs text-danger">{errors.unit.message}</p>}
        </div>

        <div>
          <Label htmlFor="reg-password">Mật khẩu</Label>
          <div className="relative">
            <Input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Tối thiểu 8 ký tự"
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

        <div>
          <Label htmlFor="reg-confirm">Xác nhận mật khẩu</Label>
          <div className="relative">
            <Input
              id="reg-confirm"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Nhập lại mật khẩu"
              aria-invalid={!!errors.confirmPassword}
              className="pr-11"
              {...register("confirmPassword")}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              aria-label={showConfirm ? "Ẩn mật khẩu xác nhận" : "Hiển thị mật khẩu xác nhận"}
              className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-r-control text-muted hover:text-ink"
            >
              {showConfirm ? <EyeOff className="h-[18px] w-[18px]" aria-hidden /> : <Eye className="h-[18px] w-[18px]" aria-hidden />}
            </button>
          </div>
          {errors.confirmPassword && <p className="mt-1 text-xs text-danger">{errors.confirmPassword.message}</p>}
        </div>

        <p className="rounded-[10px] border border-line bg-white px-3 py-2 text-xs leading-relaxed text-muted">
          Tài khoản tự đăng ký có vai trò <span className="font-semibold text-ink">Sinh viên</span>. Tài khoản Giảng viên, Kỹ thuật viên và Quản lý do Phòng Quản trị cấp.
        </p>

        {submitError && (
          <div role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
            {submitError}
          </div>
        )}

        <Button type="submit" size="lg" disabled={isSubmitting || sendingOtp}>
          {sendingOtp ? "Đang gửi mã xác thực..." : "Gửi mã xác thực"}
        </Button>
      </form>

      <div className="mt-5 flex items-center justify-center gap-1.5 text-sm text-muted">
        <span>Đã có tài khoản?</span>
        <Link href="/" className="inline-flex min-h-11 items-center font-semibold text-brand hover:underline">
          Đăng nhập
        </Link>
      </div>
    </>
  );
}
