import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { SESSION_REVOKER } from '../../common/ports/session-revoker.port.js';
import { PermissionGuard } from './permission.guard.js';
import { SessionRevokerAdapter } from './session-revoker.adapter.js';
import { SessionGuard } from './session.guard.js';

@Global()
@Module({
  providers: [
    // Thứ tự quan trọng: xác thực trước, phân quyền sau.
    { provide: APP_GUARD, useClass: SessionGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
    { provide: SESSION_REVOKER, useClass: SessionRevokerAdapter },
  ],
  exports: [SESSION_REVOKER],
})
export class CoreAuthModule {}
