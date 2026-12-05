/**
 * Luật dự phòng khi LLM lỗi hoặc quá thời gian: dò từ khoá theo danh mục (bảng categories).
 * Giữ cùng hành vi với apps/web/src/lib/ai.ts để kết quả demo khớp nhau.
 */
import type { CategoryCode, Priority } from "../db/schema.js";

export interface CategoryRule {
  code: CategoryCode;
  name: string;
  team: string;
  defaultPriority: Priority;
  keywords: string[];
}

export interface Classification {
  category: CategoryCode;
  priority: Priority;
  confidence: number;
  source: "LLM" | "RULE_FALLBACK";
  note: string;
}

export function classifyByRules(text: string, categories: CategoryRule[], hint?: CategoryCode): Classification {
  const t = text.toLowerCase();
  let best: { c: CategoryRule; hits: number } | null = null;
  for (const c of categories) {
    const hits = c.keywords.filter((k) => t.includes(k)).length;
    if (hits > 0 && (!best || hits > best.hits)) best = { c, hits };
  }
  const cat = best?.c ?? categories.find((c) => c.code === (hint ?? "FACILITY")) ?? categories[0];
  let priority: Priority = cat.defaultPriority;
  if (/đang (học|diễn ra)|lớp đang/.test(t) && (priority === "MEDIUM" || priority === "LOW")) priority = "HIGH";
  return {
    category: cat.code,
    priority,
    confidence: best ? Math.min(0.6 + best.hits * 0.1, 0.85) : 0.4,
    source: "RULE_FALLBACK",
    note: best
      ? `Khớp từ khoá danh mục "${cat.name}". Chuyển cho ${cat.team}.`
      : "Không khớp từ khoá nào – cần điều phối viên xem lại phân loại.",
  };
}
