/** Nhãn tiếng Việt dùng trong tin hệ thống và ghi chú (khớp apps/web/src/lib/labels.ts) */
import type { Priority } from "../db/schema.js";

export const PRIORITY_VI: Record<Priority, string> = { EMERGENCY: "Khẩn cấp", HIGH: "Cao", MEDIUM: "Trung bình", LOW: "Thấp" };

export const AI_SOURCE_VI = { LLM: "AI (LLM)", RULE_FALLBACK: "luật từ khoá", MANUAL: "sửa tay" } as const;
