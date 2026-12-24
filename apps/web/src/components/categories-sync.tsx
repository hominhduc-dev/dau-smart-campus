"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, apiMode } from "@/lib/api";
import { setCategories } from "@/lib/categories";
import type { Category } from "@/lib/types";

/** Chế độ API: nạp danh mục sự cố từ GET /categories/public vào kho dùng chung (lib/categories.ts) */
export function CategoriesSync() {
  const { data } = useQuery({
    queryKey: ["categories-public"],
    queryFn: () => api<Category[]>("/categories/public", { token: null }),
    enabled: apiMode,
    staleTime: 5 * 60_000,
  });
  useEffect(() => {
    if (data) setCategories(data);
  }, [data]);
  return null;
}
