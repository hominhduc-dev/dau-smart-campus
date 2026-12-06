import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  ForbiddenException,
  createParamDecorator,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { eq } from "drizzle-orm";
import type { Request } from "express";
import { type Db, InjectDb } from "../db/db.module.js";
import { type Role, users } from "../db/schema.js";

/** Thông tin người dùng gắn vào request sau khi xác thực JWT */
export interface AuthUser {
  id: string;
  role: Role;
  name: string;
}

export interface JwtClaims {
  sub: string;
  role: Role;
  name: string;
}

const IS_PUBLIC = "isPublic";
const ROLES = "roles";

/** Route không cần đăng nhập */
export const Public = () => SetMetadata(IS_PUBLIC, true);
/** Chỉ các vai trò này được gọi route */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthUser => {
  return ctx.switchToHttp().getRequest<Request & { user: AuthUser }>().user;
});

/**
 * Guard toàn cục: xác thực Bearer JWT rồi kiểm tra @Roles (RBAC).
 * Trạng thái và vai trò đọc lại từ bảng users (một truy vấn theo khoá chính) để khoá tài khoản có hiệu lực ngay (FR-AUTH-06).
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    @InjectDb() private readonly db: Db,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    // Socket.IO xác thực một lần lúc kết nối (EventsGateway.handleConnection)
    if (ctx.getType() !== "http") return true;
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;

    const req = ctx.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const [type, token] = (req.headers.authorization ?? "").split(" ");
    if (type !== "Bearer" || !token) throw new UnauthorizedException("Cần đăng nhập");
    let c: JwtClaims;
    try {
      c = await this.jwt.verifyAsync<JwtClaims>(token);
    } catch {
      throw new UnauthorizedException("Phiên đăng nhập không hợp lệ hoặc đã hết hạn");
    }
    const [u] = await this.db.select({ role: users.role, active: users.active }).from(users).where(eq(users.id, c.sub)).limit(1);
    if (!u?.active) throw new UnauthorizedException("Tài khoản đã bị khoá hoặc không còn tồn tại");
    req.user = { id: c.sub, role: u.role, name: c.name };

    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES, targets);
    if (roles && !roles.includes(req.user.role)) throw new ForbiddenException("Vai trò của bạn không được thực hiện thao tác này");
    return true;
  }
}
