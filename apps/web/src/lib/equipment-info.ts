"use client";

import { useQuery } from "@tanstack/react-query";
import { ApiError, type ApiEquipmentPublic, api, apiMode } from "./api";
import { equipmentByCode } from "./mock-data";
import type { Equipment } from "./types";

/**
 * Thông tin thiết bị gắn với sự cố (tên, số lần hỏng 90 ngày).
 * Chế độ API: GET /equipment/:code (công khai, số lần hỏng tính từ sự cố thật) – dùng chung cache với trang báo sự cố thiết bị.
 * Chế độ giả lập: danh sách demo trong mock-data.
 */
export function useEquipmentInfo(code?: string): Equipment | undefined {
  const live = useQuery({
    queryKey: ["equipment-public", code],
    queryFn: () => api<ApiEquipmentPublic>(`/equipment/${encodeURIComponent(code ?? "")}`, { token: null }),
    enabled: apiMode && !!code,
    staleTime: 60_000,
    retry: (n, e) => !(e instanceof ApiError && e.status === 404) && n < 2,
  });
  if (!code) return undefined;
  return apiMode ? live.data : equipmentByCode(code);
}
