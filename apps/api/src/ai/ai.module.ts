import { Controller, Get, Injectable, Logger, Module, type OnApplicationBootstrap, type OnApplicationShutdown } from "@nestjs/common";
import { Queue, Worker } from "bullmq";
import { Redis } from "ioredis";
import { and, desc, eq, gte, lte, ne, sql } from "drizzle-orm";
import { Roles } from "../auth/auth.js";
import { AREA } from "../admin/admin.module.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { deadlineCalculator } from "../db/settings.js";
import { auditLogs, categories, equipment, incidents, messages, outboxEvents, rooms, slaPolicies, type CategoryCode } from "../db/schema.js";
import { OutboxRelay, RealtimeModule } from "../realtime/realtime.module.js";
import { PRIORITY_VI } from "../domain/labels.js";
import { classify, DEFAULT_TIMEOUT_MS, type AiResult, type RoomInfo } from "./classify.js";
import { GeminiClient, type LlmClient } from "./gemini.js";

const ACTOR = "AI phân loại";

/** Dựng client từ biến môi trường. AI_PROVIDER trống → null: hệ thống chỉ dùng luật dự phòng */
function clientFromEnv(log: Logger): LlmClient | null {
  const provider = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (!provider) return null;
  if (provider !== "gemini") {
    log.warn(`AI_PROVIDER="${provider}" chưa hỗ trợ – chỉ dùng luật dự phòng`);
    return null;
  }
  const key = process.env.AI_API_KEY?.trim();
  if (!key) {
    log.warn("Thiếu AI_API_KEY – chỉ dùng luật dự phòng");
    return null;
  }
  return new GeminiClient(key, process.env.AI_MODEL?.trim() || undefined, process.env.AI_THINKING_LEVEL?.trim() || undefined);
}

/** Giữ client LLM theo cấu hình; mọi lời gọi đi qua `classify` (timeout + luật dự phòng) */
@Injectable()
export class AiClassifier {
  private readonly log = new Logger("AiClassifier");
  private client: LlmClient | null = clientFromEnv(this.log);
  readonly timeoutMs = Number(process.env.AI_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS);

  get enabled() {
    return this.client !== null;
  }

  /** "gemini/…" hoặc "off" – hiện ở /health */
  get provider() {
    return this.client?.label ?? "off";
  }

  /** Thay client lúc chạy – test dùng client giả, không gọi LLM thật */
  useClient(client: LlmClient | null) {
    this.client = client;
  }

  classify(text: string, room: RoomInfo, cats: Parameters<typeof classify>[2], categoryHint?: CategoryCode): Promise<AiResult> {
    return classify(text, room, cats, { client: this.client, timeoutMs: this.timeoutMs, categoryHint });
  }
}

export type AiRunResult = "applied" | "fallback" | "stale" | "skipped";

/**
 * Phân loại lại một sự cố vừa tạo bằng LLM (sự cố đã có phân loại theo luật từ lúc tạo).
 * - Gọi LLM NGOÀI transaction (không giữ khoá dòng trong lúc chờ mạng).
 * - Ghi kết quả trong một transaction: khoá dòng, chỉ áp dụng khi sự cố còn NEW và chưa ai sửa
 *   (version không đổi), đổi hạn SLA nếu mức ưu tiên đổi, kèm tin hệ thống + outbox `incident.classified` + audit `ai.classify`.
 * - LLM lỗi/quá giờ/sai JSON: giữ phân loại theo luật, chỉ ghi audit lý do.
 */
@Injectable()
export class AiService {
  constructor(
    @InjectDb() private readonly db: Db,
    private readonly classifier: AiClassifier,
  ) {}

