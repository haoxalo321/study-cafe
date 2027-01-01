import { Global, Module } from '@nestjs/common';
import { EMAIL_SENDER } from '../../common/ports/email-sender.port.js';
import { ENV, type Env } from '../../config/env.js';
import { createEmailSender } from './create-email-sender.js';

/** Cổng gửi email dùng chung, adapter theo `EMAIL_DRIVER` (ADR-008). */
@Global()
@Module({
  providers: [{ provide: EMAIL_SENDER, inject: [ENV], useFactory: (env: Env) => createEmailSender(env) }],
  exports: [EMAIL_SENDER],
})
export class EmailModule {}
