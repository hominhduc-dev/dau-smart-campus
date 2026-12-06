"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/primitives";
import { CATEGORIES } from "@/lib/mock-data";
import type { CategoryCode, Role } from "@/lib/types";

export const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: "STUDENT", label: "Sinh viên" },
  { value: "LECTURER", label: "Giảng viên" },
  { value: "TECHNICIAN", label: "Nhân viên kỹ thuật" },
  { value: "MANAGER", label: "Quản lý" },
];

const schema = z
  .object({
    name: z.string().trim().min(2, "Họ tên cần ít nhất 2 ký tự").max(80, "Tối đa 80 ký tự"),
    email: z.email("Email không hợp lệ").max(120),
    role: z.enum(["STUDENT", "LECTURER", "TECHNICIAN", "MANAGER"]),
    unit: z.string().trim().min(2, "Đơn vị cần ít nhất 2 ký tự").max(80, "Tối đa 80 ký tự"),
    skill: z.enum(["ELECTRIC", "WATER", "AV", "HVAC", "IT", "SAFETY", "FACILITY"]),
    floor: z.coerce.number<string>().int().min(1).max(8),
  });
type FormIn = z.input<typeof schema>;
type Form = z.output<typeof schema>;

export interface NewUser {
  name: string;
  email: string;
  role: Role;
  unit: string;
  technician?: { skill: CategoryCode; floor: number };
}

const select = "h-12 w-full rounded-control border border-line-strong bg-white px-3 text-[14.5px]";

/**
 * Thêm tài khoản (FR-AUTH-06). `onSave` trả mật khẩu tạm (null khi gửi lại cùng khoá) để hiện một lần.
 * KTV cần chuyên môn chính và tầng thường trực cho điều phối.
 */
export function UserForm({ onSave, onClose }: { onSave: (u: NewUser) => Promise<string | null>; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ email: string; password: string | null } | null>(null);
  const { register, handleSubmit, control, formState } = useForm<FormIn, unknown, Form>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", role: "STUDENT", unit: "", skill: "ELECTRIC", floor: "1" },
  });
  const role = useWatch({ control, name: "role" });
  const err = formState.errors;

  const submit = handleSubmit(async (v) => {
    setError(null);
    try {
      const email = v.email.trim().toLowerCase();
      const password = await onSave({
        name: v.name.trim(),
        email,
        role: v.role,
        unit: v.unit.trim(),
        ...(v.role === "TECHNICIAN" ? { technician: { skill: v.skill, floor: v.floor } } : {}),
      });
      setDone({ email, password });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không tạo được tài khoản");
    }
  });

  if (done) {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-card border border-line p-4">
        <p className="text-[14px] font-bold">Đã tạo tài khoản {done.email}</p>
        {done.password ? (
          <p className="text-[13px]">
            Mật khẩu tạm: <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[14px] font-semibold">{done.password}</code> – chỉ hiện một lần, gửi riêng cho người dùng.
          </p>
        ) : (
          <p className="text-[13px] text-muted">Yêu cầu đã được xử lý trước đó – mật khẩu tạm không hiện lại.</p>
        )}
        <div>
          <Button type="button" variant="outline" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Thêm tài khoản" className="flex flex-col gap-3 rounded-card border border-line p-4">
      <p className="text-[14px] font-bold">Thêm tài khoản</p>
      <div className="flex flex-wrap gap-3">
        <div className="flex-[1_1_200px]">
          <Label htmlFor="u-name">Họ tên</Label>
          <Input id="u-name" {...register("name")} aria-invalid={!!err.name} autoComplete="off" />
          {err.name && <p className="mt-1 text-[12px] text-danger">{err.name.message}</p>}
        </div>
        <div className="flex-[1_1_200px]">
          <Label htmlFor="u-email">Email</Label>
          <Input id="u-email" type="email" {...register("email")} aria-invalid={!!err.email} autoComplete="off" />
          {err.email && <p className="mt-1 text-[12px] text-danger">{err.email.message}</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="flex-[1_1_160px]">
          <Label htmlFor="u-role">Vai trò</Label>
          <select id="u-role" {...register("role")} className={select}>
            {ROLE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-[1_1_200px]">
          <Label htmlFor="u-unit">{role === "TECHNICIAN" ? "Tổ" : "Đơn vị (lớp, khoa, phòng)"}</Label>
          <Input id="u-unit" {...register("unit")} aria-invalid={!!err.unit} placeholder={role === "STUDENT" ? "Lớp 24KT1 · Khoa Kiến trúc" : undefined} />
          {err.unit && <p className="mt-1 text-[12px] text-danger">{err.unit.message}</p>}
        </div>
      </div>
      {role === "TECHNICIAN" && (
        <div className="flex flex-wrap gap-3">
          <div className="flex-[1_1_160px]">
            <Label htmlFor="u-skill">Chuyên môn chính</Label>
            <select id="u-skill" {...register("skill")} className={select}>
              {CATEGORIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-[1_1_120px]">
            <Label htmlFor="u-floor">Tầng thường trực</Label>
            <select id="u-floor" {...register("floor")} className={select}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((f) => (
                <option key={f} value={String(f)}>
                  Tầng {f}
                </option>
              ))}
            </select>
          </div>
          <p className="basis-full text-[12px] text-muted">KTV mới chưa vào ca – tổ trưởng xếp ca trước khi được điều phối.</p>
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? "Đang tạo…" : "Tạo tài khoản"}
        </Button>
        <Button type="button" variant="outline" onClick={onClose}>
          Huỷ
        </Button>
      </div>
    </form>
  );
}
