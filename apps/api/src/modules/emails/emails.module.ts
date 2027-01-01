import { Module } from '@nestjs/common';
import { ENV, type Env } from '../../config/env.js';
import { EmailsFacade } from './application/emails.facade.js';
import { EMAIL_LOG_REPOSITORY } from './application/ports/email-log.repository.port.js';
import { WEB_ORIGIN } from './application/ports/web-origin.port.js';
import { EmailLogRepository } from './infrastructure/persistence/email-log.repository.js';

@Module({
  providers: [
    EmailsFacade,
    { provide: EMAIL_LOG_REPOSITORY, useClass: EmailLogRepository },
    // `origin`: bỏ dấu `/` thừa ở cuối.
    { provide: WEB_ORIGIN, inject: [ENV], useFactory: (env: Env) => new URL(env.WEB_ORIGIN).origin },
  ],
  exports: [EmailsFacade],
})
export class EmailsModule {}
