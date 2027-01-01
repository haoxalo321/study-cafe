import { Module } from '@nestjs/common';
import { SECURITY_LOG_READ } from './application/ports/security-log.read.port.js';
import { SecurityLogQueries } from './application/security-log.queries.js';
import { SecurityLogReadRepository } from './infrastructure/persistence/security-log.read.repository.js';
import { SecurityLogController } from './presentation/security-log.controller.js';

@Module({
  controllers: [SecurityLogController],
  providers: [SecurityLogQueries, { provide: SECURITY_LOG_READ, useClass: SecurityLogReadRepository }],
})
export class SecurityLogModule {}
