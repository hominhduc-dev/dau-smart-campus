import { Body, Controller, Delete, Get, Headers, Injectable, Logger, Module, type OnModuleInit, Post } from "@nestjs/common";
import { and, eq, inArray } from "drizzle-orm";
import * as webpushNs from "web-push";
import { z } from "zod";
import { type AuthUser, CurrentUser, Public } from "../auth/auth.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { pushSubscriptions, users } from "../db/schema.js";
import { OutboxRelay, RealtimeModule } from "../realtime/realtime.module.js";

const webpush = (webpushNs as unknown as { default?: typeof webpushNs }).default ?? webpushNs;

export const SubscribeBody = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({
    p256dh: z.string().min(10).max(500),
    auth: z.string().min(6).max(200),
  }),
});

export const UnsubscribeBody = z.object({
  endpoint: z.string().url().max(1000),
});

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

@Injectable()
export class PushService implements OnModuleInit {
  private readonly log = new Logger(PushService.name);
  readonly publicKey: string;

  constructor(
    @InjectDb() private readonly db: Db,
    private readonly relay: OutboxRelay,
  ) {
    const pub = process.env.VAPID_PUBLIC_KEY?.trim();
    const priv = process.env.VAPID_PRIVATE_KEY?.trim();
    const keys = pub && priv ? { publicKey: pub, privateKey: priv } : webpush.generateVAPIDKeys();
    this.publicKey = keys.publicKey;
    webpush.setVapidDetails(process.env.VAPID_SUBJECT?.trim() || "mailto:quantri@dau.edu.vn", keys.publicKey, keys.privateKey);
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
          tag: `alert-${ev.incidentId}`,
        });
      } else if (ev.type === "incident.created" && ev.payload.priority === "EMERGENCY") {
        const room = typeof ev.payload.roomCode === "string" ? ` tại ${ev.payload.roomCode}` : "";
        await this.sendToManagers({
          title: `Sự cố khẩn cấp #${ev.incidentId}`,
          body: `Có sự cố mức Khẩn cấp${room}, cần điều phối ngay.`,
          url: "/admin/dispatch",
          tag: `emergency-${ev.incidentId}`,
        });
      } else if (ev.type === "incident.sla_warning") {
        await this.sendToManagers({
          title: `Sắp quá hạn SLA #${ev.incidentId}`,
          body: "Sự cố đã dùng 75% thời hạn xử lý.",
          url: "/admin/incidents",
          tag: `sla-warn-${ev.incidentId}`,
        });
      } else if (ev.type === "incident.escalated") {
        const level = typeof ev.payload.escalationLevel === "number" ? ev.payload.escalationLevel : 1;
        await this.sendToManagers({
          title: `Chuyển cấp bậc ${level} #${ev.incidentId}`,
          body: "Sự cố cần quản trị viên can thiệp xử lý.",
          url: "/admin/incidents",
          tag: `escalate-${ev.incidentId}`,
        });
      } else if (ev.type === "incident.assigned" && typeof ev.payload.assigneeId === "string") {
        await this.sendToUsers([ev.payload.assigneeId], {
          title: `Phân công xử lý #${ev.incidentId}`,
          body: "Bạn vừa được giao một sự cố mới.",
          url: `/tech/${ev.incidentId}`,
          tag: `inc-${ev.incidentId}`,
        });
      } else if (ev.type === "incident.status_changed") {
        if (typeof ev.payload.reporterId === "string") {
          await this.sendToUsers([ev.payload.reporterId], {
            title: `Cập nhật sự cố #${ev.incidentId}`,
            body: `Trạng thái mới: ${typeof ev.payload.to === "string" ? ev.payload.to : "đã cập nhật"}`,
            url: `/incidents/${ev.incidentId}`,
            tag: `inc-${ev.incidentId}`,
          });
        }
        if (ev.payload.to === "OVERDUE") {
          await this.sendToManagers({
            title: `Quá hạn SLA #${ev.incidentId}`,
            body: "Sự cố đã vượt quá thời hạn SLA và chuyển trạng thái Quá hạn.",
            url: "/admin/incidents",
            tag: `sla-breach-${ev.incidentId}`,
          });
        }
      }
    });
  }

  async subscribe(user: AuthUser, body: z.infer<typeof SubscribeBody>, userAgent = "") {
    await this.db
      .insert(pushSubscriptions)
      .values({ userId: user.id, endpoint: body.endpoint, p256dh: body.keys.p256dh, auth: body.keys.auth, userAgent: userAgent.slice(0, 300) })
      .onConflictDoUpdate({
        target: pushSubscriptions.endpoint,
        set: { userId: user.id, p256dh: body.keys.p256dh, auth: body.keys.auth, userAgent: userAgent.slice(0, 300) },
      });
    return { ok: true, subscribed: true };
  }

  async unsubscribe(user: AuthUser, endpoint: string) {
    await this.db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint));
    return { ok: true, subscribed: false, userId: user.id };
  }

  private async sendToManagers(payload: PushPayload) {
    const rows = await this.db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.role, "MANAGER"), eq(users.active, true)));
    return this.sendToUsers(
      rows.map((r) => r.id),
      payload,
    );
  }

  async sendToUsers(userIds: string[] | null, payload: PushPayload) {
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
  subscribe(
    @CurrentUser() user: AuthUser,
    @Body({ schema: SubscribeBody }) body: z.infer<typeof SubscribeBody>,
    @Headers("user-agent") ua?: string,
  ) {
    return this.svc.subscribe(user, body, ua ?? "");
  }

  @Delete("subscribe")
  unsubscribeDelete(@CurrentUser() user: AuthUser, @Body({ schema: UnsubscribeBody }) body: z.infer<typeof UnsubscribeBody>) {
    return this.svc.unsubscribe(user, body.endpoint);
  }

  @Post("unsubscribe")
  unsubscribePost(@CurrentUser() user: AuthUser, @Body({ schema: UnsubscribeBody }) body: z.infer<typeof UnsubscribeBody>) {
    return this.svc.unsubscribe(user, body.endpoint);
  }

  @Post("test")
  test(@CurrentUser() user: AuthUser) {
    return this.svc.sendToUsers([user.id], {
      title: "DAU Smart Campus · Thử thông báo đẩy",
      body: `Xin chào ${user.name}, thông báo đẩy PWA đang hoạt động bình thường.`,
      url: "/notifications",
      tag: "dau-push-test",
    });
  }
}

@Module({ imports: [RealtimeModule], controllers: [PushController], providers: [PushService], exports: [PushService] })
export class PushModule {}
