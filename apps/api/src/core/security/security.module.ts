import { Global, Module } from '@nestjs/common';
import { CLOCK } from '../../common/ports/clock.port.js';
import { PASSWORD_HASHER } from '../../common/ports/password-hasher.port.js';
import { SECURITY_LOG } from '../../common/ports/security-log.port.js';
import { Argon2PasswordHasher } from './argon2-password-hasher.js';
import { PrismaSecurityLog } from './prisma-security-log.js';
import { SystemClock } from './system-clock.js';

@Global()
@Module({
  providers: [
    { provide: PASSWORD_HASHER, useClass: Argon2PasswordHasher },
    { provide: CLOCK, useClass: SystemClock },
    { provide: SECURITY_LOG, useClass: PrismaSecurityLog },
  ],
  exports: [PASSWORD_HASHER, CLOCK, SECURITY_LOG],
})
export class SecurityModule {}
