import { randomUUID } from "node:crypto";
import { Body, Controller, Injectable, Module, Post } from "@nestjs/common";
import { and, asc, desc, eq, inArray, or } from "drizzle-orm";
import { z } from "zod";
import { GeminiClient } from "../ai/gemini.js";
import { type AuthUser, CurrentUser } from "../auth/auth.js";
import { BookingsModule, BookingsService } from "../bookings/bookings.module.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { events, incidents, lostFoundItems, users } from "../db/schema.js";
import { OPEN_STATUSES } from "../domain/lifecycle.js";

export const AssistantChatBody = z.object({
  message: z.string().trim().min(1).max(600),
});

export interface AssistantReply {
  reply: string;
  source: "GEMINI" | "RULE_DB" | "ACTION";
  links?: { label: string; href: string }[];
  booking?: { id: string; resource: string; time: string; status: string };
}

const REPLY_SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string" },
    links: {
      type: "array",
      items: {
        type: "object",
        properties: { label: { type: "string" }, href: { type: "string" } },
        required: ["label", "href"],
      },
    },
  },
  required: ["reply"],
};

@Injectable()
export class AssistantService {
  constructor(
    @InjectDb() private readonly db: Db,
    private readonly bookings: BookingsService,
  ) {}

  async chat(user: AuthUser, message: string): Promise<AssistantReply> {
    const low = message.toLowerCase();
    const today = new Date().toISOString().slice(0, 10);

    // 1. Thử nhận diện ý định đặt phòng trực tiếp qua hội thoại
    const bookMatch = message.match(/đặt\s+(P\.\s*Studio|Phòng Lab|P\.\d{3}|Hội trường P\.101)/i);
    const timeMatch = message.match(/(\d{1,2})\s*[h:]\s*(\d{0,2})\s*(?:đến|-|tới)\s*(\d{1,2})\s*[h:]\s*(\d{0,2})/i);
    if (bookMatch && timeMatch) {
      const rawRoom = bookMatch[1].replace(/\s+/g, " ").trim();
      const roomCode = rawRoom.toLowerCase().includes("studio")
        ? "P. Studio"
        : rawRoom.toLowerCase().includes("lab")
          ? "Phòng Lab"
          : rawRoom.toLowerCase().includes("101")
            ? "Hội trường P.101"
            : rawRoom.toUpperCase();
      const sh = String(Number(timeMatch[1])).padStart(2, "0");
      const sm = String(Number(timeMatch[2] || "0")).padStart(2, "0");
      const eh = String(Number(timeMatch[3])).padStart(2, "0");
      const em = String(Number(timeMatch[4] || "0")).padStart(2, "0");
      try {
        const res = await this.bookings.create(user, randomUUID(), {
          targetType: "ROOM",
          roomCode,
          date: today,
          startTime: `${sh}:${sm}`,
          endTime: `${eh}:${em}`,
          purpose: `Đặt qua Trợ lý AI: ${message.slice(0, 80)}`,
          attendees: 5,
          via: "Trợ lý AI",
        });
        return {
          source: "ACTION",
          reply: `Đã tạo yêu cầu đặt ${roomCode} (${sh}:${sm}–${eh}:${em} hôm nay) và chuyển Phòng Quản trị phê duyệt.`,
          booking: { id: res.booking.id, resource: roomCode, time: `${sh}:${sm}–${eh}:${em}`, status: res.booking.status },
          links: [{ label: "Xem chi tiết đặt phòng", href: "/booking" }],
        };
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Không thể đặt phòng";
        return {
          source: "RULE_DB",
          reply: `Không thể đặt ${roomCode} khung giờ này: ${msg}`,
          links: [{ label: "Mở màn Đặt phòng", href: "/booking" }],
        };
      }
    }

    // 2. Truy xuất dữ liệu thật từ DB làm ngữ cảnh
    const [resources, myIncidents, upcomingEvents, lostCount] = await Promise.all([
      this.bookings.resources(today),
      this.db
        .select({
          id: incidents.id,
          title: incidents.title,
          roomCode: incidents.roomCode,
          status: incidents.status,
          assigneeName: users.name,
        })
        .from(incidents)
        .leftJoin(users, eq(users.id, incidents.assigneeId))
        .where(
          user.role === "MANAGER"
            ? inArray(incidents.status, OPEN_STATUSES)
            : and(or(eq(incidents.reporterId, user.id), eq(incidents.assigneeId, user.id)), inArray(incidents.status, OPEN_STATUSES)),
        )
        .orderBy(desc(incidents.createdAt))
        .limit(5),
      this.db.select({ slug: events.slug, title: events.title, eventDate: events.eventDate, place: events.place }).from(events).orderBy(asc(events.eventDate)).limit(4),
      this.db.select().from(lostFoundItems).limit(20),
    ]);

    const freeRooms = resources.filter((r) => r.state === "free");

    // 3. Nếu có GEMINI_API_KEY thì gọi Gemini kèm ngữ cảnh DB thật, timeout 4s rơi về RULE_DB
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && process.env.AI_PROVIDER !== "rule") {
      try {
        const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
        const client = new GeminiClient(apiKey, model);
        const ac = new AbortController();
        const timer = setTimeout(() => ac.abort(), 4000);
        try {
          const context = JSON.stringify({
            user: { name: user.name, role: user.role },
            freeRoomsToday: freeRooms.map((r) => ({ name: r.name, meta: r.meta, takenSlots: r.takenSlots })),
            openIncidents: myIncidents,
            upcomingEvents,
            lostFoundCount: lostCount.length,
          });
          const raw = await client.complete(
            {
              system:
                "Bạn là DAU AI Assistant của Trường ĐH Kiến trúc Đà Nẵng. Trả lời ngắn gọn bằng tiếng Việt có dấu, chỉ dựa trên dữ liệu thực tế được cung cấp. Gợi ý link nội bộ phù hợp (/booking, /scan, /incidents/<id>, /events/<slug>, /lost-found).",
              prompt: `Ngữ cảnh DB: ${context}\n\nCâu hỏi người dùng: ${message}`,
              schema: REPLY_SCHEMA,
            },
            ac.signal,
          );
          const parsed = z
            .object({ reply: z.string(), links: z.array(z.object({ label: z.string(), href: z.string() })).optional() })
            .parse(JSON.parse(raw));
          return { source: "GEMINI", reply: parsed.reply, links: parsed.links };
        } finally {
          clearTimeout(timer);
        }
      } catch {
        // Rơi về RULE_DB bên dưới
      }
    }

