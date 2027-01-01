import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/index.js';
import { EmailsModule } from '../emails/index.js';
import {
  AuthQueries,
  LoginCommand,
  LogoutCommand,
  UpdateLocaleCommand,
} from './application/auth.use-cases.js';
import { LoginLimiter } from './application/login-limiter.js';
import {
  ChangePasswordCommand,
  ForgotPasswordCommand,
  PasswordNotices,
  SetPasswordCommand,
} from './application/password.use-cases.js';
import { LOGIN_ATTEMPT_REPOSITORY } from './application/ports/login-attempt.repository.port.js';
import { SESSION_REPOSITORY } from './application/ports/session.repository.port.js';
import { LoginAttemptRepository } from './infrastructure/persistence/login-attempt.repository.js';
import { SessionRepository } from './infrastructure/persistence/session.repository.js';
import { AuthController } from './presentation/auth.controller.js';

@Module({
  imports: [AccountsModule, EmailsModule],
  controllers: [AuthController],
  providers: [
    LoginCommand,
    LogoutCommand,
    AuthQueries,
    ForgotPasswordCommand,
    SetPasswordCommand,
    ChangePasswordCommand,
    PasswordNotices,
    LoginLimiter,
    UpdateLocaleCommand,
    { provide: SESSION_REPOSITORY, useClass: SessionRepository },
    { provide: LOGIN_ATTEMPT_REPOSITORY, useClass: LoginAttemptRepository },
  ],
})
export class AuthModule {}
