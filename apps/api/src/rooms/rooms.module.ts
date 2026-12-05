import { Controller, Get, Module, NotFoundException, Param } from "@nestjs/common";
import { and, asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { Public } from "../auth/auth.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { equipment, incidents, rooms } from "../db/schema.js";
import { OPEN_STATUSES } from "../domain/lifecycle.js";

/** Dữ liệu phòng công khai – trang mở ra sau khi quét QR, chưa cần đăng nhập */
@Controller("rooms")
export class RoomsController {
  constructor(@InjectDb() private readonly db: Db) {}

  @Public()
  @Get()
  list() {
    return this.db.select().from(rooms).orderBy(asc(rooms.floor), asc(rooms.code));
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

@Module({ controllers: [RoomsController] })
export class RoomsModule {}
