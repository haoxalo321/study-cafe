import { Module } from '@nestjs/common';
import { EmailsModule } from '../emails/index.js';
import { AccountQueries } from './application/account.queries.js';
import { AccountCommands } from './application/account.use-cases.js';
import { AccountsFacade } from './application/accounts.facade.js';
import { PasswordLinks } from './application/password-links.js';
import { ACCOUNT_READ } from './application/ports/account.read.port.js';
import { ACCOUNT_REPOSITORY } from './application/ports/account.repository.port.js';
import { PASSWORD_TOKEN_REPOSITORY } from './application/ports/password-token.repository.port.js';
import { AccountReadRepository } from './infrastructure/persistence/account.read.repository.js';
import { AccountRepository } from './infrastructure/persistence/account.repository.js';
import { PasswordTokenRepository } from './infrastructure/persistence/password-token.repository.js';
import { AccountsController } from './presentation/accounts.controller.js';

@Module({
  imports: [EmailsModule],
  controllers: [AccountsController],
  providers: [
    AccountQueries,
    AccountCommands,
    AccountsFacade,
    PasswordLinks,
    { provide: ACCOUNT_REPOSITORY, useClass: AccountRepository },
    { provide: ACCOUNT_READ, useClass: AccountReadRepository },
    { provide: PASSWORD_TOKEN_REPOSITORY, useClass: PasswordTokenRepository },
  ],
  exports: [AccountsFacade],
})
export class AccountsModule {}
