import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from "@nestjs/common";
import type { Response } from "express";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import { type AuthUser, CurrentUser } from "../auth/auth.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { auditLogs, idempotencyKeys, lostFoundItems, outboxEvents, users } from "../db/schema.js";
import { IdempotencyKey, PhotoUrl } from "../incidents/incidents.schemas.js";

export const ListLostFoundQuery = z.object({
  kind: z.enum(["FOUND", "SEEKING"]).optional(),
  q: z.string().trim().max(80).optional(),
});

export const CreateLostFoundBody = z.object({
  kind: z.enum(["FOUND", "SEEKING"]),
  title: z.string().trim().min(2).max(120),
  place: z.string().trim().min(2).max(120),
  description: z.string().trim().max(400).optional(),
  photoUrls: z.array(PhotoUrl).max(3).default([]),
});

const LostFoundId = z.string().regex(/^LF-\d{4,}$/, "Mã tin dạng LF-0001");

@Injectable()
export class LostFoundService {
  constructor(@InjectDb() private readonly db: Db) {}

  list(q: z.infer<typeof ListLostFoundQuery>) {
    const conds = [];
    if (q.kind) conds.push(eq(lostFoundItems.kind, q.kind));
    if (q.q) {
      const like = `%${q.q}%`;
      conds.push(or(ilike(lostFoundItems.title, like), ilike(lostFoundItems.place, like)));
    }
    return this.db
      .select({
        id: lostFoundItems.id,
        kind: lostFoundItems.kind,
        title: lostFoundItems.title,
        place: lostFoundItems.place,
        description: lostFoundItems.description,
        photoUrls: lostFoundItems.photoUrls,
        status: lostFoundItems.status,
        reporterId: lostFoundItems.reporterId,
        reporterName: users.name,
        createdAt: lostFoundItems.createdAt,
        resolvedAt: lostFoundItems.resolvedAt,
      })
      .from(lostFoundItems)
      .innerJoin(users, eq(users.id, lostFoundItems.reporterId))
      .where(conds.length ? and(...conds) : undefined)
      .orderBy(desc(lostFoundItems.createdAt), desc(lostFoundItems.id))
      .limit(100);
  }

  async create(user: AuthUser, key: string, body: z.infer<typeof CreateLostFoundBody>) {
    return this.db.transaction(async (tx) => {
      const [idem] = await tx.select().from(idempotencyKeys).where(eq(idempotencyKeys.key, key)).limit(1);
      if (idem) {
        if (idem.userId !== user.id || idem.scope !== "lost_found.create") {
          throw new ConflictException("Idempotency-Key đã dùng cho yêu cầu khác");
        }
        const [existing] = await tx.select().from(lostFoundItems).where(eq(lostFoundItems.id, idem.resourceId)).limit(1);
        if (!existing) throw new ConflictException("Idempotency-Key không khớp tài nguyên");
        return { item: existing, duplicate: true };
      }

      const [{ seq }] = (await tx.execute(sql`SELECT nextval(pg_get_serial_sequence('lost_found_items', 'seq'))::int AS seq`)).rows as { seq: number }[];
      const id = `LF-${String(seq).padStart(4, "0")}`;

      const [item] = await tx
        .insert(lostFoundItems)
        .values({
          id,
          seq,
          kind: body.kind,
          title: body.title,
          place: body.place,
          description: body.description ?? null,
          photoUrls: body.photoUrls,
          status: body.kind === "FOUND" ? "KEEPING" : "SEEKING",
          reporterId: user.id,
        })
        .returning();

      await tx.insert(idempotencyKeys).values({ key, userId: user.id, scope: "lost_found.create", resourceId: id });
      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "lost_found.create",
        objectType: "lost_found",
        objectId: id,
        diff: { kind: body.kind, title: body.title, photos: body.photoUrls.length },
      });
      await tx.insert(outboxEvents).values({
        type: "lost_found.created",
        aggregateId: id,
        payload: { itemId: id, kind: body.kind, title: body.title, broadcast: true },
      });
      return { item, duplicate: false };
    });
  }

  async resolve(user: AuthUser, id: string) {
    return this.db.transaction(async (tx) => {
      const [row] = await tx.select().from(lostFoundItems).where(eq(lostFoundItems.id, id)).for("update").limit(1);
      if (!row) throw new NotFoundException("Không có tin đồ thất lạc này");
      if (row.reporterId !== user.id && user.role !== "MANAGER") {
        throw new ForbiddenException("Chỉ người đăng hoặc Phòng Quản trị được xác nhận đã trả");
      }
      if (row.status === "RETURNED") return row;

      const [updated] = await tx
        .update(lostFoundItems)
        .set({ status: "RETURNED", resolvedBy: user.id, resolvedAt: new Date() })
        .where(eq(lostFoundItems.id, id))
        .returning();

      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "lost_found.resolve",
        objectType: "lost_found",
        objectId: id,
        diff: { status: [row.status, "RETURNED"] },
      });
      await tx.insert(outboxEvents).values({
        type: "lost_found.resolved",
        aggregateId: id,
        payload: { itemId: id, status: "RETURNED", title: row.title, reporterId: row.reporterId, resolvedBy: user.id, broadcast: true },
      });
      return updated;
    });
  }
}

@Controller("lost-found")
export class LostFoundController {
  constructor(private readonly svc: LostFoundService) {}

  @Get()
  list(@Query({ schema: ListLostFoundQuery }) q: z.infer<typeof ListLostFoundQuery>) {
    return this.svc.list(q);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthUser,
    @Headers("idempotency-key") rawKey: string | undefined,
    @Body({ schema: CreateLostFoundBody }) body: z.infer<typeof CreateLostFoundBody>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const key = IdempotencyKey.safeParse(rawKey);
    if (!key.success) throw new BadRequestException(key.error.issues[0]?.message ?? "Thiếu header Idempotency-Key");
    const r = await this.svc.create(user, key.data, body);
    res.status(r.duplicate ? 200 : 201);
    return r;
  }

  @Patch(":id/resolve")
  resolve(@CurrentUser() user: AuthUser, @Param("id", { schema: LostFoundId }) id: string) {
    return this.svc.resolve(user, id);
  }
}

@Module({ controllers: [LostFoundController], providers: [LostFoundService], exports: [LostFoundService] })
export class LostFoundModule {}
