import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  API_ROUTES,
  type ListSecurityLogsQuery,
  listSecurityLogsQuerySchema,
  Permission,
  type SecurityLogItem,
} from '@cafe/shared';
import type { Paginated } from '../../../common/pagination/paginated.js';
import { RequirePermission } from '../../../core/auth/decorators.js';
import { SecurityLogQueries } from '../application/security-log.queries.js';

@ApiTags('security-log')
@Controller()
export class SecurityLogController {
  constructor(private readonly logs: SecurityLogQueries) {}

  @Get(API_ROUTES.SECURITY_LOGS)
  @RequirePermission(Permission.LOG_VIEW)
  list(
    @Query({ schema: listSecurityLogsQuerySchema }) query: ListSecurityLogsQuery,
  ): Promise<Paginated<SecurityLogItem>> {
    return this.logs.list(query);
  }
}
