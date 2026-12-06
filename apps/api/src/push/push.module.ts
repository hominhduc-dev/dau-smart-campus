import { Body, Controller, Delete, Get, Injectable, Logger, Module, type OnModuleInit, Post } from "@nestjs/common";
import { eq, inArray } from "drizzle-orm";
import * as webpushNs from "web-push";
const webpush = (webpushNs as unknown as { default?: typeof webpushNs }).default ?? webpushNs;
import { z } from "zod";
import { type AuthUser, CurrentUser, Public } from "../auth/auth.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { pushSubscriptions } from "../db/schema.js";
import { OutboxRelay, RealtimeModule } from "../realtime/realtime.module.js";

export const SubscribeBody = z.object({
  endpoint: z.string().url().max(600),
  keys: z.object({
    p256dh: z.string().min(10).max(300),
    auth: z.string().min(6).max(200),
  }),
});

export const UnsubscribeBody = z.object({
  endpoint: z.string().url().max(600),
});

@Injectable()
export class PushService implements OnModuleInit {
  private readonly log = new Logger(PushService.name);
  readonly publicKey: string;

  constructor(
    @InjectDb() private readonly db: Db,
    private readonly relay: OutboxRelay,
  ) {
    const pub = process.env.VAPID_PUBLIC_KEY;
    const priv = process.env.VAPID_PRIVATE_KEY;
    const keys = pub && priv ? { publicKey: pub, privateKey: priv } : webpush.generateVAPIDKeys();
    this.publicKey = keys.publicKey;
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:quantri@dau.edu.vn", keys.publicKey, keys.privateKey);
  }

  onModuleInit() {
    this.relay.onPublished(async (ev) => {
      if (ev.type === "alert.created") {
        const title = typeof ev.payload.title === "string" ? ev.payload.title : "Thông báo từ DAU Smart Campus";
        const body = typeof ev.payload.body === "string" ? ev.payload.body : "Mở ứng dụng để xem chi tiết";
        const ids = Array.isArray(ev.payload.audienceIds) ? (ev.payload.audienceIds as string[]) : null;
        await this.sendToUsers(ev.payload.broadcast === true ? null : ids, {
          title,
          body,
          url: ev.payload.kind === "EMERGENCY" ? "/emergency" : "/notifications",
        });
      } else if (ev.type === "incident.assigned" && typeof ev.payload.assigneeId === "string") {
        await this.sendToUsers([ev.payload.assigneeId], {
          title: `Phân công xử lý #${ev.incidentId}`,
          body: "Bạn vừa được giao một sự cố mới.",
          url: `/tech/${ev.incidentId}`,
        });
      }
    });
  }

  async subscribe(user: AuthUser, body: z.infer<typeof SubscribeBody>) {
    await this.db
      .insert(pushSubscriptions)
      .values({ userId: user.id, endpoint: body.endpoint, p256dh: body.keys.p256dh, auth: body.keys.auth })
      .onConflictDoUpdate({
        target: pushSubscriptions.endpoint,
        set: { userId: user.id, p256dh: body.keys.p256dh, auth: body.keys.auth },
      });
    return { ok: true };
  }

  async unsubscribe(user: AuthUser, endpoint: string) {
    await this.db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint));
    return { ok: true, userId: user.id };
  }

  async sendToUsers(userIds: string[] | null, payload: { title: string; body: string; url?: string }) {
    const rows =
      userIds === null
        ? await this.db.select().from(pushSubscriptions)
        : userIds.length
          ? await this.db.select().from(pushSubscriptions).where(inArray(pushSubscriptions.userId, userIds))
          : [];
    if (!rows.length) return 0;

    let sent = 0;
    const data = JSON.stringify(payload);
    await Promise.allSettled(
      rows.map(async (sub) => {
        try {
          await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, data);
          sent += 1;
        } catch (e) {
          const status = (e as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) {
            await this.db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id));
          } else {
            this.log.debug(`Push thất bại (${status ?? "unknown"})`);
          }
        }
      }),
    );
    return sent;
  }
}

@Controller("push")
export class PushController {
  constructor(private readonly svc: PushService) {}

  @Public()
  @Get("vapid-public-key")
  vapidKey() {
    return { publicKey: this.svc.publicKey };
  }

  @Post("subscribe")
  subscribe(@CurrentUser() user: AuthUser, @Body({ schema: SubscribeBody }) body: z.infer<typeof SubscribeBody>) {
    return this.svc.subscribe(user, body);
  }

  @Delete("subscribe")
  unsubscribe(@CurrentUser() user: AuthUser, @Body({ schema: UnsubscribeBody }) body: z.infer<typeof UnsubscribeBody>) {
    return this.svc.unsubscribe(user, body.endpoint);
  }
}

@Module({ imports: [RealtimeModule], controllers: [PushController], providers: [PushService], exports: [PushService] })
export class PushModule {}
