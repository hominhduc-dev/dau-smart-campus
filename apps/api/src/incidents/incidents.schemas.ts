import { z } from "zod";
import { categoryEnum, statusEnum } from "../db/schema.js";

export const CreateIncidentBody = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(3).max(2000),
  roomCode: z.string().trim().min(1).max(60),
  equipmentCode: z.string().trim().max(40).optional(),
  categoryHint: z.enum(categoryEnum.enumValues).optional(),
  photos: z.number().int().min(0).max(10).default(0),
});
export type CreateIncident = z.infer<typeof CreateIncidentBody>;

export const TransitionBody = z.object({
  to: z.enum(statusEnum.enumValues),
  note: z.string().trim().max(500).optional(),
  /** Phiên bản client đang thấy – có thì server từ chối nếu đã bị người khác đổi */
  version: z.number().int().min(0).optional(),
});

export const AssignBody = z.object({ staffId: z.string().min(1).max(40) });
export const RatingBody = z.object({ stars: z.number().int().min(1).max(5) });
export const MessageBody = z.object({ text: z.string().trim().min(1).max(2000) });

export const ListQuery = z.object({
  status: z
    .string()
    .optional()
    .transform((v) => (v ? v.split(",") : undefined))
    .pipe(z.array(z.enum(statusEnum.enumValues)).optional()),
});

/** Khoá idempotency: 8–64 ký tự ASCII an toàn (UUID là phù hợp nhất) */
export const IdempotencyKey = z.string().regex(/^[A-Za-z0-9_-]{8,64}$/, "Idempotency-Key phải gồm 8–64 ký tự chữ, số, '-' hoặc '_'");
