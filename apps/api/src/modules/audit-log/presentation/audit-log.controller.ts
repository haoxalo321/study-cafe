import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  API_ROUTES,
  type AuditLogItem,
  type ListAuditLogsQuery,
  listAuditLogsQuerySchema,
  Permission,
  ROUTE_PARAM,
} from '@cafe/shared';
import type { Paginated } from '../../../common/pagination/paginated.js';
import { RequirePermission } from '../../../core/auth/decorators.js';
import { AuditLogQueries } from '../application/audit-log.queries.js';

@ApiTags('audit-log')
@Controller()
export class AuditLogController {
  constructor(private readonly logs: AuditLogQueries) {}

  @Get(API_ROUTES.AUDIT_LOGS)
  @RequirePermission(Permission.LOG_VIEW)
  list(
    @Query({ schema: listAuditLogsQuerySchema }) query: ListAuditLogsQuery,
  ): Promise<Paginated<AuditLogItem>> {
    return this.logs.list(query);
  }

  @Get(API_ROUTES.AUDIT_LOG)
  @RequirePermission(Permission.LOG_VIEW)
  get(@Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string): Promise<AuditLogItem> {
    return this.logs.get(id);
  }
}
