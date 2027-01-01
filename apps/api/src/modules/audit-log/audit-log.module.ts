import { Module } from '@nestjs/common';
import { AuditLogQueries } from './application/audit-log.queries.js';
import { AUDIT_LOG_READ } from './application/ports/audit-log.read.port.js';
import { AuditLogReadRepository } from './infrastructure/persistence/audit-log.read.repository.js';
import { AuditLogController } from './presentation/audit-log.controller.js';

@Module({
  controllers: [AuditLogController],
  providers: [AuditLogQueries, { provide: AUDIT_LOG_READ, useClass: AuditLogReadRepository }],
})
export class AuditLogModule {}
