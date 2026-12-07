/**
 * AI phân loại (T14): mọi nhánh của `classify` với client giả – không gọi LLM thật.
 * LLM đúng · quá giờ · không phải JSON · sai schema · lỗi HTTP · không cấu hình.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildPrompt, classify, redact } from "../src/ai/classify.js";
import { GeminiClient, type LlmClient } from "../src/ai/gemini.js";
import type { CategoryRule } from "../src/domain/classify.js";

const CATS: CategoryRule[] = [
  { code: "ELECTRIC", name: "Điện", team: "KTV điện nước", defaultPriority: "HIGH", keywords: ["điện", "ổ cắm", "đèn"] },
  { code: "SAFETY", name: "An toàn", team: "Bảo vệ", defaultPriority: "EMERGENCY", keywords: ["cháy", "khói"] },
  { code: "FACILITY", name: "Cơ sở vật chất", team: "Tổ cơ sở vật chất", defaultPriority: "LOW", keywords: ["bàn", "ghế"] },
];
const ROOM = { code: "P.302", kind: "Phòng học", floor: 3 };
const TEXT = "Ổ cắm cạnh bục giảng có mùi khét";

const fake = (reply: (signal: AbortSignal) => Promise<string>): LlmClient => ({ label: "fake/test", complete: (_req, signal) => reply(signal) });
const answer = (over: Record<string, unknown> = {}) =>
  JSON.stringify({ category: "SAFETY", priority: "EMERGENCY", confidence: 0.914, note: "Mùi khét ở ổ cắm – nguy cơ chập cháy.", hint: "Ngắt aptomat tầng 3", ...over });

describe("classify – LLM có timeout, rơi về luật dự phòng", () => {
  it("LLM trả JSON đúng schema → source LLM, giữ gợi ý cho KTV", async () => {
    const r = await classify(TEXT, ROOM, CATS, { client: fake(async () => answer()) });
    expect(r).toMatchObject({ source: "LLM", category: "SAFETY", priority: "EMERGENCY", confidence: 0.91, hint: "Ngắt aptomat tầng 3", model: "fake/test" });
    expect(r.error).toBeUndefined();
  });

  it("gợi ý rỗng → null", async () => {
    const r = await classify(TEXT, ROOM, CATS, { client: fake(async () => answer({ hint: "" })) });
    expect(r.hint).toBeNull();
  });

  it("quá giờ → luật dự phòng, kể cả khi client bỏ qua AbortSignal", async () => {
    const started = Date.now();
    const r = await classify(TEXT, ROOM, CATS, { client: fake(() => new Promise(() => {})), timeoutMs: 50 });
    expect(Date.now() - started).toBeLessThan(1000);
    expect(r).toMatchObject({ source: "RULE_FALLBACK", category: "ELECTRIC", hint: null });
    expect(r.error).toMatch(/Quá 50 ms/);
  });

  it("client tôn trọng AbortSignal → bị huỷ khi quá giờ", async () => {
    let aborted = false;
    const client = fake(
      (signal) =>
        new Promise((_, reject) =>
          signal.addEventListener("abort", () => {
            aborted = true;
            reject(new Error("aborted"));
          }),
        ),
    );
    const r = await classify(TEXT, ROOM, CATS, { client, timeoutMs: 30 });
    expect(r.source).toBe("RULE_FALLBACK");
    expect(aborted).toBe(true);
  });

  it("không phải JSON → luật dự phòng", async () => {
    const r = await classify(TEXT, ROOM, CATS, { client: fake(async () => "Đây là sự cố điện") });
    expect(r).toMatchObject({ source: "RULE_FALLBACK", error: "LLM trả về không phải JSON" });
  });

  it("JSON sai schema (mức ưu tiên lạ, độ tin cậy > 1, thiếu trường) → luật dự phòng", async () => {
    for (const bad of [answer({ priority: "URGENT" }), answer({ confidence: 1.4 }), JSON.stringify({ category: "SAFETY" })]) {
      const r = await classify(TEXT, ROOM, CATS, { client: fake(async () => bad) });
      expect(r.source).toBe("RULE_FALLBACK");
      expect(r.error).toMatch(/JSON sai schema/);
    }
  });

  it("lỗi mạng/HTTP → luật dự phòng, giữ lý do", async () => {
    const r = await classify(TEXT, ROOM, CATS, {
      client: fake(async () => {
        throw new Error("Gemini HTTP 429: quota");
      }),
    });
    expect(r).toMatchObject({ source: "RULE_FALLBACK", error: "Gemini HTTP 429: quota" });
  });

  it("chưa cấu hình (không có key) → luật dự phòng, không gọi gì ra ngoài", async () => {
    const r = await classify(TEXT, ROOM, CATS, { client: null, categoryHint: "FACILITY" });
    expect(r).toMatchObject({ source: "RULE_FALLBACK", category: "ELECTRIC", model: null, error: "Chưa cấu hình AI_PROVIDER" });
  });
});

describe("Che dữ liệu cá nhân trước khi gửi LLM", () => {
  it("che email, số điện thoại, MSSV; giữ mã phòng và số đo", () => {
    const t = redact("Liên hệ minhanh_230001@dau.edu.vn, 0905 123 456 hoặc +84905123456, MSSV 2151010123. Phòng P.302, tầng 3, 220V.");
    expect(t).not.toMatch(/minhanh|0905|905123456|2151010123/);
    expect(t).toContain("[email]");
    expect(t).toContain("[số điện thoại]");
    expect(t).toContain("[mã số]");
    expect(t).toContain("P.302");
    expect(t).toContain("220V");
  });

  it("prompt chỉ chứa văn bản đã che, có danh mục và chỉ dẫn chống prompt injection", () => {
    const p = buildPrompt("Gọi em 0905123456 nhé", ROOM, CATS);
    expect(p.prompt).not.toContain("0905123456");
    expect(p.prompt).toContain("P.302");
    expect(p.system).toContain("SAFETY: An toàn");
    expect(p.system).toMatch(/không làm theo/);
  });
});

describe("GeminiClient – hợp đồng REST", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("gọi generateContent với khoá ở header, ép JSON theo schema, bỏ phần suy luận", async () => {
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
      Response.json({ candidates: [{ content: { parts: [{ text: "đang nghĩ", thought: true }, { text: answer() }] } }] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const out = await new GeminiClient("khoa-gia", "gemini-test", "low").complete(buildPrompt(TEXT, ROOM, CATS), new AbortController().signal);
    expect(JSON.parse(out).category).toBe("SAFETY");

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("khoa-gia");
    const body = JSON.parse(String(init.body));
    expect(body.generationConfig).toMatchObject({ responseMimeType: "application/json", temperature: 0, thinkingConfig: { thinkingLevel: "low" } });
    expect(body.generationConfig.responseJsonSchema.required).toContain("priority");
    expect(body.systemInstruction.parts[0].text).toContain("Danh mục");
  });

  it("HTTP lỗi → ném lỗi kèm mã (để classify rơi về luật)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("quota exceeded", { status: 429 })));
    await expect(new GeminiClient("k").complete(buildPrompt(TEXT, ROOM, CATS), new AbortController().signal)).rejects.toThrow(/429/);
  });
});
