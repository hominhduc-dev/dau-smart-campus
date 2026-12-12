import { BadRequestException, Body, Controller, Delete, Get, Headers, HttpCode, Module, Param, Patch, Post, Put, Query, Res, UseInterceptors } from "@nestjs/common";
import type { Response } from "express";
import { z } from "zod";
import { type AuthUser, CurrentUser, Roles } from "../auth/auth.js";
import { RateLimit, RateLimitInterceptor } from "../auth/rate-limit.js";
import { IncidentsService } from "./incidents.service.js";
import {
  AssignBody,
  ConfirmClassificationBody,
  CreateIncidentBody,
  IdempotencyKey,
  ListQuery,
  MessageBody,
  RatingBody,
  EscalateBody,
  ReclassifyBody,
  TransitionBody,
} from "./incidents.schemas.js";

const IdParam = z.string().regex(/^SC-\d{4,}$/, "Mã sự cố dạng SC-0128");

@Controller("incidents")
export class IncidentsController {
  constructor(private readonly incidents: IncidentsService) {}

  /**
   * Tạo sự cố. Bắt buộc header Idempotency-Key.
   * 201 khi tạo mới · 200 + merged=true khi gộp vào sự cố trùng đang mở (FR-REP-07) · 200 + duplicate=true khi gửi lại cùng khoá (không tạo thêm).
   * Quá số báo cáo mới cho phép trong cửa sổ → 429 RATE_LIMITED (NFR-11); gửi lại cùng khoá không bị tính.
   */
  @Post()
  @RateLimit("incidentCreate")
  @UseInterceptors(RateLimitInterceptor)
  async create(
    @CurrentUser() user: AuthUser,
    @Headers("idempotency-key") rawKey: string | undefined,
    @Body({ schema: CreateIncidentBody }) body: z.infer<typeof CreateIncidentBody>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const key = IdempotencyKey.safeParse(rawKey);
    if (!key.success) throw new BadRequestException(key.error.issues[0]?.message ?? "Thiếu header Idempotency-Key");
    const { incident, duplicate, merged } = await this.incidents.create(user, key.data, body);
    res.status(duplicate || merged ? 200 : 201);
    return { id: incident.id, duplicate, merged, incident };
  }

  @Get()
  list(@CurrentUser() user: AuthUser, @Query({ schema: ListQuery }) q: z.infer<typeof ListQuery>) {
    return q.detail ? this.incidents.listDetailed(user, q.status) : this.incidents.list(user, q.status);
  }

  @Get("hidden-chats")
  listHiddenChats(@CurrentUser() user: AuthUser) {
    return this.incidents.listHiddenChats(user);
  }

  @Get(":id")
  detail(@CurrentUser() user: AuthUser, @Param("id", { schema: IdParam }) id: string) {
    return this.incidents.detail(user, id);
  }

  @Patch(":id/status")
  transition(
    @CurrentUser() user: AuthUser,
    @Param("id", { schema: IdParam }) id: string,
    @Body({ schema: TransitionBody }) body: z.infer<typeof TransitionBody>,
  ) {
    return this.incidents.transition(user, id, body);
  }

  @Roles("MANAGER")
  @Get(":id/candidates")
  candidates(@Param("id", { schema: IdParam }) id: string) {
    return this.incidents.candidates(id);
  }

  @Roles("MANAGER")
  @Post(":id/assign")
  assign(
    @CurrentUser() user: AuthUser,
    @Param("id", { schema: IdParam }) id: string,
    @Body({ schema: AssignBody }) body: z.infer<typeof AssignBody>,
  ) {
    return this.incidents.assign(user, id, body.staffId);
  }

  /** Chấp nhận phân loại hiện tại (AI hoặc luật) – FR-AI-04 */
  @Roles("MANAGER")
  @Post(":id/classification/confirm")
  @HttpCode(200)
  confirmClassification(
    @CurrentUser() user: AuthUser,
    @Param("id", { schema: IdParam }) id: string,
    @Body({ schema: ConfirmClassificationBody }) body: z.infer<typeof ConfirmClassificationBody>,
  ) {
    return this.incidents.confirmClassification(user, id, body.expected);
  }

  /** Sửa tay danh mục / mức ưu tiên – tính lại hạn SLA (FR-AI-04) */
  @Roles("MANAGER")
  @Patch(":id/classification")
  reclassify(
    @CurrentUser() user: AuthUser,
    @Param("id", { schema: IdParam }) id: string,
    @Body({ schema: ReclassifyBody }) body: z.infer<typeof ReclassifyBody>,
  ) {
    return this.incidents.reclassify(user, id, body);
  }

  /** Chuyển cấp thủ công (FR-SLA-08) */
  @Roles("MANAGER")
  @Post(":id/escalate")
  @HttpCode(200)
  escalate(
    @CurrentUser() user: AuthUser,
    @Param("id", { schema: IdParam }) id: string,
    @Body({ schema: EscalateBody }) body: z.infer<typeof EscalateBody>,
  ) {
    return this.incidents.escalate(user, id, body);
  }

  @Post(":id/messages")
  message(
    @CurrentUser() user: AuthUser,
    @Param("id", { schema: IdParam }) id: string,
    @Body({ schema: MessageBody }) body: z.infer<typeof MessageBody>,
  ) {
    return this.incidents.postMessage(user, id, body.text);
  }

  @Put(":id/hide-chat")
  hideChat(@CurrentUser() user: AuthUser, @Param("id", { schema: IdParam }) id: string) {
    return this.incidents.hideChat(user, id);
  }

  @Delete(":id/hide-chat")
  unhideChat(@CurrentUser() user: AuthUser, @Param("id", { schema: IdParam }) id: string) {
    return this.incidents.unhideChat(user, id);
  }

  @Post(":id/rating")
  @HttpCode(200)
  rate(
    @CurrentUser() user: AuthUser,
    @Param("id", { schema: IdParam }) id: string,
    @Body({ schema: RatingBody }) body: z.infer<typeof RatingBody>,
  ) {
    return this.incidents.rate(user, id, body.stars);
  }
}

@Module({
  controllers: [IncidentsController],
  providers: [IncidentsService],
  exports: [IncidentsService],
})
export class IncidentsModule {}
