import { Inject, Injectable } from '@nestjs/common';
import type { ListSecurityLogsQuery, SecurityLogItem } from '@cafe/shared';
import type { Paginated } from '../../../common/pagination/paginated.js';
import { SECURITY_LOG_READ, type SecurityLogReadPort } from './ports/security-log.read.port.js';

@Injectable()
export class SecurityLogQueries {
  constructor(@Inject(SECURITY_LOG_READ) private readonly logs: SecurityLogReadPort) {}

  list(query: ListSecurityLogsQuery): Promise<Paginated<SecurityLogItem>> {
    return this.logs.list(query);
  }
}