    // 4. Fallback RULE_DB (trả lời từ dữ liệu DB thật)
    if (low.includes("phòng trống") || low.includes("đặt phòng")) {
      const list = freeRooms.slice(0, 3).map((r) => `${r.name} (${r.meta})`).join(", ");
      return {
        source: "RULE_DB",
        reply: freeRooms.length
          ? `Hôm nay hiện có ${freeRooms.length} tài nguyên đang trống: ${list}. Bạn có thể nhắn "Đặt P. Studio từ 14h đến 16h" hoặc mở màn Đặt phòng.`
          : "Hiện các phòng trọng điểm hôm nay đã kín lịch hoặc đang bảo trì.",
        links: [{ label: "Mở Đặt phòng", href: "/booking" }],
      };
    }

    if (low.includes("sự cố") || low.includes("tiến độ") || /sc-\d+/i.test(low)) {
      if (!myIncidents.length) {
        return {
          source: "RULE_DB",
          reply: "Bạn hiện không có sự cố nào đang mở. Nếu gặp hư hỏng tại phòng, hãy quét QR để báo cáo.",
          links: [{ label: "Quét QR báo sự cố", href: "/scan" }],
        };
      }
      const top = myIncidents[0];
      return {
        source: "RULE_DB",
        reply: `Sự cố #${top.id} (${top.title} · ${top.roomCode}) đang ở trạng thái ${top.status}${top.assigneeName ? `, KTV phụ trách: ${top.assigneeName}` : ""}.`,
        links: [{ label: `Xem #${top.id}`, href: `/incidents/${top.id}` }],
      };
    }

    if (low.includes("sự kiện") || low.includes("workshop")) {
      const evText = upcomingEvents.map((e) => `${e.title} (${e.eventDate} · ${e.place})`).join("; ");
      return {
        source: "RULE_DB",
        reply: upcomingEvents.length ? `Các sự kiện sắp tới: ${evText}.` : "Hiện chưa có sự kiện mới.",
        links: upcomingEvents[0] ? [{ label: "Xem sự kiện", href: `/events/${upcomingEvents[0].slug}` }] : [{ label: "Danh sách sự kiện", href: "/events" }],
      };
    }

    if (low.includes("thất lạc") || low.includes("mất đồ") || low.includes("nhặt")) {
      const keeping = lostCount.filter((i) => i.status === "KEEPING").length;
      return {
        source: "RULE_DB",
        reply: `Hiện có ${lostCount.length} tin đồ thất lạc trên hệ thống (${keeping} món đang giữ tại Phòng CTSV).`,
        links: [{ label: "Mở Đồ thất lạc", href: "/lost-found" }],
      };
    }

    return {
      source: "RULE_DB",
      reply: `Hiện hệ thống ghi nhận ${freeRooms.length} phòng/tài nguyên trống hôm nay, ${myIncidents.length} sự cố đang mở và ${upcomingEvents.length} sự kiện sắp tới. Bạn muốn tra cứu mục nào?`,
      links: [
        { label: "Đặt phòng", href: "/booking" },
        { label: "Sự kiện", href: "/events" },
        { label: "Quét QR báo sự cố", href: "/scan" },
      ],
    };
  }
}

@Controller("assistant")
export class AssistantController {
  constructor(private readonly svc: AssistantService) {}

  @Post("chat")
  chat(@CurrentUser() user: AuthUser, @Body({ schema: AssistantChatBody }) body: z.infer<typeof AssistantChatBody>) {
    return this.svc.chat(user, body.message);
  }
}

@Module({ imports: [BookingsModule], controllers: [AssistantController], providers: [AssistantService] })
export class AssistantModule {}
