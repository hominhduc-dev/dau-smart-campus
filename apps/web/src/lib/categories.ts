"use client";

import { useSyncExternalStore } from "react";
import { CATEGORIES } from "./mock-data";
import type { Category, CategoryCode } from "./types";

/**
 * Danh mục sự cố dùng chung cho mọi màn (tên, tổ phụ trách, mức mặc định, từ khoá).
 * Chế độ API: <CategoriesSync /> nạp GET /categories/public rồi gọi setCategories – quản lý sửa ở màn SLA thì mọi màn đổi theo.
 * Chế độ giả lập (và lúc chưa nạp xong): bộ mặc định trong mock-data, trùng dữ liệu seed của API.
 */
let list: Category[] = CATEGORIES;
const listeners = new Set<() => void>();

export function setCategories(next: Category[]) {
  if (next.length === 0) return;
  list = next;
  listeners.forEach((l) => l());
}

/** Danh sách hiện hành – đọc trong hàm thường; component cần gọi useCategories() để vẽ lại khi danh mục đổi */
export const categoryList = () => list;
export const categoryOf = (code: string) => list.find((c) => c.code === code);
export const categoryName = (code: CategoryCode) => categoryOf(code)?.name ?? code;

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Danh sách danh mục; component vẽ lại khi bản từ API về hoặc quản lý sửa danh mục */
export function useCategories(): Category[] {
  return useSyncExternalStore(subscribe, categoryList, () => CATEGORIES);
}
