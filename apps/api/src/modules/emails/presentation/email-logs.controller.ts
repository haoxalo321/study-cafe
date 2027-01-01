import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  API_ROUTES,
  type EmailLogItem,
  type ListEmailLogsQuery,
  listEmailLogsQuerySchema,
  Permission,
} from '@cafe/shared';
import type { Paginated } from '../../../common/pagination/paginated.js';
import { RequirePermission } from '../../../core/auth/decorators.js';
import { EmailLogQueries } from '../application/email-log.queries.js';

/** Gửi lại nằm ở module `accounts`, nơi tạo liên kết đặt mật khẩu. */
@ApiTags('email-logs')
@Controller()
export class EmailLogsController {
  constructor(private readonly logs: EmailLogQueries) {}

  @Get(API_ROUTES.EMAIL_LOGS)
  @RequirePermission(Permission.LOG_VIEW)
  list(
    @Query({ schema: listEmailLogsQuerySchema }) query: ListEmailLogsQuery,
  ): Promise<Paginated<EmailLogItem>> {
    return this.logs.list(query);
  }
}
