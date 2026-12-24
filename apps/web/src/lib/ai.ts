import { categoryList } from "./categories";
import type { AiAnalysis, CategoryCode, Priority } from "./types";

/**
 * Luật dự phòng khi API LLM lỗi: dò từ khoá theo danh mục (cấu hình ở màn SLA & danh mục).
 * Backend thật: gọi LLM trước, timeout/lỗi thì dùng đúng hàm này.
 */
export function classifyByRules(text: string, hint?: CategoryCode): AiAnalysis {
  const t = text.toLowerCase();
  let best: { code: CategoryCode; hits: number; priority: Priority } | null = null;
  const cats = categoryList();
  for (const c of cats) {
    const hits = c.keywords.filter((k) => t.includes(k)).length;
    if (hits > 0 && (!best || hits > best.hits)) best = { code: c.code, hits, priority: c.defaultPriority };
  }
  const code = best?.code ?? hint ?? "FACILITY";
  const cat = cats.find((c) => c.code === code) ?? cats[0];
  let priority: Priority = best?.priority ?? cat.defaultPriority;
  if (/đang (học|diễn ra)|lớp đang/.test(t) && (priority === "MEDIUM" || priority === "LOW")) priority = "HIGH";
  return {
    category: code,
    priority,
    confidence: best ? Math.min(0.6 + best.hits * 0.1, 0.85) : 0.4,
    source: "RULE_FALLBACK",
    note: best
      ? `Khớp từ khoá danh mục "${cat.name}". Chuyển cho ${cat.team}.`
      : "Không khớp từ khoá nào – cần điều phối viên xem lại phân loại.",
  };
}
