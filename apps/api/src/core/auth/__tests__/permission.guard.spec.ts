import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Permission, Role } from '@cafe/shared';
import { ForbiddenError } from '../../../common/errors/domain-error.js';
import { AccessKind, type EndpointAccess } from '../decorators.js';
import { PermissionGuard } from '../permission.guard.js';

const ctx = (role?: Role): ExecutionContext =>
  ({
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ actor: role && { id: 'u1', role } }) }),
  }) as unknown as ExecutionContext;

const guardWith = (access?: EndpointAccess) =>
  new PermissionGuard({ getAllAndOverride: () => access } as unknown as Reflector);

describe('PermissionGuard', () => {
  const viewAccounts = guardWith({ kind: AccessKind.PERMISSION, permission: Permission.ACCOUNT_VIEW });

  it('endpoint không khai báo ai gọi được → từ chối cả chủ quán (spec 01 BR-15)', () => {
    expect(() => guardWith().canActivate(ctx(Role.OWNER))).toThrow(ForbiddenError);
  });

  it('có quyền thì cho qua, thiếu quyền thì từ chối', () => {
    expect(viewAccounts.canActivate(ctx(Role.OWNER))).toBe(true);
    expect(() => viewAccounts.canActivate(ctx(Role.STAFF))).toThrow(ForbiddenError);
    expect(() => viewAccounts.canActivate(ctx())).toThrow(ForbiddenError);
  });

  it('@SignedIn cho mọi người đã đăng nhập, @Public cho mọi người', () => {
    const signedIn = guardWith({ kind: AccessKind.SIGNED_IN });
    expect(signedIn.canActivate(ctx(Role.STAFF))).toBe(true);
    expect(() => signedIn.canActivate(ctx())).toThrow(ForbiddenError);
    expect(guardWith({ kind: AccessKind.PUBLIC }).canActivate(ctx())).toBe(true);
  });
});
