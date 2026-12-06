import { Injectable, Logger, Module, type OnApplicationBootstrap, type OnApplicationShutdown } from "@nestjs/common";
import { Queue, Worker } from "bullmq";
import { Redis } from "ioredis";
import { and, eq, inArray, lte, or, sql } from "drizzle-orm";
import { type Db, InjectDb, type Tx } from "../db/db.module.js";
import { auditLogs, incidentStatusEvents, incidents, messages, outboxEvents } from "../db/schema.js";
import { ESCALATE_AFTER_MS, ESCALATION_TARGET, SLA_RUNNING, dueStep, planSla, type SlaStep } from "../domain/sla.js";
import { OutboxRelay, RealtimeModule, type OutgoingEvent } from "../realtime/realtime.module.js";

const ACTOR = "SLA engine";
const clock = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Ho_Chi_Minh" });

async function emit(tx: Tx, type: string, incidentId: string, payload: Record<string, unknown>) {
  await tx.insert(outboxEvents).values({ type, aggregateId: incidentId, payload: { incidentId, ...payload } });
}

async function audit(tx: Tx, action: string, id: string, diff: Record<string, unknown>) {
  await tx.insert(auditLogs).values({ actorId: null, actorLabel: ACTOR, action, objectType: "incident", objectId: id, diff });
}

/**
 * Thực thi các bước SLA trên CSDL. Mỗi bước:
 * - khoá dòng (FOR UPDATE) rồi kiểm tra lại bằng `dueStep` → gọi lặp, gọi trễ, job cũ của hạn đã đổi… đều vô hại;
 * - ghi thay đổi + lịch sử + tin hệ thống + outbox + audit trong cùng một transaction.
 */
@Injectable()
export class SlaService {
  constructor(@InjectDb() private readonly db: Db) {}

  /** Chạy bước đang đến hạn của một sự cố; trả về bước đã chạy (null = không có gì) */
  async run(id: string, now = new Date()): Promise<SlaStep | null> {
    return this.db.transaction(async (tx) => {
      const [inc] = await tx.select().from(incidents).where(eq(incidents.id, id)).limit(1).for("update");
      if (!inc) return null;
      const step = dueStep(inc, now);
      if (!step) return null;
      const who = { reporterId: inc.reporterId, assigneeId: inc.assigneeId };

      if (step === "warn") {
        await tx.update(incidents).set({ slaWarnedAt: now }).where(eq(incidents.id, id));
        await tx.insert(messages).values({ incidentId: id, kind: "SYSTEM", text: `Đã dùng 75% thời hạn SLA – hạn xử lý ${clock.format(inc.slaDeadline)}` });
        await emit(tx, "incident.sla_warning", id, { assigneeId: inc.assigneeId, slaDeadline: inc.slaDeadline.toISOString() });
        await audit(tx, "sla.warn", id, { slaDeadline: inc.slaDeadline.toISOString() });
        return step;
      }

      if (step === "breach") {
        // Quản lý có thể đã chuyển cấp thủ công trước hạn (FR-SLA-08) – không hạ bậc
        const level = Math.max(1, inc.escalationLevel);
        const note = level === 1 ? "Quá hạn SLA – chuyển cấp bậc 1 (trưởng tổ)" : `Quá hạn SLA – đã ở bậc ${level} (${ESCALATION_TARGET[2]})`;
        const [u] = await tx
          .update(incidents)
          .set({ status: "OVERDUE", escalationLevel: level, version: inc.version + 1, updatedAt: now })
          .where(eq(incidents.id, id))
          .returning();
        await tx.insert(incidentStatusEvents).values({ incidentId: id, from: inc.status, to: "OVERDUE", actorLabel: ACTOR, note, at: now });
        await tx.insert(messages).values({ incidentId: id, kind: "SYSTEM", text: note });
        await emit(tx, "incident.status_changed", id, { from: inc.status, to: "OVERDUE", ...who, version: u.version, escalationLevel: level });
        await audit(tx, "sla.breach", id, { status: [inc.status, "OVERDUE"], escalationLevel: [inc.escalationLevel, level] });
        return step;
      }

      const note = `Quá hạn ${ESCALATE_AFTER_MS / 3_600_000} giờ – chuyển cấp bậc 2 (Phòng Quản trị)`;
      const [u] = await tx.update(incidents).set({ escalationLevel: 2, version: inc.version + 1, updatedAt: now }).where(eq(incidents.id, id)).returning();
      await tx.insert(messages).values({ incidentId: id, kind: "SYSTEM", text: note });
      await emit(tx, "incident.escalated", id, { ...who, escalationLevel: 2, version: u.version });
      await audit(tx, "sla.escalate", id, { escalationLevel: [inc.escalationLevel, 2] });
      return step;
    });
  }

