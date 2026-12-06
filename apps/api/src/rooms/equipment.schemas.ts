import { z } from "zod";
import { equipmentStatusEnum } from "../db/schema.js";

/** Mã thiết bị do server sinh: TB-<SLUG PHÒNG>-<số thứ tự>, ví dụ TB-P302-05 */
export const EquipmentCode = z.string().regex(/^TB-[A-Z0-9-]{1,60}$/, "Mã thiết bị dạng TB-P302-01");

const Status = z.enum(equipmentStatusEnum.enumValues);
const Name = z.string().trim().min(2, "Tên thiết bị tối thiểu 2 ký tự").max(80, "Tên thiết bị tối đa 80 ký tự");
const RoomCode = z.string().trim().min(1).max(60);

export const ListEquipmentQuery = z.object({ roomCode: RoomCode.optional() });

export const CreateEquipmentBody = z.object({
  roomCode: RoomCode,
  name: Name,
  status: Status.default("OK"),
});
export type CreateEquipment = z.infer<typeof CreateEquipmentBody>;

export const UpdateEquipmentBody = z
  .object({
    name: Name.optional(),
    roomCode: RoomCode.optional(),
    status: Status.optional(),
    /** Tên, trạng thái và phòng quản lý đang thấy – khác bản hiện tại thì 409 EQUIPMENT_CHANGED (giống D19) */
    expected: z.object({ name: Name, status: Status, roomCode: RoomCode }),
    /** Đã biết thiết bị còn sự cố đang mở mà vẫn đặt "Hoạt động" */
    acknowledgeOpenIncidents: z.boolean().optional(),
  })
  .refine((b) => b.name !== undefined || b.roomCode !== undefined || b.status !== undefined, { message: "Không có gì để cập nhật" });
export type UpdateEquipment = z.infer<typeof UpdateEquipmentBody>;