  async run(id: string): Promise<AiRunResult> {
    if (!this.classifier.enabled) return "skipped";
    const [row] = await this.db
      .select({ inc: incidents, room: rooms })
      .from(incidents)
      .innerJoin(rooms, eq(rooms.code, incidents.roomCode))
      .where(eq(incidents.id, id))
      .limit(1);
    // Đã có kết quả LLM hoặc quản lý đã duyệt (FR-AI-04) → không phân loại lại
    if (!row || row.inc.status !== "NEW" || row.inc.aiSource !== "RULE_FALLBACK" || row.inc.classificationReviewedAt) return "skipped";
    const { inc, room } = row;
    const cats = await this.db.select().from(categories);
    const r = await this.classifier.classify(`${inc.title}\n${inc.description}`, room, cats);

    return this.db.transaction(async (tx) => {
      const audit = (diff: Record<string, unknown>) =>
        tx.insert(auditLogs).values({ actorId: null, actorLabel: ACTOR, action: "ai.classify", objectType: "incident", objectId: id, diff });
      const meta = { source: r.source, model: r.model, latencyMs: r.latencyMs };

      if (r.source !== "LLM") {
        await audit({ ...meta, applied: false, error: r.error });
        return "fallback";
      }
      const [cur] = await tx.select().from(incidents).where(eq(incidents.id, id)).limit(1).for("update");
      if (!cur || cur.status !== "NEW" || cur.version !== inc.version || cur.classificationReviewedAt) {
        const reason = cur?.classificationReviewedAt ? "Quản lý đã duyệt phân loại trong lúc AI phân tích" : "Sự cố đã thay đổi trong lúc AI phân tích";
        await audit({ ...meta, applied: false, error: reason, suggested: { category: r.category, priority: r.priority } });
        return "stale";
      }

      let slaDeadline = cur.slaDeadline;
      if (r.priority !== cur.priority) {
        const [policy] = await tx.select().from(slaPolicies).where(eq(slaPolicies.priority, r.priority)).limit(1);
        slaDeadline = (await deadlineCalculator(tx))(cur.createdAt, policy?.minutes ?? 1440, r.priority);
      }
      const [u] = await tx
        .update(incidents)
        .set({
          category: r.category,
          priority: r.priority,
          aiSource: "LLM",
          aiConfidence: r.confidence,
          aiNote: r.note,
          aiHint: r.hint,
          slaDeadline,
          version: cur.version + 1,
          updatedAt: new Date(),
        })
        .where(eq(incidents.id, id))
        .returning();

      const changed = r.category !== cur.category || r.priority !== cur.priority;
      if (changed) {
        const name = cats.find((c) => c.code === r.category)?.name ?? r.category;
        await tx.insert(messages).values({ incidentId: id, kind: "SYSTEM", text: `AI phân loại lại: ${name} · mức ${PRIORITY_VI[r.priority]}` });
      }
      await tx.insert(outboxEvents).values({
        type: "incident.classified",
        aggregateId: id,
        payload: {
          incidentId: id,
          reporterId: cur.reporterId,
          assigneeId: cur.assigneeId,
          category: r.category,
          priority: r.priority,
          previous: { category: cur.category, priority: cur.priority },
          aiSource: "LLM",
          confidence: r.confidence,
          slaDeadline: slaDeadline.toISOString(),
          version: u.version,
        },
      });
      await audit({
        ...meta,
        applied: true,
        confidence: r.confidence,
        category: [cur.category, r.category],
        priority: [cur.priority, r.priority],
        ...(slaDeadline !== cur.slaDeadline ? { slaDeadline: [cur.slaDeadline.toISOString(), slaDeadline.toISOString()] } : {}),
      });
      return "applied";
    });
  }
}

/**
 * Hướng sự kiện: `incident.created` đã phát (sau commit) → job `ai-classify` trên BullMQ.
 * jobId theo mã sự cố nên phát lại/bù sự kiện không tạo job trùng. Không có Redis → chạy nền ngay trong tiến trình.
 * POST /incidents không chờ LLM: trả về ngay với phân loại theo luật, kết quả AI tới sau qua realtime.
 */
@Injectable()
export class AiScheduler implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly log = new Logger("AiScheduler");
  private queue?: Queue;
  private worker?: Worker;
  private readonly clients: Redis[] = [];

  constructor(
    private readonly ai: AiService,
    private readonly classifier: AiClassifier,
    private readonly relay: OutboxRelay,
  ) {}

  get mode() {
    return !this.classifier.enabled ? "off" : this.queue ? "bullmq" : "inline";
  }

  onApplicationBootstrap() {
    this.relay.onPublished((e) => (e.type === "incident.created" && this.classifier.enabled ? this.enqueue(e.incidentId) : undefined));
    const url = process.env.REDIS_URL;
    if (url && this.classifier.enabled) {
      const prefix = process.env.SLA_QUEUE_PREFIX ?? "dau";
      const [q, w] = [new Redis(url, { maxRetriesPerRequest: null }), new Redis(url, { maxRetriesPerRequest: null })];
      this.clients.push(q, w);
      this.queue = new Queue("ai-classify", { connection: q, prefix });
      this.worker = new Worker("ai-classify", async (job) => this.ai.run(String(job.data.incidentId)), {
        connection: w,
        prefix,
        concurrency: Number(process.env.AI_CONCURRENCY ?? 3),
      });
      this.worker.on("failed", (job, err) => this.log.warn(`Job ${job?.id} lỗi: ${err.message}`));
    }
    this.log.log(`AI phân loại: ${this.classifier.provider} · ${this.mode}`);
  }

  async onApplicationShutdown() {
    await this.worker?.close();
    await this.queue?.close();
    await Promise.all(this.clients.map((c) => c.quit().catch(() => undefined)));
  }

  async enqueue(id: string) {
    if (!this.queue) return this.ai.run(id);
    await this.queue.add(
      "classify",
      { incidentId: id },
      { jobId: `${id}_ai`, attempts: 3, backoff: { type: "exponential", delay: 2_000 }, removeOnComplete: 1000, removeOnFail: 1000 },
    );
  }
}

/** Gợi ý từ thống kê (không gọi LLM) cho Dashboard và màn Cảnh báo khẩn */
@Injectable()
export class InsightsService {
  constructor(@InjectDb() private readonly db: Db) {}

