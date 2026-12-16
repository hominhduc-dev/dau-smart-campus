import {
  Injectable,
  Logger,
  Module,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import {
  ConnectedSocket,
  MessageBody,
  type OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { and, asc, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import type { Server, Socket } from "socket.io";
import type { AuthUser, JwtClaims } from "../auth/auth.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { incidents, outboxEvents, users } from "../db/schema.js";

export interface OutgoingEvent {
  id: number;
  type: string;
  incidentId: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

type OutboxRow = typeof outboxEvents.$inferSelect;
const toOutgoing = (e: OutboxRow): OutgoingEvent => ({
  id: e.id,
  type: e.type,
  incidentId: e.aggregateId,
  payload: e.payload,
  createdAt: e.createdAt.toISOString(),
});

/** Phòng Socket.IO nhận một sự kiện: quản lý + vai trò được nhắm (`audienceRoles`) + người liên quan (`audienceIds`, sự cố) */
export function audienceOf(payload: Record<string, unknown>, followerIds: string[] = []): string[] {
  // Thông báo/cảnh báo/sự kiện công khai phát cho mọi vai trò
  if (payload.broadcast === true) return ["role:STUDENT", "role:LECTURER", "role:TECHNICIAN", "role:MANAGER"];
  // followerIds: người báo trùng đã gộp vào sự cố (FR-REP-07) – relay đọc từ bảng incidents lúc phát
  // audienceIds: thông báo/sự kiện gửi tới từng người dùng cụ thể (FR-ALERT-06, đặt phòng, điểm danh…)
  // audienceRoles: sự kiện gửi tới nhóm vai trò cụ thể (vd. TECHNICIAN cho bảo trì định kỳ)
  const targeted = Array.isArray(payload.audienceIds) ? payload.audienceIds : [];
  const roles = Array.isArray(payload.audienceRoles)
    ? payload.audienceRoles.filter((r): r is string => typeof r === "string").map((r) => `role:${r}`)
    : [];
  const ids = [payload.reporterId, payload.assigneeId, payload.previousAssigneeId, ...followerIds, ...targeted].filter((x): x is string => typeof x === "string");
  return [...new Set(["role:MANAGER", ...roles, ...ids.map((id) => `user:${id}`)])];
}

/**
 * Cổng realtime. Client kết nối với `auth: { token }` (JWT như REST).
 * Sự kiện phát ra tên "event". Khi kết nối lại, client gửi "sync" kèm id sự kiện cuối đã nhận
 * để lấy các sự kiện bị lỡ trong lúc mất mạng.
 */
@WebSocketGateway({ cors: { origin: process.env.WEB_ORIGIN?.split(",") ?? true } })
export class EventsGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Server;
  private readonly log = new Logger("Realtime");

  constructor(
    private readonly jwt: JwtService,
    @InjectDb() private readonly db: Db,
  ) {}

  async handleConnection(client: Socket) {
    const token = (client.handshake.auth as { token?: unknown })?.token;
    try {
      if (typeof token !== "string") throw new Error("no token");
      const c = await this.jwt.verifyAsync<JwtClaims>(token);
      // Vai trò và trạng thái lấy từ DB: tài khoản bị khoá không kết nối được dù JWT còn hạn
      const [u] = await this.db.select({ role: users.role, active: users.active }).from(users).where(eq(users.id, c.sub)).limit(1);
      if (!u?.active) throw new Error("locked");
      const user: AuthUser = { id: c.sub, role: u.role, name: c.name };
      client.data.user = user;
      await client.join([`user:${user.id}`, `role:${user.role}`]);
      client.emit("ready", { userId: user.id });
    } catch {
      client.emit("auth_error", { message: "Phiên đăng nhập không hợp lệ" });
      client.disconnect(true);
    }
  }

  /** Bù sự kiện bị lỡ: trả các sự kiện đã phát có id > afterId mà người dùng được xem */
  @SubscribeMessage("sync")
  async sync(@ConnectedSocket() client: Socket, @MessageBody() body: { afterId?: number }) {
    const user = client.data.user as AuthUser | undefined;
    if (!user) return [];
    const afterId = Number.isSafeInteger(body?.afterId) ? Number(body.afterId) : 0;
    const visible =
      user.role === "MANAGER"
        ? undefined
        : or(
            inArray(
              outboxEvents.aggregateId,
              this.db
                .select({ id: incidents.id })
                .from(incidents)
                .where(or(eq(incidents.reporterId, user.id), eq(incidents.assigneeId, user.id), sql`${user.id} = ANY(${incidents.followerIds})`)),
            ),
            sql`(${outboxEvents.payload}->>'broadcast') = 'true'`,
            sql`jsonb_exists(${outboxEvents.payload}->'audienceIds', ${user.id})`,
            sql`jsonb_exists(${outboxEvents.payload}->'audienceRoles', ${user.role})`,
          );
    const rows = await this.db
      .select()
      .from(outboxEvents)
      .where(and(gt(outboxEvents.id, afterId), sql`${outboxEvents.publishedAt} IS NOT NULL`, visible))
      .orderBy(asc(outboxEvents.id))
      .limit(500);
    return rows.map(toOutgoing);
  }

  publish(e: OutgoingEvent, followerIds: string[] = []) {
    this.server?.to(audienceOf(e.payload, followerIds)).emit("event", e);
    // Tài khoản vừa bị khoá (FR-AUTH-06): ngắt kết nối realtime đang mở, kết nối lại sẽ bị từ chối
    if (e.type === "user.updated" && e.payload.active === false && typeof e.payload.userId === "string") {
      this.server?.in(`user:${e.payload.userId}`).disconnectSockets(true);
    }
  }

  logLag(e: OutboxRow) {
    this.log.debug(`${e.type} #${e.id} phát sau ${Date.now() - e.createdAt.getTime()} ms`);
  }
}

/**
 * Relay của transactional outbox: đọc sự kiện chưa phát (FOR UPDATE SKIP LOCKED để chạy nhiều
 * instance song song không phát trùng), phát qua Socket.IO, rồi đánh dấu đã phát.
 * Nếu tiến trình chết giữa chừng, transaction rollback → sự kiện vẫn còn và được phát lại lần sau.
 */
@Injectable()
export class OutboxRelay implements OnApplicationBootstrap, OnApplicationShutdown {
  private timer?: NodeJS.Timeout;
  private running = false;
  private readonly log = new Logger("OutboxRelay");
  /** Module khác nghe sự kiện đã phát (ví dụ SLA engine lên lịch job) – chạy sau khi commit, lỗi không ảnh hưởng relay */
  private readonly listeners: ((e: OutgoingEvent) => unknown)[] = [];

  onPublished(fn: (e: OutgoingEvent) => unknown) {
    this.listeners.push(fn);
  }

  constructor(
    @InjectDb() private readonly db: Db,
    private readonly gateway: EventsGateway,
  ) {}

  onApplicationBootstrap() {
    const ms = Number(process.env.OUTBOX_POLL_MS ?? 200);
    if (ms > 0) this.timer = setInterval(() => void this.tick(), ms);
  }

  onApplicationShutdown() {
    clearInterval(this.timer);
  }

  /** Phát một lô sự kiện; trả số sự kiện đã phát (dùng trong test) */
  async tick(batch = 100): Promise<number> {
    if (this.running) return 0;
    this.running = true;
    try {
      return await this.db.transaction(async (tx) => {
        const rows = await tx
          .select()
          .from(outboxEvents)
          .where(isNull(outboxEvents.publishedAt))
          .orderBy(asc(outboxEvents.id))
          .limit(batch)
          .for("update", { skipLocked: true });
        const published: OutgoingEvent[] = [];
        // Người theo dõi của các sự cố trong lô (một truy vấn cho cả lô)
        const ids = [...new Set(rows.map((e) => e.aggregateId))];
        const followers = new Map(
          ids.length
            ? (await tx.select({ id: incidents.id, f: incidents.followerIds }).from(incidents).where(inArray(incidents.id, ids))).map((r) => [r.id, r.f])
            : [],
        );
        for (const e of rows) {
          try {
            this.gateway.publish(toOutgoing(e), followers.get(e.aggregateId) ?? []);
            published.push(toOutgoing(e));
            await tx.update(outboxEvents).set({ publishedAt: new Date(), attempts: e.attempts + 1 }).where(eq(outboxEvents.id, e.id));
            this.gateway.logLag(e);
          } catch (err) {
            await tx
              .update(outboxEvents)
              .set({ attempts: e.attempts + 1, lastError: String(err).slice(0, 500) })
              .where(eq(outboxEvents.id, e.id));
          }
        }
        return { count: rows.length, published };
      }).then(({ count, published }) => {
        for (const e of published) for (const fn of this.listeners) void Promise.resolve().then(() => fn(e)).catch((err) => this.log.warn(`Listener lỗi: ${String(err)}`));
        return count;
      });
    } catch (err) {
      this.log.error(`Relay lỗi: ${String(err)}`);
      return 0;
    } finally {
      this.running = false;
    }
  }
}

@Module({ providers: [EventsGateway, OutboxRelay], exports: [OutboxRelay, EventsGateway] })
export class RealtimeModule {}
