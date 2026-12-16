import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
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
import { and, asc, desc, eq, gte, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { type AuthUser, CurrentUser, Roles } from "../auth/auth.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { auditLogs, equipment, idempotencyKeys, incidents, maintenancePlans, maintenanceTasks, outboxEvents } from "../db/schema.js";
import { IdempotencyKey } from "../incidents/incidents.schemas.js";

const DateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày dạng YYYY-MM-DD");
const KindEnum = z.enum(["dien", "lanh", "av", "pccc", "it"]);

export const CreatePlanBody = z.object({
  groupName: z.string().trim().min(2).max(100),
  kind: KindEnum,
  deviceCount: z.coerce.number().int().min(1).max(1000),
  cycleDays: z.coerce.number().int().min(7).max(365),
  cycleLabel: z.string().trim().min(2).max(40),
  nextDate: DateStr,
  assigneeTeam: z.string().trim().min(2).max(80),
});

export const CreateTaskBody = z.object({
  planId: z.string().trim().min(1).max(40).optional(),
  title: z.string().trim().min(3).max(160),
  kind: KindEnum,
  scheduledDate: DateStr,
  scheduledTime: z.string().regex(/^\d{2}:\d{2}$/).default("08:00"),
  assigneeTeam: z.string().trim().min(2).max(80),
  roomCode: z.string().trim().min(1).max(60).optional(),
  equipmentCode: z.string().trim().min(1).max(40).optional(),
  source: z.enum(["MANUAL", "PLAN", "AI_SUGGESTION"]).default("MANUAL"),
  notes: z.string().trim().max(400).optional(),
});

export const UpdateTaskBody = z.object({
  status: z.enum(["SCHEDULED", "IN_PROGRESS", "DONE", "SKIPPED"]),
  notes: z.string().trim().max(400).optional(),
});

const TaskId = z.string().regex(/^MT-\d{4,}$/, "Mã công việc dạng MT-0001");

@Injectable()
export class MaintenanceService {
  constructor(@InjectDb() private readonly db: Db) {}

  async overview(weekStart?: string) {
    const start = weekStart ?? new Date().toISOString().slice(0, 10);
    const startMs = new Date(`${start}T00:00:00Z`).getTime();
    const end = new Date(startMs + 6 * 86_400_000).toISOString().slice(0, 10);

    const [plans, tasks, weekTasks, eqRepeats, roomRepeats] = await Promise.all([
      this.db.select().from(maintenancePlans).orderBy(asc(maintenancePlans.nextDate)),
      this.db.select().from(maintenanceTasks).orderBy(asc(maintenanceTasks.scheduledDate), asc(maintenanceTasks.scheduledTime)).limit(100),
      this.db
        .select()
        .from(maintenanceTasks)
        .where(and(gte(maintenanceTasks.scheduledDate, start), lte(maintenanceTasks.scheduledDate, end)))
        .orderBy(asc(maintenanceTasks.scheduledDate), asc(maintenanceTasks.scheduledTime)),
      this.db
        .select({
          code: incidents.equipmentCode,
          name: equipment.name,
          roomCode: equipment.roomCode,
          n: sql<number>`count(*)::int`,
        })
        .from(incidents)
        .innerJoin(equipment, eq(equipment.code, incidents.equipmentCode))
        .where(gte(incidents.createdAt, new Date(Date.now() - 90 * 86_400_000)))
        .groupBy(incidents.equipmentCode, equipment.name, equipment.roomCode)
        .orderBy(desc(sql`count(*)`))
        .limit(5),
      this.db
        .select({
          roomCode: incidents.roomCode,
          category: incidents.category,
          n: sql<number>`count(*)::int`,
        })
        .from(incidents)
        .where(gte(incidents.createdAt, new Date(Date.now() - 90 * 86_400_000)))
        .groupBy(incidents.roomCode, incidents.category)
        .orderBy(desc(sql`count(*)`))
        .limit(5),
    ]);

    const existingTitles = new Set(tasks.map((t) => t.title));
    const suggestions: { key: string; title: string; why: string; kind: z.infer<typeof KindEnum>; roomCode?: string; equipmentCode?: string; assigneeTeam: string; added: boolean }[] = [];

    for (const r of eqRepeats) {
      if (r.n < 2 || !r.code) continue;
      const title = `Kiểm tra / thay ${r.name} (${r.roomCode})`;
      suggestions.push({
        key: `eq:${r.code}`,
        title,
        why: `Thiết bị ${r.code} đã phát sinh ${r.n} sự cố trong 90 ngày qua.`,
        kind: "av",
        roomCode: r.roomCode,
        equipmentCode: r.code,
        assigneeTeam: "KTV âm thanh – hình ảnh",
        added: existingTitles.has(title),
      });
    }
    for (const r of roomRepeats) {
      if (r.n < 2) continue;
      const title = `Rà soát ${r.category === "ELECTRIC" ? "hệ thống điện" : r.category === "HVAC" ? "điều hoà" : "thiết bị"} ${r.roomCode}`;
      if (suggestions.some((s) => s.title === title)) continue;
      const kind: z.infer<typeof KindEnum> = r.category === "ELECTRIC" ? "dien" : r.category === "HVAC" ? "lanh" : r.category === "IT" ? "it" : r.category === "SAFETY" ? "pccc" : "av";
      suggestions.push({
        key: `room:${r.roomCode}:${r.category}`,
        title,
        why: `Phòng ${r.roomCode} có ${r.n} sự cố nhóm ${r.category} trong 90 ngày.`,
        kind,
        roomCode: r.roomCode,
        assigneeTeam: kind === "dien" ? "Tổ điện" : kind === "lanh" ? "Tổ điện lạnh" : kind === "it" ? "Tổ CNTT" : "KTV âm thanh – hình ảnh",
        added: existingTitles.has(title),
      });
    }

    return { weekStart: start, weekEnd: end, weekTasks, tasks, plans, suggestions: suggestions.slice(0, 4) };
  }

  async createPlan(user: AuthUser, body: z.infer<typeof CreatePlanBody>) {
    return this.db.transaction(async (tx) => {
      const id = `MP-${Date.now().toString(36).toUpperCase()}`;
      const [plan] = await tx.insert(maintenancePlans).values({ id, ...body, progressPct: 0 }).returning();
      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "maintenance.plan_create",
        objectType: "maintenance_plan",
        objectId: id,
        diff: { groupName: body.groupName, cycleLabel: body.cycleLabel },
      });
      await tx.insert(outboxEvents).values({
        type: "maintenance.updated",
        aggregateId: id,
        payload: { planId: id, audienceRoles: ["TECHNICIAN"] },
      });
      return plan;
    });
  }

  async createTask(user: AuthUser, key: string, body: z.infer<typeof CreateTaskBody>) {
    return this.db.transaction(async (tx) => {
      const [idem] = await tx.select().from(idempotencyKeys).where(eq(idempotencyKeys.key, key)).limit(1);
      if (idem) {
        if (idem.userId !== user.id || idem.scope !== "maintenance.create") {
          throw new ConflictException("Idempotency-Key đã dùng cho yêu cầu khác");
        }
        const [existing] = await tx.select().from(maintenanceTasks).where(eq(maintenanceTasks.id, idem.resourceId)).limit(1);
        if (!existing) throw new ConflictException("Idempotency-Key không khớp tài nguyên");
        return { task: existing, duplicate: true };
      }

      const [{ seq }] = (await tx.execute(sql`SELECT nextval(pg_get_serial_sequence('maintenance_tasks', 'seq'))::int AS seq`)).rows as { seq: number }[];
      const id = `MT-${String(seq).padStart(4, "0")}`;

      const [task] = await tx
        .insert(maintenanceTasks)
        .values({
          id,
          seq,
          planId: body.planId ?? null,
          title: body.title,
          kind: body.kind,
          scheduledDate: body.scheduledDate,
          scheduledTime: body.scheduledTime,
          assigneeTeam: body.assigneeTeam,
          roomCode: body.roomCode ?? null,
          equipmentCode: body.equipmentCode ?? null,
          source: body.source,
          notes: body.notes ?? null,
        })
        .returning();

      await tx.insert(idempotencyKeys).values({ key, userId: user.id, scope: "maintenance.create", resourceId: id });
      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "maintenance.task_create",
        objectType: "maintenance_task",
        objectId: id,
        diff: { title: body.title, scheduledDate: body.scheduledDate, source: body.source },
      });
      await tx.insert(outboxEvents).values({
        type: "maintenance.scheduled",
        aggregateId: id,
        payload: { taskId: id, title: body.title, scheduledDate: body.scheduledDate, audienceRoles: ["TECHNICIAN"] },
      });

      return { task, duplicate: false };
    });
  }

  async updateTask(user: AuthUser, id: string, body: z.infer<typeof UpdateTaskBody>) {
    return this.db.transaction(async (tx) => {
      const [row] = await tx.select().from(maintenanceTasks).where(eq(maintenanceTasks.id, id)).for("update").limit(1);
      if (!row) throw new NotFoundException("Không có công việc bảo trì này");

      const [updated] = await tx
        .update(maintenanceTasks)
        .set({
          status: body.status,
          notes: body.notes ?? row.notes,
          completedAt: body.status === "DONE" ? new Date() : row.completedAt,
        })
        .where(eq(maintenanceTasks.id, id))
        .returning();

      if (row.planId) {
        const planTasks = await tx.select().from(maintenanceTasks).where(eq(maintenanceTasks.planId, row.planId));
        if (planTasks.length > 0) {
          const done = planTasks.filter((t) => t.status === "DONE").length;
          const pct = Math.round((done / planTasks.length) * 100);
          await tx.update(maintenancePlans).set({ progressPct: pct }).where(eq(maintenancePlans.id, row.planId));
        }
      }

      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "maintenance.task_update",
        objectType: "maintenance_task",
        objectId: id,
        diff: { status: [row.status, body.status] },
      });
      await tx.insert(outboxEvents).values({
        type: "maintenance.updated",
        aggregateId: id,
        payload: { taskId: id, status: body.status, audienceRoles: ["TECHNICIAN"] },
      });
      return updated;
    });
  }
}