  async insights(now = new Date()) {
    const d30 = new Date(now.getTime() - 30 * 86_400_000);
    const d90 = new Date(now.getTime() - 90 * 86_400_000);
    const n = sql<number>`count(*)::int`;
    const [repeat, late, areas, emergency] = await Promise.all([
      // Thiết bị hỏng lặp lại
      this.db
        .select({ code: equipment.code, name: equipment.name, roomCode: equipment.roomCode, n })
        .from(incidents)
        .innerJoin(equipment, eq(equipment.code, incidents.equipmentCode))
        .where(gte(incidents.createdAt, d90))
        .groupBy(equipment.code)
        .having(sql`count(*) >= 2`)
        .orderBy(desc(n))
        .limit(2),
      // Danh mục hay trễ SLA
      this.db
        .select({
          code: incidents.category,
          name: categories.name,
          team: categories.team,
          n,
          late: sql<number>`count(*) FILTER (WHERE ${incidents.escalationLevel} > 0 OR ${incidents.resolvedAt} > ${incidents.slaDeadline})::int`,
        })
        .from(incidents)
        .innerJoin(categories, eq(categories.code, incidents.category))
        .where(gte(incidents.createdAt, d30))
        .groupBy(incidents.category, categories.name, categories.team)
        .having(sql`count(*) >= 2`),
      // Khu vực nhiều sự cố nhất
      this.db
        .select({ area: AREA, n })
        .from(incidents)
        .innerJoin(rooms, eq(rooms.code, incidents.roomCode))
        .where(gte(incidents.createdAt, d30))
        .groupBy(AREA)
        .orderBy(desc(n)),
      this.db
        .select({ inc: incidents, floor: rooms.floor, block: rooms.block })
        .from(incidents)
        .innerJoin(rooms, eq(rooms.code, incidents.roomCode))
        .where(and(eq(incidents.priority, "EMERGENCY"), ne(incidents.status, "RESOLVED")))
        .orderBy(desc(incidents.createdAt))
        .limit(1),
    ]);

    const suggestions: { kind: "equipment" | "sla" | "area"; text: string }[] = [];
    for (const e of repeat)
      suggestions.push({ kind: "equipment", text: `${e.name} ${e.roomCode} hỏng ${e.n} lần trong 90 ngày — đề xuất kiểm tra tổng thể hoặc thay thế thay vì sửa tiếp.` });
    const worst = late.map((c) => ({ ...c, rate: c.late / c.n })).filter((c) => c.rate >= 0.25).sort((a, b) => b.rate - a.rate)[0];
    if (worst)
      suggestions.push({ kind: "sla", text: `${Math.round(worst.rate * 100)}% sự cố ${worst.name.toLowerCase()} quá hạn SLA trong 30 ngày — cân nhắc bổ sung nhân lực ${worst.team}.` });
    const total = areas.reduce((s, a) => s + a.n, 0);
    if (areas[0] && areas[0].n >= 3)
      suggestions.unshift({
        kind: "area",
        text: `${areas[0].area} có nhiều sự cố nhất (${areas[0].n}/${total} trong 30 ngày) — nên rà soát thiết bị thường hỏng và bố trí lịch bảo trì.`,
      });

    let emergencyInfo = null;
    const em = emergency[0];
    if (em) {
      const WINDOW_MIN = 15;
      const from = new Date(em.inc.createdAt.getTime() - WINDOW_MIN * 60_000);
      const to = new Date(em.inc.createdAt.getTime() + WINDOW_MIN * 60_000);
      const [{ nearby }] = await this.db
        .select({ nearby: n })
        .from(incidents)
        .innerJoin(rooms, eq(rooms.code, incidents.roomCode))
        .where(
          and(
            ne(incidents.id, em.inc.id),
            eq(rooms.floor, em.floor),
            eq(rooms.block, em.block),
            gte(incidents.createdAt, from),
            lte(incidents.createdAt, to),
          ),
        );
      emergencyInfo = {
        id: em.inc.id,
        title: em.inc.title,
        roomCode: em.inc.roomCode,
        floor: em.floor,
        category: em.inc.category,
        confidence: em.inc.aiConfidence,
        source: em.inc.aiSource,
        note: em.inc.aiNote,
        /** Báo cáo khác cùng tầng, cùng khối trong ±15 phút + báo cáo trùng đã gộp */
        related: nearby + em.inc.duplicates,
        windowMin: WINDOW_MIN,
        createdAt: em.inc.createdAt.toISOString(),
      };
    }
    return { suggestions: suggestions.slice(0, 3), emergency: emergencyInfo };
  }
}

@Controller("ai")
@Roles("MANAGER")
export class AiController {
  constructor(private readonly insights: InsightsService) {}

  /** GET /ai/insights – đề xuất tối ưu (Dashboard) + phân tích báo cáo khẩn mới nhất (màn Cảnh báo) */
  @Get("insights")
  get() {
    return this.insights.insights();
  }
}

@Module({
  imports: [RealtimeModule],
  controllers: [AiController],
  providers: [AiClassifier, AiService, AiScheduler, InsightsService],
  exports: [AiClassifier, AiService, AiScheduler],
})
export class AiModule {}
