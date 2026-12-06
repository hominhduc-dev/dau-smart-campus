"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { ApiError, type EquipmentStatus } from "@/lib/api";
import { ROOM_CELLS } from "@/lib/floorplan";
import { EQUIPMENT_STATUS } from "./labels";
import type { EquipmentPatch, EquipmentRow } from "./use-equipment";

const STATUSES = ["OK", "BROKEN", "MAINTENANCE"] as const satisfies readonly EquipmentStatus[];
const schema = z.object({
  name: z.string().trim().min(2, "Tên thiết bị tối thiểu 2 ký tự").max(80, "Tên thiết bị tối đa 80 ký tự"),
  roomCode: z.string().min(1),
  status: z.enum(STATUSES),
});
type Form = z.infer<typeof schema>;

const FLOORS = [...new Set(ROOM_CELLS.map((c) => c.floor))];
const fieldCls = "h-11 w-full rounded-lg border border-line-strong bg-white px-2.5 text-[13px] font-medium text-ink";
const labelCls = "flex min-w-[160px] flex-1 flex-col gap-1 text-[12px] font-semibold text-muted";
const btn = "h-11 rounded-lg px-4 text-[13px] font-semibold disabled:opacity-60";

type Props = {
  onCancel: () => void;
  /** Lưu xong → thông báo ngắn cho màn chính */
  onDone: (message: string) => void;
} & (
  | { mode: "create"; roomCode: string; create: (input: Form, key: string) => Promise<string> }
  | { mode: "edit"; row: EquipmentRow; update: (row: EquipmentRow, patch: EquipmentPatch, ack: boolean) => Promise<void> }
);

/**
 * Thêm / sửa thiết bị (FR-ROOM-04). Gắn `key` theo thiết bị để form không lẫn trạng thái.
 * - Thêm: mã do server sinh; Idempotency-Key giữ nguyên khi bấm lưu lại sau lỗi mạng.
 * - Sửa: đổi tên, chuyển phòng, đổi trạng thái; còn sự cố đang mở thì hỏi lại trước khi đặt "Hoạt động".
 */
export function EquipmentForm(props: Props) {
  const row = props.mode === "edit" ? props.row : null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Cảnh báo còn sự cố mở – chỉ áp dụng cho đúng trạng thái đã thử lưu */
  const [openWarn, setOpenWarn] = useState<{ status: EquipmentStatus; message: string } | null>(null);
  /** Idempotency-Key của lần thêm này – sinh khi bấm lưu lần đầu, giữ nguyên khi lưu lại sau lỗi */
  const [idemKey, setIdemKey] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: row ? { name: row.name, roomCode: row.roomCode, status: row.status } : { name: "", roomCode: props.mode === "create" ? props.roomCode : "", status: "OK" },
  });
  const status = useWatch({ control, name: "status" });
  const warn = openWarn?.status === status ? openWarn.message : null;

  const onSubmit = handleSubmit(async (v) => {
    setBusy(true);
    setError(null);
    try {
      if (props.mode === "create") {
        const key = idemKey ?? crypto.randomUUID();
        setIdemKey(key);
        const code = await props.create({ ...v, name: v.name.trim() }, key);
        props.onDone(`Đã thêm ${code} – tải hoặc in nhãn QR để dán lên thiết bị.`);
      } else {
        const r = props.row;
        const patch: EquipmentPatch = {};
        if (v.name.trim() !== r.name) patch.name = v.name.trim();
        if (v.roomCode !== r.roomCode) patch.roomCode = v.roomCode;
        if (v.status !== r.status) patch.status = v.status;
        if (Object.keys(patch).length === 0) return props.onCancel();
        await props.update(r, patch, warn !== null);
        props.onDone(patch.roomCode ? `Đã chuyển ${r.code} sang ${patch.roomCode} – mã và QR giữ nguyên.` : `Đã cập nhật ${r.code}.`);
      }
    } catch (e) {
      if (e instanceof ApiError && e.code === "OPEN_INCIDENTS") setOpenWarn({ status: v.status, message: e.message });
      // EQUIPMENT_CHANGED: dữ liệu đã tải lại – dòng "Hiện tại" phía trên hiện bản mới để quản lý xem rồi lưu lại
      else setError(e instanceof Error ? e.message : "Không lưu được – thử lại");
    } finally {
      setBusy(false);
    }
  });

  return (
    <form
      onSubmit={(e) => void onSubmit(e)}
      aria-label={row ? `Sửa thiết bị ${row.code}` : "Thêm thiết bị"}
      className="mb-3 flex flex-col gap-2.5 rounded-control border border-line bg-canvas p-3"
    >
      <div className="text-[13px] font-bold">
        {row ? `Sửa ${row.code}` : `Thêm thiết bị vào ${props.mode === "create" ? props.roomCode : ""}`}
        {row && (
          <span className="ml-2 font-normal text-muted">
            Hiện tại: {EQUIPMENT_STATUS[row.status].label} · {row.roomCode}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <label className={labelCls}>
          Tên thiết bị
          <input {...register("name")} className={fieldCls} placeholder="Ví dụ: Máy chiếu Epson EB-X51" aria-invalid={errors.name ? true : undefined} />
          {errors.name && <span className="font-normal text-danger-strong">{errors.name.message}</span>}
        </label>
        {row && (
          <label className={labelCls}>
            Phòng
            <select {...register("roomCode")} className={fieldCls}>
              {FLOORS.map((f) => (
                <optgroup key={f} label={`Tầng ${f}`}>
                  {ROOM_CELLS.filter((c) => c.floor === f).map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        )}
        <label className={labelCls}>
          Trạng thái
          <select {...register("status")} className={fieldCls}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {EQUIPMENT_STATUS[s].label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {row && <p className="text-[12px] text-muted">Chuyển phòng giữ nguyên mã thiết bị – nhãn QR đã dán vẫn dùng được.</p>}
      {(warn || error) && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
          {warn ?? error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className={`${btn} ${warn ? "bg-danger" : "bg-brand"} text-white`}>
          {warn ? "Vẫn lưu" : row ? "Lưu thay đổi" : "Thêm thiết bị"}
        </button>
        <button type="button" disabled={busy} onClick={props.onCancel} className={`${btn} border border-line-strong bg-white text-ink`}>
          Huỷ
        </button>
      </div>
    </form>
  );
}
