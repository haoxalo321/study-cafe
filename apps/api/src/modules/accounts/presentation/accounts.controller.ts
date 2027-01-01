import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  type AccountCounts,
  type AccountListItem,
  API_ROUTES,
  type CountAccountsQuery,
  countAccountsQuerySchema,
  type CreateAccountInput,
  createAccountSchema,
  type EmailResendResult,
  type InvitationResult,
  type ListAccountsQuery,
  listAccountsQuerySchema,
  Permission,
  ROUTE_PARAM,
  type UpdateAccountInput,
  updateAccountSchema,
} from '@cafe/shared';
import type { Actor } from '../../../common/access/actor.js';
import type { Paginated } from '../../../common/pagination/paginated.js';
import type { SeenVersion } from '../../../common/ports/record-version.port.js';
import { CurrentActor, RequirePermission } from '../../../core/auth/decorators.js';
import { RecordVersion } from '../../../core/http/record-version.decorator.js';
import { AccountQueries } from '../application/account.queries.js';
import { AccountCommands } from '../application/account.use-cases.js';

@ApiTags('accounts')
@Controller()
export class AccountsController {
  constructor(
    private readonly queries: AccountQueries,
    private readonly commands: AccountCommands,
  ) {}

  @Get(API_ROUTES.ACCOUNTS)
  @RequirePermission(Permission.ACCOUNT_VIEW)
  list(
    @Query({ schema: listAccountsQuerySchema }) query: ListAccountsQuery,
  ): Promise<Paginated<AccountListItem>> {
    return this.queries.list(query);
  }

  @Get(API_ROUTES.ACCOUNT_COUNTS)
  @RequirePermission(Permission.ACCOUNT_VIEW)
  counts(@Query({ schema: countAccountsQuerySchema }) query: CountAccountsQuery): Promise<AccountCounts> {
    return this.queries.counts(query);
  }

  @Post(API_ROUTES.ACCOUNTS)
  @RequirePermission(Permission.ACCOUNT_CREATE)
  create(@Body({ schema: createAccountSchema }) body: CreateAccountInput): Promise<InvitationResult> {
    return this.commands.create(body);
  }

  @Post(API_ROUTES.ACCOUNT_RESEND_INVITATION)
  @RequirePermission(Permission.ACCOUNT_CREATE)
  @HttpCode(HttpStatus.OK)
  resendInvitation(@Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string): Promise<InvitationResult> {
    return this.commands.resendInvitation(id);
  }

  @Post(API_ROUTES.EMAIL_LOG_RESEND)
  @RequirePermission(Permission.ACCOUNT_CREATE)
  @HttpCode(HttpStatus.OK)
  resendEmail(@Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string): Promise<EmailResendResult> {
    return this.commands.resendEmail(id);
  }

  @Patch(API_ROUTES.ACCOUNT)
  @RequirePermission(Permission.ACCOUNT_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  update(
    @Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string,
    @Body({ schema: updateAccountSchema }) body: UpdateAccountInput,
    @CurrentActor() actor: Actor,
    @RecordVersion() seen: SeenVersion,
  ): Promise<void> {
    return this.commands.update(id, body, actor, seen);
  }

  @Post(API_ROUTES.ACCOUNT_LOCK)
  @RequirePermission(Permission.ACCOUNT_LOCK)
  @HttpCode(HttpStatus.NO_CONTENT)
  lock(@Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string, @CurrentActor() actor: Actor): Promise<void> {
    return this.commands.lock(id, actor);
  }

  @Post(API_ROUTES.ACCOUNT_UNLOCK)
  @RequirePermission(Permission.ACCOUNT_LOCK)
  @HttpCode(HttpStatus.NO_CONTENT)
  unlock(@Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string): Promise<void> {
    return this.commands.unlock(id);
  }
}
