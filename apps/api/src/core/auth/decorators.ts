import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Permission } from '@cafe/shared';
import type { Request } from 'express';
import type { Actor } from '../../common/access/actor.js';

/** Ai gọi được endpoint. Mỗi endpoint khai báo đúng một trong ba decorator dưới đây, thiếu thì bị từ chối (spec 01 BR-15). */
export const ENDPOINT_ACCESS = 'auth:endpointAccess';

export const AccessKind = { PUBLIC: 'public', SIGNED_IN: 'signed-in', PERMISSION: 'permission' } as const;
export type AccessKind = (typeof AccessKind)[keyof typeof AccessKind];

export type EndpointAccess =
  | { kind: typeof AccessKind.PUBLIC }
  | { kind: typeof AccessKind.SIGNED_IN }
  | { kind: typeof AccessKind.PERMISSION; permission: Permission };

const access = (value: EndpointAccess) => SetMetadata(ENDPOINT_ACCESS, value);

/** Không cần đăng nhập. */
export const Public = () => access({ kind: AccessKind.PUBLIC });

/** Ai đăng nhập cũng gọi được: chỉ dùng cho việc của chính người đó (xem thông tin của mình, đăng xuất). */
export const SignedIn = () => access({ kind: AccessKind.SIGNED_IN });

/** Người gọi phải có quyền này. */
export const RequirePermission = (permission: Permission) =>
  access({ kind: AccessKind.PERMISSION, permission });

export interface AuthenticatedRequest extends Request {
  actor?: Actor;
}

/** Người đang thao tác (đã được `SessionGuard` gắn vào request). */
export const CurrentActor = createParamDecorator((_: unknown, ctx: ExecutionContext): Actor => {
  const actor = ctx.switchToHttp().getRequest<AuthenticatedRequest>().actor;
  if (!actor) throw new Error('CurrentActor dùng trên endpoint @Public: sai cấu hình');
  return actor;
});
