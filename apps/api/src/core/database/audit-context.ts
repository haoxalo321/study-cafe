import { CLS_REQ, type ClsService, ClsServiceManager } from 'nestjs-cls';
import type { ActingUserPort } from '../../common/ports/acting-user.port.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { AuthenticatedRequest } from '../auth/decorators.js';
import type { RequestWithId } from '../logger/request-id.js';

const ACTING_USER_KEY = 'actingUserId';
const cls = (): ClsService => ClsServiceManager.getClsService();

export class ClsActingUser implements ActingUserPort {
  actAs(userId: string): void {
    cls().set(ACTING_USER_KEY, userId);
  }
}

/**
 * Câu đầu mỗi transaction: người thao tác và mã request, cho trigger `audit` đọc (ADR-011). Chỉ có hiệu lực trong
 * transaction nên không dính sang yêu cầu khác dùng chung kết nối. null = việc của hệ thống.
 */
export function auditContextSql(): Prisma.Sql | null {
  if (!cls().isActive()) return null;
  const req = cls().get<(AuthenticatedRequest & RequestWithId) | undefined>(CLS_REQ);
  const actorId = req?.actor?.id ?? cls().get<string | undefined>(ACTING_USER_KEY) ?? '';
  return Prisma.sql`SELECT set_config('app.actor_id', ${actorId}, true), set_config('app.request_id', ${req?.requestId ?? ''}, true)`;
}
