import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ConfigModule } from '../config/config.module.js';
import { CoreAuthModule } from './auth/core-auth.module.js';
import { DatabaseModule } from './database/database.module.js';
import { EmailModule } from './email/email.module.js';
import { AfterResponseModule } from './http/after-response.module.js';
import { AllExceptionsFilter } from './http/all-exceptions.filter.js';
import { HealthController } from './http/health.controller.js';
import { ResponseEnvelopeInterceptor } from './http/response-envelope.interceptor.js';
import { createValidationPipe } from './http/validation.pipe.js';
import { I18nModule } from './i18n/i18n.module.js';
import { DataRetention } from './database/data-retention.js';
import { RetentionController } from './http/retention.controller.js';
import { SecurityModule } from './security/security.module.js';
import { StorageModule } from './storage/storage.module.js';

/** Hạ tầng xuyên suốt. Không chứa nghiệp vụ. */
@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    I18nModule,
    SecurityModule,
    CoreAuthModule,
    EmailModule,
    StorageModule,
    AfterResponseModule,
  ],
  controllers: [HealthController, RetentionController],
  providers: [
    DataRetention,
    { provide: APP_PIPE, useFactory: createValidationPipe },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseEnvelopeInterceptor },
  ],
})
export class CoreModule {}
