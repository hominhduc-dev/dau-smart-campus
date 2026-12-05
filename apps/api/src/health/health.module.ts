import { Controller, Get, Module, ServiceUnavailableException } from "@nestjs/common";
import { sql } from "drizzle-orm";
import { Public } from "../auth/auth.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { SlaModule, SlaScheduler } from "../sla/sla.module.js";

@Controller("health")
export class HealthController {
  constructor(
    @InjectDb() private readonly db: Db,
    private readonly sla: SlaScheduler,
  ) {}

  /** Kiểm tra sống + kết nối DB + số sự kiện outbox còn chờ phát */
  @Public()
  @Get()
  async check() {
    try {
      const { rows } = await this.db.execute<{ pending: number }>(sql`SELECT count(*)::int AS pending FROM outbox_events WHERE published_at IS NULL`);
      return { status: "ok", db: "ok", outboxPending: rows[0]?.pending ?? 0, sla: this.sla.mode };
    } catch {
      throw new ServiceUnavailableException({ status: "error", db: "down" });
    }
  }
}

@Module({ imports: [SlaModule], controllers: [HealthController] })
export class HealthModule {}
