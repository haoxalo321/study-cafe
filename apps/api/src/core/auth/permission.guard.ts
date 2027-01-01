import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ErrorCode, hasPermission } from '@cafe/shared';
import { ForbiddenError } from '../../common/errors/domain-error.js';
import { msg } from '../../common/i18n/msg.js';
import { AccessKind, type AuthenticatedRequest } from './decorators.js';
import { endpointAccessOf } from './endpoint-access.js';

/** Chạy sau `SessionGuard`. Endpoint không khai báo ai gọi được → từ chối mặc định (spec 01 BR-15). */
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const access = endpointAccessOf(this.reflector, ctx);
    if (access?.kind === AccessKind.PUBLIC) return true;

    const { actor } = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (actor && access?.kind === AccessKind.SIGNED_IN) return true;
    if (actor && access?.kind === AccessKind.PERMISSION && hasPermission(actor.role, access.permission))
      return true;
    throw new ForbiddenError(ErrorCode.AUTH_FORBIDDEN, msg('common.http.forbidden'));
  }
}
