import { Inject, Injectable } from '@nestjs/common';
import { type AuditLogItem, ErrorCode, type ListAuditLogsQuery } from '@cafe/shared';
import { NotFoundError } from '../../../common/errors/domain-error.js';
import { msg } from '../../../common/i18n/msg.js';
import type { Paginated } from '../../../common/pagination/paginated.js';
import { AUDIT_LOG_READ, type AuditLogReadPort } from './ports/audit-log.read.port.js';

@Injectable()
export class AuditLogQueries {
  constructor(@Inject(AUDIT_LOG_READ) private readonly logs: AuditLogReadPort) {}

  list(query: ListAuditLogsQuery): Promise<Paginated<AuditLogItem>> {
    return this.logs.list(query);
  }

  async get(id: string): Promise<AuditLogItem> {
    const item = await this.logs.find(id);
    if (!item) throw new NotFoundError(ErrorCode.NOT_FOUND, msg('common.http.notFound'));
    return item;
  }
}
