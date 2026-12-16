import { Body, Controller, Get, Injectable, Module, Post } from "@nestjs/common";
import { desc } from "drizzle-orm";
import { z } from "zod";
import { type AuthUser, CurrentUser, Roles } from "../auth/auth.js";
import { type Db, InjectDb } from "../db/db.module.js";
import { auditLogs, deviceLoans, outboxEvents } from "../db/schema.js";

const CreateLoanBody = z.object({
  room: z.string().min(2).max(120),
  receiveAt: z.string().min(2).max(60),
  returnAt: z.string().min(2).max(60),
  items: z.array(z.object({ name: z.string(), qty: z.number().int().min(1) })).min(1),
});

@Injectable()
export class CampusService {
  constructor(@InjectDb() private readonly db: Db) {}

  listLoans() {
    return this.db.select().from(deviceLoans).orderBy(desc(deviceLoans.createdAt));
  }

  async createLoan(body: z.infer<typeof CreateLoanBody>, user: AuthUser) {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(deviceLoans)
        .values({
          room: body.room,
          receiveAt: body.receiveAt,
          returnAt: body.returnAt,
          items: body.items,
          requesterName: user.name,
          status: "pending",
        })
        .returning();
      await tx.insert(auditLogs).values({
        actorId: user.id,
        actorLabel: user.name,
        action: "campus.loan_create",
        objectType: "device_loan",
        objectId: String(row.id),
        diff: { room: body.room },
      });
      await tx.insert(outboxEvents).values({
        type: "campus.loan_created",
        aggregateId: String(row.id),
        payload: { loanId: row.id, room: body.room, requesterName: user.name, audienceRoles: ["LECTURER"] },
      });
      return row;
    });
  }
}

@Controller("campus")
export class CampusController {
  constructor(private readonly campus: CampusService) {}

  @Get("loans")
  loans() {
    return this.campus.listLoans();
  }

  @Post("loans")
  @Roles("LECTURER", "MANAGER")
  createLoan(@Body({ schema: CreateLoanBody }) body: z.infer<typeof CreateLoanBody>, @CurrentUser() user: AuthUser) {
    return this.campus.createLoan(body, user);
  }
}

@Module({
  controllers: [CampusController],
  providers: [CampusService],
})
export class CampusModule {}
