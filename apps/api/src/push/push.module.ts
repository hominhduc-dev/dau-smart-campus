import { Body, Controller, Get, Headers, Injectable, Logger, Module, type OnApplicationBootstrap, type OnModuleInit, Post } from "@nestjs/common";
import { createRequire } from "node:module";
import { and, eq, inArray } from "drizzle-orm";
import type webpushType from "web-push";
const webpush = createRequire(import.meta.url)("web-push") as typeof webpushType;
import { z } from "zod";
import { type AuthUser, CurrentUser, Public } from "../auth/auth.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { pushSubscriptions } from "../db/schema.js";
import { type OutgoingEvent, OutboxRelay, RealtimeModule } from "../realtime/realtime.module.js";

const SubscribeBody = z.object({
  endpoint: z.url().max(1000),
  keys: z.object({
    p256dh: z.string().min(10).max(500),
    auth: z.string().min(6).max(200),
  }),
});

const UnsubscribeBody = z.object({
  endpoint: z.url().max(1000),
});

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

@Injectable()
export class PushService implements OnModuleInit, OnApplicationBootstrap {
  private readonly log = new Logger("Push");
  private enabled = false;

  constructor(
    @InjectDb() private readonly db: Db,
    private readonly relay: OutboxRelay,
  ) {}

  onModuleInit() {
    const pub = process.env.VAPID_PUBLIC_KEY?.trim();
    const priv = process.env.VAPID_PRIVATE_KEY?.trim();
    const subj = process.env.VAPID_SUBJECT?.trim() || "mailto:quantri@dau.edu.vn";
    if (pub && priv) {
      webpush.setVapidDetails(subj, pub, priv);
      this.enabled = true;
      this.log.log("Web Push (VAPID): enabled");
    } else {
      this.log.log("Web Push (VAPID): off (missing VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY)");
    }
  }

  onApplicationBootstrap() {
    this.relay.onPublished((e) => void this.handleEvent(e));
  }

  publicKey(): string | null {
    return this.enabled ? (process.env.VAPID_PUBLIC_KEY?.trim() ?? null) : null;
  }

  async subscribe(userId: string, body: z.infer<typeof SubscribeBody>, userAgent = "") {
    await this.db
      .insert(pushSubscriptions)
      .values({
        userId,
        endpoint: body.endpoint,
        p256dh: body.keys.p256dh,
        auth: body.keys.auth,
        userAgent: userAgent.slice(0, 300),
      })
      .onConflictDoUpdate({
        target: pushSubscriptions.endpoint,
        set: { userId, p256dh: body.keys.p256dh, auth: body.keys.auth, userAgent: userAgent.slice(0, 300) },
      });
    return { subscribed: true };
  }

  async unsubscribe(userId: string, endpoint: string) {
    await this.db.delete(pushSubscriptions).where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)));
    return { subscribed: false };
  }

  async sendToUsers(userIds: string[] | "all", payload: PushPayload): Promise<{ sent: number; removed: number }> {
    if (!this.enabled) return { sent: 0, removed: 0 };
    if (userIds !== "all" && userIds.length === 0) return { sent: 0, removed: 0 };

    const rows =
      userIds === "all"
        ? await this.db.select().from(pushSubscriptions)
        : await this.db.select().from(pushSubscriptions).where(inArray(pushSubscriptions.userId, userIds));

    let sent = 0;
    let removed = 0;
    const raw = JSON.stringify(payload);
    await Promise.all(
      rows.map(async (sub) => {
        try {
          await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, raw);
          sent += 1;
        } catch (err) {
          const code = (err as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) {
            await this.db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id));
            removed += 1;
          } else {
            this.log.warn(`Push lỗi (${sub.userId}): ${String(err)}`);
          }
        }
      }),
    );
    return { sent, removed };
  }

  private async handleEvent(e: OutgoingEvent) {
    if (!this.enabled) return;
    const p = e.payload;
    if (e.type === "alert.created") {
      const broadcast = p.broadcast === true;
      const targets = broadcast ? ("all" as const) : Array.isArray(p.audienceIds) ? p.audienceIds.filter((x): x is string => typeof x === "string") : [];
      await this.sendToUsers(targets, {
        title: typeof p.title === "string" ? p.title : "Thông báo DAU Smart Campus",
        body: typeof p.body === "string" ? p.body : "Bạn có thông báo mới từ nhà trường.",
        url: p.kind === "EMERGENCY" ? "/emergency" : "/notifications",
        tag: `alert-${e.incidentId}`,
      });
      return;
    }
    if (e.type === "incident.assigned" && typeof p.assigneeId === "string") {
      await this.sendToUsers([p.assigneeId], {
        title: `Phân công mới #${e.incidentId}`,
        body: typeof p.title === "string" ? p.title : "Bạn vừa được phân công xử lý một sự cố.",
        url: `/tech/${e.incidentId}`,
        tag: `inc-${e.incidentId}`,
      });
      return;
    }
    if (e.type === "incident.status_changed" && typeof p.reporterId === "string") {
      await this.sendToUsers([p.reporterId], {
        title: `Cập nhật sự cố #${e.incidentId}`,
        body: `Trạng thái mới: ${typeof p.to === "string" ? p.to : "đã cập nhật"}`,
        url: `/incidents/${e.incidentId}`,
        tag: `inc-${e.incidentId}`,
      });
    }
  }
}

@Controller("push")
export class PushController {
  constructor(private readonly push: PushService) {}

  @Public()
  @Get("vapid-public-key")
  vapidPublicKey() {
    return { publicKey: this.push.publicKey() };
  }

  @Post("subscribe")
  subscribe(
    @CurrentUser() user: AuthUser,
    @Body({ schema: SubscribeBody }) body: z.infer<typeof SubscribeBody>,
    @Headers("user-agent") ua?: string,
  ) {
    return this.push.subscribe(user.id, body, ua ?? "");
  }

  @Post("unsubscribe")
  unsubscribe(@CurrentUser() user: AuthUser, @Body({ schema: UnsubscribeBody }) body: z.infer<typeof UnsubscribeBody>) {
    return this.push.unsubscribe(user.id, body.endpoint);
  }

  @Post("test")
  test(@CurrentUser() user: AuthUser) {
    return this.push.sendToUsers([user.id], {
      title: "DAU Smart Campus · Thử thông báo đẩy",
      body: `Xin chào ${user.name}, thông báo đẩy PWA đang hoạt động bình thường.`,
      url: "/notifications",
      tag: "dau-push-test",
    });
  }
}

@Module({
  imports: [RealtimeModule],
  controllers: [PushController],
  providers: [PushService],
  exports: [PushService],
})
export class PushModule {}