@Controller("maintenance")
export class MaintenanceController {
  constructor(private readonly svc: MaintenanceService) {}

  @Roles("MANAGER", "TECHNICIAN")
  @Get()
  overview(@Query("weekStart", { schema: DateStr.optional() }) weekStart?: string) {
    return this.svc.overview(weekStart);
  }

  @Roles("MANAGER")
  @Post("plans")
  createPlan(@CurrentUser() user: AuthUser, @Body({ schema: CreatePlanBody }) body: z.infer<typeof CreatePlanBody>) {
    return this.svc.createPlan(user, body);
  }

  @Roles("MANAGER")
  @Post("tasks")
  async createTask(
    @CurrentUser() user: AuthUser,
    @Headers("idempotency-key") rawKey: string | undefined,
    @Body({ schema: CreateTaskBody }) body: z.infer<typeof CreateTaskBody>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const key = IdempotencyKey.safeParse(rawKey);
    if (!key.success) throw new BadRequestException(key.error.issues[0]?.message ?? "Thiếu header Idempotency-Key");
    const r = await this.svc.createTask(user, key.data, body);
    res.status(r.duplicate ? 200 : 201);
    return r;
  }

  @Roles("MANAGER", "TECHNICIAN")
  @Patch("tasks/:id")
  updateTask(
    @CurrentUser() user: AuthUser,
    @Param("id", { schema: TaskId }) id: string,
    @Body({ schema: UpdateTaskBody }) body: z.infer<typeof UpdateTaskBody>,
  ) {
    return this.svc.updateTask(user, id, body);
  }
}

@Module({ controllers: [MaintenanceController], providers: [MaintenanceService], exports: [MaintenanceService] })
export class MaintenanceModule {}