  /**
   * Vòng quét đối soát: tìm mọi sự cố có bước SLA đã đến hạn và chạy.
   * Là lưới an toàn khi Redis mất job hoặc API tắt đúng lúc đến hạn – job BullMQ cho đúng giờ, vòng quét đảm bảo không sót.
   */
  async sweep(now = new Date()) {
    const warnAt = sql`${incidents.createdAt} + (${incidents.slaDeadline} - ${incidents.createdAt}) * 0.75`;
    const rows = await this.db
      .select({ id: incidents.id })
      .from(incidents)
      .where(
        or(
          and(inArray(incidents.status, SLA_RUNNING), or(lte(incidents.slaDeadline, now), and(sql`${incidents.slaWarnedAt} IS NULL`, sql`${warnAt} <= ${now}`))),
          and(eq(incidents.status, "OVERDUE"), sql`${incidents.escalationLevel} < 2`, lte(incidents.slaDeadline, new Date(now.getTime() - ESCALATE_AFTER_MS))),
        ),
      )
      .limit(500);
    const done: Record<SlaStep, number> = { warn: 0, breach: 0, escalate: 0 };
    for (const { id } of rows) {
      const step = await this.run(id, now);
      if (step) done[step]++;
    }
    return done;
  }
}

/** BullMQ 6 chạy ESM cần client ioredis dựng sẵn; worker cần maxRetriesPerRequest = null (lệnh chặn) */
const redisClient = (url: string) => new Redis(url, { maxRetriesPerRequest: null });

/**
 * Lên lịch SLA:
 * - Mỗi sự kiện sự cố đã phát (outbox) → đặt 3 job trễ (75%, hạn, hạn + 2 giờ) trên BullMQ.
 *   jobId gồm mã sự cố + bước + mốc giờ: đặt lại khi hạn không đổi thì BullMQ bỏ qua (không trùng);
 *   hạn đổi (sau tạm hoãn) thì sinh job mới, job cũ chạy ra không làm gì vì SlaService kiểm tra lại.
 * - Không có REDIS_URL: chỉ dùng vòng quét (chậm hơn tối đa SLA_SWEEP_MS nhưng không sót).
 */
@Injectable()
export class SlaScheduler implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly log = new Logger("SlaEngine");
  private queue?: Queue;
  private worker?: Worker;
  private timer?: NodeJS.Timeout;
  private readonly clients: Redis[] = [];

  constructor(
    private readonly sla: SlaService,
    private readonly relay: OutboxRelay,
    @InjectDb() private readonly db: Db,
  ) {}

  get mode() {
    return this.queue ? "bullmq" : "sweep";
  }

  async onApplicationBootstrap() {
    const url = process.env.REDIS_URL;
    if (url) {
      const prefix = process.env.SLA_QUEUE_PREFIX ?? "dau";
      const [q, w] = [redisClient(url), redisClient(url)];
      this.clients.push(q, w);
      this.queue = new Queue("sla", { connection: q, prefix });
      this.worker = new Worker("sla", async (job) => this.sla.run(String(job.data.incidentId)), { connection: w, prefix, concurrency: 5 });
      this.worker.on("failed", (job, err) => this.log.warn(`Job ${job?.id} lỗi: ${err.message}`));
      this.relay.onPublished((e) => this.onEvent(e));
    }
    const ms = Number(process.env.SLA_SWEEP_MS ?? 60_000);
    if (ms > 0) {
      void this.sweepSafe();
      this.timer = setInterval(() => void this.sweepSafe(), ms);
    }
    this.log.log(`SLA engine: ${this.mode}${ms > 0 ? ` + quét mỗi ${ms / 1000}s` : ""}`);
  }

  async onApplicationShutdown() {
    clearInterval(this.timer);
    await this.worker?.close();
    await this.queue?.close();
    await Promise.all(this.clients.map((c) => c.quit().catch(() => undefined)));
  }

  private async sweepSafe() {
    try {
      const r = await this.sla.sweep();
      if (r.warn + r.breach + r.escalate) this.log.log(`Quét SLA: nhắc ${r.warn}, quá hạn ${r.breach}, chuyển cấp ${r.escalate}`);
    } catch (err) {
      this.log.error(`Quét SLA lỗi: ${String(err)}`);
    }
  }

  private async onEvent(e: OutgoingEvent) {
    if (e.type.startsWith("incident.")) await this.schedule(e.incidentId);
  }

  /** Đặt các job còn lại cho một sự cố; trả về số job đã gửi lên hàng đợi */
  async schedule(id: string, now = Date.now()) {
    if (!this.queue) return 0;
    const [inc] = await this.db.select().from(incidents).where(eq(incidents.id, id)).limit(1);
    if (!inc || !(SLA_RUNNING.includes(inc.status) || inc.status === "OVERDUE")) return 0;
    const plan = planSla(inc.createdAt, inc.slaDeadline);
    const steps = (["warn", "breach", "escalate"] as const).filter((s) => !(s === "warn" && inc.slaWarnedAt));
    await this.queue.addBulk(
      steps.map((step) => ({
        name: step,
        data: { incidentId: id },
        opts: {
          jobId: `${id}_${step}_${plan[step].getTime()}`,
          delay: Math.max(0, plan[step].getTime() - now),
          attempts: 5,
          backoff: { type: "exponential", delay: 2_000 },
          removeOnComplete: 1000,
          removeOnFail: 1000,
        },
      })),
    );
    return steps.length;
  }
}

@Module({
  imports: [RealtimeModule],
  providers: [SlaService, SlaScheduler],
  exports: [SlaService, SlaScheduler],
})
export class SlaModule {}
