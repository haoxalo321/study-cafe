import { Module } from '@nestjs/common';
import { ENV, type Env } from '../../config/env.js';
import { EmailLogQueries } from './application/email-log.queries.js';
import { EmailsFacade } from './application/emails.facade.js';
import { EMAIL_LOG_READ } from './application/ports/email-log.read.port.js';
import { EMAIL_LOG_REPOSITORY } from './application/ports/email-log.repository.port.js';
import { WEB_ORIGIN } from './application/ports/web-origin.port.js';
import { EmailLogReadRepository } from './infrastructure/persistence/email-log.read.repository.js';
import { EmailLogRepository } from './infrastructure/persistence/email-log.repository.js';
import { EmailLogsController } from './presentation/email-logs.controller.js';

@Module({
  controllers: [EmailLogsController],
  providers: [
    EmailsFacade,
    EmailLogQueries,
    { provide: EMAIL_LOG_READ, useClass: EmailLogReadRepository },
    { provide: EMAIL_LOG_REPOSITORY, useClass: EmailLogRepository },
    // `origin`: bỏ dấu `/` thừa ở cuối.
    { provide: WEB_ORIGIN, inject: [ENV], useFactory: (env: Env) => new URL(env.WEB_ORIGIN).origin },
  ],
  exports: [EmailsFacade],
})
export class EmailsModule {}
