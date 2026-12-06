"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/primitives";
import { PRIORITY } from "@/lib/labels";
import type { Category, Priority } from "@/lib/types";

const PRIORITIES: Priority[] = ["EMERGENCY", "HIGH", "MEDIUM", "LOW"];

/** Tách chuỗi "a, b; c" thành danh sách từ khoá chữ thường, bỏ trùng – khớp chuẩn hoá phía API */
export const parseKeywords = (s: string) => [...new Set(s.split(/[,;\n]/).map((k) => k.trim().toLowerCase().replace(/\s+/g, " ")).filter(Boolean))];

const schema = z.object({
  team: z.string().trim().min(2, "Tên tổ cần ít nhất 2 ký tự").max(60, "Tối đa 60 ký tự"),
  defaultPriority: z.enum(["EMERGENCY", "HIGH", "MEDIUM", "LOW"]),
  keywords: z
    .string()
    .refine((s) => parseKeywords(s).length > 0, "Cần ít nhất 1 từ khoá")
    .refine((s) => parseKeywords(s).every((k) => k.length >= 2 && k.length <= 40), "Mỗi từ khoá dài 2–40 ký tự")
    .refine((s) => parseKeywords(s).length <= 40, "Tối đa 40 từ khoá"),
});
type Form = z.infer<typeof schema>;
export type CategoryPatch = Pick<Category, "team" | "defaultPriority" | "keywords">;

/**
 * Sửa một danh mục (FR-ADM-05): tổ phụ trách, ưu tiên mặc định, từ khoá luật dự phòng.
 * Mã và tên danh mục cố định vì gắn với kỹ năng KTV và công thức điều phối (D27).
 * Gắn `key={category.code}` để form không lẫn giữa các danh mục.
 */
export function CategoryForm({
  category: c,
  onSave,
  onCancel,
}: {
  category: Category;
  onSave: (patch: CategoryPatch) => Promise<void>;
  onCancel: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { team: c.team, defaultPriority: c.defaultPriority, keywords: c.keywords.join(", ") },
  });

  const submit = handleSubmit(async (v) => {
    setError(null);
    try {
      await onSave({ team: v.team.trim(), defaultPriority: v.defaultPriority, keywords: parseKeywords(v.keywords) });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không lưu được danh mục");
    }
  });

  return (
    <form onSubmit={submit} noValidate aria-label={`Sửa danh mục ${c.name}`} className="mx-2 mt-3 flex flex-col gap-3 rounded-card border border-line p-4">
      <p className="text-[14px] font-bold">Sửa danh mục “{c.name}”</p>
      <div className="flex flex-wrap gap-3">
        <div className="flex-[1_1_220px]">
          <Label htmlFor="cat-team">Tổ phụ trách</Label>
          <Input id="cat-team" {...register("team")} aria-invalid={!!formState.errors.team} />
          {formState.errors.team && <p className="mt-1 text-[12px] text-danger">{formState.errors.team.message}</p>}
        </div>
        <div className="flex-[1_1_180px]">
          <Label htmlFor="cat-priority">Ưu tiên mặc định</Label>
          <select id="cat-priority" {...register("defaultPriority")} className="h-12 w-full rounded-control border border-line-strong bg-white px-3 text-[14.5px]">
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY[p].label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <Label htmlFor="cat-keywords">Từ khoá luật dự phòng (ngăn cách bằng dấu phẩy)</Label>
        <Textarea id="cat-keywords" rows={3} {...register("keywords")} aria-invalid={!!formState.errors.keywords} />
        {formState.errors.keywords ? (
          <p className="mt-1 text-[12px] text-danger">{formState.errors.keywords.message}</p>
        ) : (
          <p className="mt-1 text-[12px] text-muted">Khi AI lỗi hoặc quá thời gian, mô tả chứa nhiều từ khoá của danh mục nào nhất sẽ được xếp vào danh mục đó.</p>
        )}
      </div>
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? "Đang lưu…" : "Lưu danh mục"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Huỷ
        </Button>
      </div>
    </form>
  );
}
