/**
 * Client LLM tối giản qua REST (fetch), không thêm SDK.
 * Gemini API: POST /v1beta/models/{model}:generateContent, khoá ở header x-goog-api-key,
 * ép JSON bằng generationConfig.responseMimeType + responseJsonSchema.
 */

export interface LlmRequest {
  system: string;
  prompt: string;
  /** JSON Schema của câu trả lời (Gemini ép đầu ra theo schema này) */
  schema: Record<string, unknown>;
}

/** Hợp đồng chung cho nhà cung cấp LLM – test dùng client giả cùng giao diện */
export interface LlmClient {
  /** "gemini/gemini-flash-latest" – ghi vào audit */
  readonly label: string;
  /** Trả chuỗi JSON thô; lỗi mạng/HTTP thì ném lỗi */
  complete(req: LlmRequest, signal: AbortSignal): Promise<string>;
}

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
}

export class GeminiClient implements LlmClient {
  constructor(
    private readonly apiKey: string,
    readonly model = "gemini-flash-latest",
    /** Mức suy luận của dòng Gemini 3 ("minimal" | "low"…); bỏ trống = mặc định của model */
    private readonly thinkingLevel?: string,
    private readonly baseUrl = "https://generativelanguage.googleapis.com/v1beta",
  ) {}

  get label() {
    return `gemini/${this.model}`;
  }

  async complete(req: LlmRequest, signal: AbortSignal): Promise<string> {
    const res = await fetch(`${this.baseUrl}/models/${encodeURIComponent(this.model)}:generateContent`, {
      method: "POST",
      signal,
      headers: { "content-type": "application/json", "x-goog-api-key": this.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: req.system }] },
        contents: [{ role: "user", parts: [{ text: req.prompt }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
          responseJsonSchema: req.schema,
          ...(this.thinkingLevel ? { thinkingConfig: { thinkingLevel: this.thinkingLevel } } : {}),
        },
      }),
    });
    // Không đưa nội dung lỗi dài vào log/audit – chỉ mã HTTP và câu thông báo
    if (!res.ok) {
      const body = await res.text();
      let msg = body;
      try {
        msg = (JSON.parse(body) as { error?: { message?: string } }).error?.message ?? body;
      } catch {
        // không phải JSON – giữ nguyên văn bản
      }
      throw new Error(`Gemini HTTP ${res.status}: ${msg.replace(/\s+/g, " ").trim().slice(0, 160)}`);
    }
    const data = (await res.json()) as GeminiResponse;
    const text = (data.candidates?.[0]?.content?.parts ?? [])
      .filter((p) => !p.thought && p.text)
      .map((p) => p.text)
      .join("");
    if (!text) throw new Error(`Gemini không trả nội dung (${data.candidates?.[0]?.finishReason ?? data.promptFeedback?.blockReason ?? "rỗng"})`);
    return text;
  }
}
