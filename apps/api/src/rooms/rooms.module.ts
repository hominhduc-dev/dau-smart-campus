import { BadRequestException, Body, Controller, Get, Headers, Module, NotFoundException, Param, Patch, Post, Query, Res } from "@nestjs/common";
import type { Response } from "express";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { type AuthUser, CurrentUser, Public, Roles } from "../auth/auth.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { categories, equipment, incidents, type Priority, rooms } from "../db/schema.js";
import { OPEN_STATUSES } from "../domain/lifecycle.js";
import { IdempotencyKey } from "../incidents/incidents.schemas.js";
import { CreateEquipmentBody, EquipmentCode, ListEquipmentQuery, UpdateEquipmentBody } from "./equipment.schemas.js";
import { EquipmentService } from "./equipment.service.js";

/**
 * Dữ liệu phòng công khai – trang mở ra sau khi quét QR, chưa cần đăng nhập.
 * Phòng cố định theo sơ đồ mặt bằng (D20): không có route thêm/sửa/xoá phòng.
 */
@Controller("rooms")
export class RoomsController {
  constructor(@InjectDb() private readonly db: Db) {}

  @Public()
  @Get()
  list() {
    return this.db.select().from(rooms).orderBy(asc(rooms.floor), asc(rooms.code));
  }

  /**
   * GET /rooms/status – số sự cố đang mở theo phòng và mức cao nhất, để tô màu sơ đồ (FR-ROOM-03).
   * Công khai như trang phòng: không có người báo, tiêu đề hay mô tả.
   */
  @Public()
  @Get("status")
  async status() {
    const rows = await this.db
      .select({ roomCode: incidents.roomCode, priority: incidents.priority, n: sql<number>`count(*)::int` })
      .from(incidents)
      .where(inArray(incidents.status, OPEN_STATUSES))
      .groupBy(incidents.roomCode, incidents.priority);
    return summarizeRoomStatus(rows);
  }

  @Public()
  @Get(":slug")
  async detail(@Param("slug", { schema: z.string().regex(/^[a-z0-9-]{1,60}$/) }) slug: string) {
    const [room] = await this.db.select().from(rooms).where(eq(rooms.slug, slug)).limit(1);
    if (!room) throw new NotFoundException("Không có phòng này");
    const [items, open] = await Promise.all([
      this.db.select().from(equipment).where(eq(equipment.roomCode, room.code)).orderBy(asc(equipment.code)),
      // Chỉ trả thông tin tối thiểu để cảnh báo "đã có người báo" – không lộ người báo
      this.db
        .select({ id: incidents.id, title: incidents.title, status: incidents.status, equipmentCode: incidents.equipmentCode })
        .from(incidents)
        .where(and(eq(incidents.roomCode, room.code), inArray(incidents.status, OPEN_STATUSES))),
    ]);
    return { ...room, equipment: items, openIncidents: open };
  }
}

const RANK: Record<Priority, number> = { EMERGENCY: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

/** Gộp các dòng (phòng, mức, số lượng) thành một dòng mỗi phòng: tổng số và mức cao nhất */
export function summarizeRoomStatus(rows: { roomCode: string; priority: Priority; n: number }[]) {
  const m = new Map<string, { roomCode: string; open: number; priority: Priority }>();
  for (const r of rows) {
    const cur = m.get(r.roomCode);
    if (!cur) m.set(r.roomCode, { roomCode: r.roomCode, open: r.n, priority: r.priority });
    else {
      cur.open += r.n;
      if (RANK[r.priority] < RANK[cur.priority]) cur.priority = r.priority;
    }
  }
  return [...m.values()].sort((a, b) => a.roomCode.localeCompare(b.roomCode));
}

/** Quản lý thiết bị (FR-ROOM-04): chỉ Phòng Quản trị ghi; xem chi tiết một thiết bị là công khai (QR thiết bị) */
@Controller("equipment")
export class EquipmentController {
  constructor(private readonly equipment: EquipmentService) {}

  @Roles("MANAGER")
  @Get()
  list(@Query({ schema: ListEquipmentQuery }) q: z.infer<typeof ListEquipmentQuery>) {
    return this.equipment.list(q.roomCode);
  }

  @Public()
  @Get(":code")
  detail(@Param("code", { schema: EquipmentCode }) code: string) {
    return this.equipment.publicDetail(code);
  }

  /** Thêm thiết bị. Bắt buộc Idempotency-Key · 201 tạo mới · 200 + duplicate=true khi gửi lại cùng khoá */
  @Roles("MANAGER")
  @Post()
  async create(
    @CurrentUser() user: AuthUser,
    @Headers("idempotency-key") rawKey: string | undefined,
    @Body({ schema: CreateEquipmentBody }) body: z.infer<typeof CreateEquipmentBody>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const key = IdempotencyKey.safeParse(rawKey);
    if (!key.success) throw new BadRequestException(key.error.issues[0]?.message ?? "Thiếu header Idempotency-Key");
    const r = await this.equipment.create(user, key.data, body);
    res.status(r.duplicate ? 200 : 201);
    return r;
  }

  @Roles("MANAGER")
  @Patch(":code")
  update(
    @CurrentUser() user: AuthUser,
    @Param("code", { schema: EquipmentCode }) code: string,
    @Body({ schema: UpdateEquipmentBody }) body: z.infer<typeof UpdateEquipmentBody>,
  ) {
    return this.equipment.update(user, code, body);
  }
}

/**
 * GET /categories/public – danh mục sự cố (tên, tổ phụ trách, mức mặc định, từ khoá) cho mọi màn giao diện.
 * Công khai như danh sách phòng: dữ liệu cấu hình, không có số liệu sự cố. Quản lý sửa ở PATCH /categories/:code.
 */
@Controller("categories")
export class CategoriesController {
  constructor(@InjectDb() private readonly db: Db) {}

  @Public()
  @Get("public")
  list() {
    return this.db
      .select({ code: categories.code, name: categories.name, team: categories.team, defaultPriority: categories.defaultPriority, keywords: categories.keywords })
      .from(categories)
      .orderBy(asc(categories.code));
  }
}

@Module({ controllers: [RoomsController, CategoriesController, EquipmentController], providers: [EquipmentService] })
export class RoomsModule {}
