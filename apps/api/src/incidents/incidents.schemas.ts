import { z } from "zod";
import { aiSourceEnum, categoryEnum, priorityEnum, statusEnum } from "../db/schema.js";

export const PhotoUrl = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine((u) => u.startsWith("/uploads/") || /^https:\/\//i.test(u), "URL ảnh không hợp lệ");

export const CreateIncidentBody = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(3).max(2000),
  roomCode: z.string().trim().min(1).max(60),
  equipmentCode: z.string().trim().max(40).optional(),
  categoryHint: z.enum(categoryEnum.enumValues).optional(),
  photos: z.number().int().min(0).max(10).default(0),
  photoUrls: z.array(PhotoUrl).max(10).default([]),
});
export type CreateIncident = z.infer<typeof CreateIncidentBody>;

export const TransitionBody = z.object({
  to: z.enum(statusEnum.enumValues),
  note: z.string().trim().max(1000).optional(),
  /** Phiên bản client đang thấy – có thì server từ chối nếu đã bị người khác đổi */
  version: z.number().int().min(0).optional(),
  /** KTV bắt đầu xử lý: nội dung QR vừa quét tại phòng (FR-LIFE-07) */
  presence: z.object({ qr: z.string().trim().min(1).max(300) }).optional(),
  /** KTV báo kết quả: vật tư, số ảnh, thời gian làm (FR-LIFE-08); ghi chú/lý do nằm ở `note` */
  report: z
    .object({
      materials: z
        .array(z.object({ name: z.string().trim().min(1).max(80), qty: z.number().int().min(1).max(999) }))
        .max(20)
        .default([]),
      photos: z.number().int().min(0).max(10).default(0),
      photoUrls: z.array(PhotoUrl).max(10).default([]),
      workMin: z.number().int().min(0).max(1440).optional(),
    })
    .optional(),
});
export type Transition = z.infer<typeof TransitionBody>;

export const AssignBody = z.object({ staffId: z.string().min(1).max(40) });
export const RatingBody = z.object({ stars: z.number().int().min(1).max(5) });
export const MessageBody = z.object({ text: z.string().trim().min(1).max(2000) });

/** Phân loại mà quản lý đang thấy – server so với bản hiện tại để không duyệt nhầm kết quả AI vừa đổi */
const ClassificationRef = z.object({
  category: z.enum(categoryEnum.enumValues),
  priority: z.enum(priorityEnum.enumValues),
  aiSource: z.enum(aiSourceEnum.enumValues),
});
export type ClassificationRef = z.infer<typeof ClassificationRef>;

export const ConfirmClassificationBody = z.object({ expected: ClassificationRef });
export const ReclassifyBody = z.object({
  category: z.enum(categoryEnum.enumValues),
  priority: z.enum(priorityEnum.enumValues),
  expected: ClassificationRef,
  /** Đồng ý lưu dù hạn SLA mới đã qua (sự cố sẽ chuyển Quá hạn ngay) */
  acknowledgePastDeadline: z.boolean().optional(),
});
export type Reclassify = z.infer<typeof ReclassifyBody>;

/** Chuyển cấp thủ công (FR-SLA-08): expectedLevel là bậc quản lý đang thấy – bấm lặp không nhảy hai bậc */
export const EscalateBody = z.object({
  reason: z.string().trim().min(5, "Lý do cần ít nhất 5 ký tự").max(300),
  expectedLevel: z.number().int().min(0).max(2),
});
export type Escalate = z.infer<typeof EscalateBody>;

export const ListQuery = z.object({
  status: z
    .string()
    .optional()
    .transform((v) => (v ? v.split(",") : undefined))
    .pipe(z.array(z.enum(statusEnum.enumValues)).optional()),
  /** detail=true: trả kèm history, messages, reports cho từng sự cố (thay cho N lần GET /incidents/:id) */
  detail: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

/** Khoá idempotency: 8–64 ký tự ASCII an toàn (UUID là phù hợp nhất) */
export const IdempotencyKey = z.string().regex(/^[A-Za-z0-9_-]{8,64}$/, "Idempotency-Key phải gồm 8–64 ký tự chữ, số, '-' hoặc '_'");
