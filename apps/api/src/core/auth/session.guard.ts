import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AccountStatus, ErrorCode } from '@cafe/shared';
import { UnauthenticatedError } from '../../common/errors/domain-error.js';
import { msg } from '../../common/i18n/msg.js';
import { CLOCK, type ClockPort } from '../../common/ports/clock.port.js';
import { PrismaService } from '../database/prisma.service.js';
import { AccessKind, type AuthenticatedRequest } from './decorators.js';
import { endpointAccessOf } from './endpoint-access.js';
import { sessionTokenOf } from './session-cookie.js';
import { hashSecretToken } from '../security/secret-token.js';

/**
 * Guard toàn cục: mọi endpoint cần phiên còn hạn, trừ khi `@Public`. Đọc database ở mỗi request nên khóa tài khoản hoặc
 * đổi vai trò có hiệu lực ngay (spec 01 BR-11).
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    @Inject(CLOCK) private readonly clock: ClockPort,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (endpointAccessOf(this.reflector, ctx)?.kind === AccessKind.PUBLIC) return true;

    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = sessionTokenOf(req);
    const session = token
      ? await this.prisma.session.findFirst({
          where: {
            tokenHash: hashSecretToken(token),
            expiresAt: { gt: this.clock.now() },
            user: { status: AccountStatus.ACTIVE },
          },
          select: { user: { select: { id: true, role: true } } },
        })
      : null;
    if (!session) throw new UnauthenticatedError(ErrorCode.AUTH_UNAUTHENTICATED, msg('common.auth.session'));
    req.actor = session.user;
    return true;
  }
}
