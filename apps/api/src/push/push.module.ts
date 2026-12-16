import { Body, Controller, Delete, Get, Headers, Injectable, Logger, Module, type OnModuleInit, Post } from "@nestjs/common";
import { and, eq, inArray } from "drizzle-orm";
import * as webpushNs from "web-push";
import { z } from "zod";
import { type AuthUser, CurrentUser, Public } from "../auth/auth.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { incidents, pushSubscriptions, type Role, users } from "../db/schema.js";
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
  /** Cảnh báo khẩn: service worker hiển thị thông báo cần thao tác (requireInteraction, rung). */
  urgent?: boolean;
}

/**
 * Đường dẫn trong khu Quản trị cho thông báo gửi tới Quản lý – khớp `adminPathFor` ở apps/web/src/lib/role-routes.ts.
 * Thông báo, cảnh báo khẩn → /admin/alerts; sự cố → /admin/incidents; đường dẫn /admin giữ nguyên.
 */
export function adminUrlFor(url: string): string {
  const under = (base: string) => url === base || url.startsWith(`${base}/`);
  if (under("/admin")) return url;
  if (under("/notifications") || under("/emergency")) return "/admin/alerts";
  if (under("/incidents") || under("/tech")) return "/admin/incidents";
  if (under("/booking")) return "/admin/bookings";
  if (under("/events")) return "/admin/events";
  if (under("/lost-found")) return "/admin/lost-found";
  if (under("/attendance")) return "/admin/attendance";
  return "/admin";
}

const MAINT_STATUS_VI: Record<string, string> = {
  SCHEDULED: "Đã lên lịch",
  IN_PROGRESS: "Đang thực hiện",
  DONE: "Hoàn thành",
  SKIPPED: "Đã bỏ qua",
};

