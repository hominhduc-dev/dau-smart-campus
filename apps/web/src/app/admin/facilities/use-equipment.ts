"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, type ApiEquipment, type EquipmentStatus, api, apiMode } from "@/lib/api";
import { EQUIPMENT, roomByCode } from "@/lib/mock-data";
import { useApp } from "@/lib/store";

export type EquipmentRow = ApiEquipment;
export interface EquipmentPatch {
  name?: string;
  roomCode?: string;
  status?: EquipmentStatus;
}

/** Cùng ngưỡng với API (REPLACE_THRESHOLD): hỏng từ 3 lần / 90 ngày → gợi ý thay thế */
const REPLACE_THRESHOLD = 3;

interface MockRow {
  code: string;
  name: string;
  roomCode: string;
  status: EquipmentStatus;
  failures90d: number;
}

/** Mã thiết bị: TB-<SLUG PHÒNG>-<số thứ tự> – cùng quy tắc với server */
function nextCode(roomCode: string, taken: string[]) {
  const prefix = `TB-${(roomByCode(roomCode)?.slug ?? "x").toUpperCase()}-`;
  const max = Math.max(0, ...taken.filter((c) => c.startsWith(prefix)).map((c) => Number(c.slice(prefix.length))).filter(Number.isInteger));
  return `${prefix}${String(max + 1).padStart(2, "0")}`;
}

/**
 * Dữ liệu thiết bị cho màn Cơ sở vật chất.
 * - Chế độ API: GET /equipment (tự làm mới 30 giây và sau mỗi lần ghi), POST/PATCH /equipment.
 * - Chế độ giả lập: sửa trên state cục bộ theo cùng luật với server (mất khi tải lại trang).
 */
export function useEquipment() {
  const qc = useQueryClient();
  const incidents = useApp((s) => s.incidents);
  const live = useQuery({ queryKey: ["equipment"], queryFn: () => api<ApiEquipment[]>("/equipment"), enabled: apiMode, refetchInterval: 30_000 });
  const [local, setLocal] = useState<MockRow[]>(() => EQUIPMENT.map(({ code, name, roomCode, status, failures90d }) => ({ code, name, roomCode, status, failures90d })));

  const openOf = (code: string) => incidents.filter((i) => i.equipmentCode === code && i.status !== "RESOLVED").map((i) => i.id);
  const rows: EquipmentRow[] = apiMode
    ? (live.data ?? [])
    : local.map((e) => ({ ...e, openIncidents: openOf(e.code).length, lastIncidentAt: null, replaceSuggested: e.failures90d >= REPLACE_THRESHOLD }));

  const refresh = () => qc.invalidateQueries({ queryKey: ["equipment"] });

  /** POST /equipment → equipment.created (Idempotency-Key giữ nguyên khi gửi lại) */
  async function create(input: { roomCode: string; name: string; status: EquipmentStatus }, key: string): Promise<string> {
    if (apiMode) {
      const r = await api<{ equipment: ApiEquipment }>("/equipment", { body: input, headers: { "Idempotency-Key": key } });
      await refresh();
      return r.equipment.code;
    }
    const code = nextCode(input.roomCode, local.map((e) => e.code));
    setLocal((l) => [...l, { ...input, code, failures90d: 0 }]);
    return code;
  }

  /** PATCH /equipment/:code → equipment.updated. 409: EQUIPMENT_CHANGED · OPEN_INCIDENTS · MOVE_BLOCKED */
  async function update(row: EquipmentRow, patch: EquipmentPatch, acknowledgeOpenIncidents = false): Promise<void> {
    if (apiMode) {
      try {
        await api(`/equipment/${encodeURIComponent(row.code)}`, {
          method: "PATCH",
          body: { ...patch, expected: { name: row.name, status: row.status, roomCode: row.roomCode }, ...(acknowledgeOpenIncidents ? { acknowledgeOpenIncidents } : {}) },
        });
      } finally {
        await refresh();
      }
      return;
    }
    const open = openOf(row.code);
    if (patch.roomCode && patch.roomCode !== row.roomCode && open.length)
      throw new ApiError(409, `Thiết bị còn sự cố đang mở (${open.join(", ")}) – xử lý xong trước khi chuyển phòng`, "MOVE_BLOCKED");
    if (patch.status === "OK" && row.status !== "OK" && open.length && !acknowledgeOpenIncidents)
      throw new ApiError(409, `Thiết bị còn sự cố đang mở (${open.join(", ")}) – vẫn đặt "Hoạt động"?`, "OPEN_INCIDENTS");
    setLocal((l) => l.map((e) => (e.code === row.code ? { ...e, ...patch } : e)));
  }

  return { rows, loading: apiMode && live.isPending, error: live.error, create, update };
}