/** Thời gian dịch vụ push giữ cảnh báo khẩn khi máy đang ngoại tuyến (giây) – quá 30 phút thì không còn ý nghĩa. */
const URGENT_TTL_SECONDS = 30 * 60;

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
    let keys: { publicKey: string; privateKey: string };
    if (pub && priv) {
      keys = { publicKey: pub, privateKey: priv };
    } else {
      keys = webpush.generateVAPIDKeys();
      this.log.warn(
        "Chưa cấu hình VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY – đang dùng cặp khoá VAPID tạm sinh ngẫu nhiên. " +
          "Sau mỗi lần khởi động lại API, mọi đăng ký Web Push hiện có sẽ hỏng và người dùng không nhận được thông báo đẩy. " +
          "Hãy đặt khoá cố định trong apps/api/.env (sinh bằng `npx web-push generate-vapid-keys`).",
      );
    }
    this.publicKey = keys.publicKey;
    webpush.setVapidDetails(process.env.VAPID_SUBJECT?.trim() || "mailto:quantri@dau.edu.vn", keys.publicKey, keys.privateKey);
  }

  onModuleInit() {
    this.relay.onPublished((ev) => this.dispatchEvent(ev));
  }

  async dispatchEvent(ev: { incidentId: string; type: string; payload: Record<string, unknown> }) {
    const p = ev.payload;
    if (ev.type === "alert.created" || ev.type === "alert.sent" || ev.type === "alert.emergency") {
      const title = typeof p.title === "string" ? p.title : "Thông báo từ DAU Smart Campus";
      const area = typeof p.area === "string" && p.area ? `Khu vực: ${p.area}` : "Mở ứng dụng để xem chi tiết";
      const body = typeof p.body === "string" ? p.body : area;
      const ids = Array.isArray(p.audienceIds) ? (p.audienceIds as string[]) : null;
      const isEmergency = ev.type === "alert.emergency" || p.kind === "EMERGENCY";
      await this.sendToUsers(p.broadcast === true ? null : ids, {
        title,
        body,
        url: isEmergency ? "/emergency" : "/notifications",
        tag: `alert-${ev.incidentId}`,
        ...(isEmergency ? { urgent: true } : {}),
      });
      return;
    }

    if (ev.type === "alert.ack") {
      if (p.status === "HELP") {
        const userName = typeof p.userName === "string" && p.userName ? p.userName : "Một người dùng";
        const uid = typeof p.userId === "string" ? p.userId : "";
        await this.sendToManagers({
          title: "Cần hỗ trợ khẩn cấp",
          body: `${userName} vừa báo cần hỗ trợ trong cảnh báo #${ev.incidentId}.`,
          url: "/admin/alerts",
          tag: `alert-help-${ev.incidentId}-${uid}`,
          urgent: true,
        });
      }
      return;
    }

    if (ev.type === "incident.created" && p.priority === "EMERGENCY") {
      const room = typeof p.roomCode === "string" ? ` tại ${p.roomCode}` : "";
      await this.sendToManagers({
        title: `Sự cố khẩn cấp #${ev.incidentId}`,
        body: `Có sự cố mức Khẩn cấp${room}, cần điều phối ngay.`,
        url: "/admin/dispatch",
        tag: `emergency-${ev.incidentId}`,
      });
      return;
    }

    if (ev.type === "incident.assigned") {
      const assigneeId = typeof p.assigneeId === "string" ? p.assigneeId : null;
      if (assigneeId) {
        await this.sendToUsers([assigneeId], {
          title: `Phân công xử lý #${ev.incidentId}`,
          body: "Bạn vừa được giao một sự cố mới.",
          url: `/tech/${ev.incidentId}`,
          tag: `inc-${ev.incidentId}`,
        });
      }
      if (typeof p.previousAssigneeId === "string" && p.previousAssigneeId !== assigneeId) {
        await this.sendToUsers([p.previousAssigneeId], {
          title: `Chuyển giao sự cố #${ev.incidentId}`,
          body: "Sự cố đã được điều phối sang kỹ thuật viên khác.",
          url: "/tech",
          tag: `inc-reassigned-${ev.incidentId}`,
        });
      }
      const followers = await this.incidentFollowers(ev.incidentId);
      const notifyIds = [
        ...new Set(
          [typeof p.reporterId === "string" ? p.reporterId : null, ...followers].filter(
            (x): x is string => !!x && x !== assigneeId,
          ),
        ),
      ];
      if (notifyIds.length) {
        await this.sendToUsers(notifyIds, {
          title: `Đã phân công KTV #${ev.incidentId}`,
          body: "Sự cố của bạn đã được phân công kỹ thuật viên tiếp nhận.",
          url: `/incidents/${ev.incidentId}`,
          tag: `inc-${ev.incidentId}`,
        });
      }
      return;
    }

    if (ev.type === "incident.sla_warning") {
      await this.sendToManagers({
        title: `Sắp quá hạn SLA #${ev.incidentId}`,
        body: "Sự cố đã dùng 75% thời hạn xử lý.",
        url: "/admin/incidents",
        tag: `sla-warn-${ev.incidentId}`,
      });
      if (typeof p.assigneeId === "string") {
        await this.sendToUsers([p.assigneeId], {
          title: `Sắp quá hạn SLA #${ev.incidentId}`,
          body: "Sự cố bạn phụ trách đã dùng 75% thời hạn xử lý.",
          url: `/tech/${ev.incidentId}`,
          tag: `tech-sla-warn-${ev.incidentId}`,
        });
      }
      return;
    }

    if (ev.type === "incident.escalated") {
      const level = typeof p.escalationLevel === "number" ? p.escalationLevel : 1;
      await this.sendToManagers({
        title: `Chuyển cấp bậc ${level} #${ev.incidentId}`,
        body: "Sự cố cần quản trị viên can thiệp xử lý.",
        url: "/admin/incidents",
        tag: `escalate-${ev.incidentId}`,
      });
      if (typeof p.assigneeId === "string") {
        await this.sendToUsers([p.assigneeId], {
          title: `Chuyển cấp bậc ${level} #${ev.incidentId}`,
          body: "Sự cố bạn phụ trách đã được chuyển cấp.",
          url: `/tech/${ev.incidentId}`,
          tag: `tech-escalate-${ev.incidentId}`,
        });
      }
      return;
    }

    if (ev.type === "incident.status_changed") {
      const followers = await this.incidentFollowers(ev.incidentId);
      const notifyIds = [...new Set([typeof p.reporterId === "string" ? p.reporterId : null, ...followers].filter((x): x is string => !!x))];
      if (notifyIds.length) {
        await this.sendToUsers(notifyIds, {
          title: `Cập nhật sự cố #${ev.incidentId}`,
          body: `Trạng thái mới: ${typeof p.to === "string" ? p.to : "đã cập nhật"}`,
          url: `/incidents/${ev.incidentId}`,
          tag: `inc-${ev.incidentId}`,
        });
      }
      if (p.to === "OVERDUE") {
        await this.sendToManagers({
          title: `Quá hạn SLA #${ev.incidentId}`,
          body: "Sự cố đã vượt quá thời hạn SLA và chuyển trạng thái Quá hạn.",
          url: "/admin/incidents",
          tag: `sla-breach-${ev.incidentId}`,
        });
        if (typeof p.assigneeId === "string") {
          await this.sendToUsers([p.assigneeId], {
            title: `Quá hạn SLA #${ev.incidentId}`,
            body: "Sự cố bạn phụ trách đã quá hạn SLA.",
            url: `/tech/${ev.incidentId}`,
            tag: `tech-sla-breach-${ev.incidentId}`,
          });
        }
      } else if (p.to === "ON_HOLD") {
        await this.sendToManagers({
          title: `Tạm hoãn xử lý #${ev.incidentId}`,
          body: "Kỹ thuật viên đã tạm hoãn sự cố, cần kiểm tra hoặc hỗ trợ.",
          url: "/admin/incidents",
          tag: `on-hold-${ev.incidentId}`,
        });
      } else if (p.outcome === "RETURNED") {
        await this.sendToManagers({
          title: `KTV trả việc #${ev.incidentId}`,
          body: "Kỹ thuật viên đã trả sự cố về điều phối, cần phân công lại.",
          url: "/admin/dispatch",
          tag: `returned-${ev.incidentId}`,
        });
      } else if (typeof p.assigneeId === "string") {
        if (p.to === "RESOLVED") {
          await this.sendToUsers([p.assigneeId], {
            title: `Đã xác nhận hoàn thành #${ev.incidentId}`,
            body: "Người báo đã xác nhận kết quả xử lý sự cố.",
            url: `/tech/${ev.incidentId}`,
            tag: `tech-resolved-${ev.incidentId}`,
          });
        } else if (p.from === "AWAITING_CONFIRMATION" && p.to === "IN_PROGRESS") {
          await this.sendToUsers([p.assigneeId], {
            title: `Cần kiểm tra lại #${ev.incidentId}`,
            body: "Người báo chưa xác nhận hoàn thành và yêu cầu xử lý lại.",
            url: `/tech/${ev.incidentId}`,
            tag: `tech-reopen-${ev.incidentId}`,
          });
        }
      }
      return;
    }

    if (ev.type === "incident.duplicate_merged") {
      const dups = typeof p.duplicates === "number" ? p.duplicates : 0;
      if (dups >= 3) {
        await this.sendToManagers({
          title: `Nhiều báo cáo trùng #${ev.incidentId}`,
          body: `Sự cố đã có ${dups + 1} báo cáo trùng, cần ưu tiên kiểm tra.`,
          url: "/admin/incidents",
          tag: `dup-burst-${ev.incidentId}`,
        });
      }
      if (typeof p.assigneeId === "string") {
        await this.sendToUsers([p.assigneeId], {
          title: `Có báo cáo trùng mới #${ev.incidentId}`,
          body: "Người dùng vừa bổ sung thông tin/ảnh cho sự cố bạn đang xử lý.",
          url: `/tech/${ev.incidentId}`,
          tag: `tech-dup-${ev.incidentId}`,
        });
      }
      return;
    }

    if (ev.type === "incident.reclassified") {
      if (typeof p.assigneeId === "string" && (p.priority === "EMERGENCY" || p.priority === "HIGH")) {
        await this.sendToUsers([p.assigneeId], {
          title: `Cập nhật ưu tiên #${ev.incidentId}`,
          body: `Sự cố được cập nhật mức ưu tiên ${p.priority === "EMERGENCY" ? "Khẩn cấp" : "Cao"}.`,
          url: `/tech/${ev.incidentId}`,
          tag: `tech-reclass-${ev.incidentId}`,
        });
      }
      return;
    }

    if (ev.type === "chat.message_sent") {
      const authorId = typeof p.authorId === "string" ? p.authorId : null;
      const sender = typeof p.authorName === "string" ? p.authorName : "Tin nhắn mới";
      const text = typeof p.text === "string" ? p.text.slice(0, 120) : "Có tin nhắn mới trong luồng sự cố.";
      if (typeof p.assigneeId === "string" && p.assigneeId !== authorId) {
        await this.sendToUsers([p.assigneeId], {
          title: `${sender} · #${ev.incidentId}`,
          body: text,
          url: `/tech/${ev.incidentId}`,
          tag: `chat-${ev.incidentId}`,
        });
      } else if (!p.assigneeId && authorId === p.reporterId) {
        await this.sendToManagers({
          title: `${sender} · #${ev.incidentId}`,
          body: text,
          url: "/admin/incidents",
          tag: `chat-mgr-${ev.incidentId}`,
        });
      }
      const followers = await this.incidentFollowers(ev.incidentId);
      const notifyIds = [...new Set([typeof p.reporterId === "string" ? p.reporterId : null, ...followers].filter((x): x is string => !!x && x !== authorId))];
      if (notifyIds.length) {
        await this.sendToUsers(notifyIds, {
          title: `${sender} · #${ev.incidentId}`,
          body: text,
          url: `/incidents/${ev.incidentId}`,
          tag: `chat-${ev.incidentId}`,
        });
      }
      return;
    }

    if (ev.type === "booking.created") {
      await this.sendToManagers({
        title: `Yêu cầu đặt phòng mới #${ev.incidentId}`,
        body: "Có yêu cầu đặt phòng/mượn thiết bị đang chờ duyệt.",
        url: "/admin/bookings",
        tag: `booking-${ev.incidentId}`,
      });
      return;
    }

    if (ev.type === "booking.approved" && typeof p.userId === "string") {
      await this.sendToUsers([p.userId], {
        title: `Đã duyệt đặt phòng #${ev.incidentId}`,
        body: "Yêu cầu đặt phòng/mượn thiết bị của bạn đã được chấp thuận.",
        url: "/booking",
        tag: `booking-${ev.incidentId}`,
      });
      return;
    }

    if (ev.type === "booking.rejected" && typeof p.userId === "string") {
      const reason = typeof p.reason === "string" && p.reason ? ` Lý do: ${p.reason}` : "";
      await this.sendToUsers([p.userId], {
        title: `Từ chối đặt phòng #${ev.incidentId}`,
        body: `Yêu cầu đặt phòng/mượn thiết bị của bạn chưa được duyệt.${reason}`,
        url: "/booking",
        tag: `booking-${ev.incidentId}`,
      });
      return;
    }

    if (ev.type === "booking.cancelled") {
      await this.sendToManagers({
        title: `Huỷ đặt phòng #${ev.incidentId}`,
        body: "Người đặt đã huỷ yêu cầu đặt phòng/mượn thiết bị.",
        url: "/admin/bookings",
        tag: `booking-${ev.incidentId}`,
      });
      return;
    }

    if (ev.type === "maintenance.scheduled") {
      const title = typeof p.title === "string" && p.title ? p.title : `Công việc #${ev.incidentId}`;
      const scheduledDate = typeof p.scheduledDate === "string" && p.scheduledDate ? ` (${p.scheduledDate})` : "";
      await this.sendToRoles(["TECHNICIAN"], {
        title: "Lịch bảo trì định kỳ mới",
        body: `${title}${scheduledDate}`,
        url: "/tech/maintenance",
        tag: `maint-${ev.incidentId}`,
      });
      return;
    }

    if (ev.type === "maintenance.updated") {
      if (typeof p.taskId === "string" && typeof p.status === "string") {
        await this.sendToManagers({
          title: `Cập nhật bảo trì #${ev.incidentId}`,
          body: `Công việc bảo trì chuyển sang trạng thái ${MAINT_STATUS_VI[p.status] ?? p.status}.`,
          url: "/admin/maintenance",
          tag: `maint-${ev.incidentId}`,
        });
      }
      return;
    }

    if (ev.type === "event.waitlist_promoted") {
      if (typeof p.userId === "string") {
        const slug = typeof p.slug === "string" && p.slug ? p.slug : "";
        await this.sendToUsers([p.userId], {
          title: "Đã có chỗ tham gia sự kiện",
          body: "Bạn đã được chuyển từ danh sách chờ sang đăng ký chính thức.",
          url: slug ? `/events/${slug}` : "/events",
          tag: `event-promote-${ev.incidentId}`,
        });
      }
      return;
    }

    if (ev.type === "event.created") {
      const title = typeof p.title === "string" ? p.title : "";
      const slug = typeof p.slug === "string" && p.slug ? p.slug : "";
      await this.sendToUsers(null, {
        title: "Sự kiện mới tại DAU",
        body: title || "Mở ứng dụng để xem chi tiết và đăng ký.",
        url: slug ? `/events/${slug}` : "/events",
        tag: `event-new-${ev.incidentId}`,
      });
      return;
    }

    if (ev.type === "campus.loan_created") {
      const requesterName = typeof p.requesterName === "string" && p.requesterName ? p.requesterName : "Giảng viên";
      const room = typeof p.room === "string" && p.room ? p.room : "phòng học";
      await this.sendToManagers({
        title: "Phiếu mượn thiết bị mới",
        body: `${requesterName} đăng ký mượn thiết bị tại ${room}.`,
        url: "/admin/bookings",
        tag: `loan-${ev.incidentId}`,
      });
      return;
    }

    if (ev.type === "lost_found.created") {
      const title = typeof p.title === "string" ? p.title : "";
      await this.sendToUsers(null, {
        title: p.kind === "FOUND" ? "Tin nhặt được đồ mới" : "Tin tìm đồ thất lạc",
        body: title || "Mở mục Đồ thất lạc để xem chi tiết.",
        url: "/lost-found",
        tag: `lf-${ev.incidentId}`,
      });
      return;
    }

    if (ev.type === "lost_found.resolved") {
      if (typeof p.reporterId === "string" && p.reporterId !== p.resolvedBy) {
        const title = typeof p.title === "string" && p.title ? p.title : ev.incidentId;
        await this.sendToUsers([p.reporterId], {
          title: "Đã xác nhận trao trả đồ",
          body: `Tin "${title}" đã được đánh dấu đã trao trả.`,
          url: "/lost-found",
          tag: `lf-resolved-${ev.incidentId}`,
        });
      }
      return;
    }

    if (ev.type === "attendance.session_updated" && p.action === "created") {
      const subject = typeof p.subject === "string" && p.subject ? p.subject : "Lớp học";
      const roomCode = typeof p.roomCode === "string" && p.roomCode ? ` · ${p.roomCode}` : "";
      await this.sendToRoles(["STUDENT"], {
        title: "Mở phiên điểm danh QR",
        body: `${subject}${roomCode} đang mở điểm danh.`,
        url: "/attendance",
        tag: `att-${ev.incidentId}`,
      });
    }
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

  private async incidentFollowers(incidentId: string): Promise<string[]> {
    const [row] = await this.db
      .select({ followerIds: incidents.followerIds })
      .from(incidents)
      .where(eq(incidents.id, incidentId))
      .limit(1);
    return row?.followerIds ?? [];
  }

  private async sendToRoles(roles: Role[], payload: PushPayload) {
    if (!roles.length) return { sent: 0, removed: 0 };
    const rows = await this.db
      .select({ id: users.id })
      .from(users)
      .where(and(inArray(users.role, roles), eq(users.active, true)));
    return this.sendToUsers(
      rows.map((r) => r.id),
      payload,
    );
  }

  private async sendToManagers(payload: PushPayload) {
    return this.sendToRoles(["MANAGER"], payload);
  }

  /** Gửi tới mọi thiết bị của các người dùng (null = mọi thiết bị); trả số đã gửi và số đăng ký hỏng đã xoá */
  async sendToUsers(userIds: string[] | null, payload: PushPayload): Promise<{ sent: number; removed: number }> {
    if (userIds !== null && !userIds.length) return { sent: 0, removed: 0 };
    const rows = await this.db
      .select({ sub: pushSubscriptions, role: users.role })
      .from(pushSubscriptions)
      .innerJoin(users, eq(users.id, pushSubscriptions.userId))
      .where(userIds === null ? undefined : inArray(pushSubscriptions.userId, userIds));
    if (!rows.length) return { sent: 0, removed: 0 };

    let sent = 0;
    let removed = 0;
    const data = JSON.stringify(payload);
    // Quản lý bấm thông báo phải mở khu Quản trị, không mở trang PWA SV (/notifications, /emergency, /incidents/...)
    const managerData = JSON.stringify({ ...payload, url: adminUrlFor(payload.url ?? "/notifications") });
    const options: webpushNs.RequestOptions | undefined = payload.urgent ? { urgency: "high", TTL: URGENT_TTL_SECONDS } : undefined;
    await Promise.allSettled(
      rows.map(async ({ sub, role }) => {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            role === "MANAGER" ? managerData : data,
            options,
          );
          sent += 1;
        } catch (e) {
          const { statusCode: status, body } = e as { statusCode?: number; body?: unknown };
          // 404/410: đăng ký đã hết hạn. 401/403 (Apple: 400 VapidPkHashMismatch): đăng ký gắn với khoá VAPID khác
          // (khoá máy chủ đã đổi) – không bao giờ gửi được nữa, xoá để trình duyệt đăng ký lại bằng khoá hiện tại.
          const wrongKey = status === 401 || status === 403 || (status === 400 && typeof body === "string" && body.includes("VapidPkHashMismatch"));
          if (status === 404 || status === 410 || wrongKey) {
            await this.db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id));
            removed += 1;
          } else {
            const reason = e instanceof Error && e.name ? e.name : "lỗi không xác định";
            this.log.warn(`Gửi Web Push thất bại (status ${status ?? "không có"}, ${reason})`);
          }
        }
      }),
    );
    if (removed) this.log.warn(`Đã xoá ${removed} đăng ký Web Push hết hạn hoặc sai khoá VAPID`);
    return { sent, removed };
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
