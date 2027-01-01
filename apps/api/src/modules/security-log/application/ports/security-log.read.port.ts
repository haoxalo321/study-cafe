import type { ListSecurityLogsQuery, SecurityLogItem } from '@cafe/shared';
import type { Paginated } from '../../../../common/pagination/paginated.js';

export const SECURITY_LOG_READ = Symbol('SECURITY_LOG_READ');

export interface SecurityLogReadPort {
  /** Mới nhất trước. */
  list(query: ListSecurityLogsQuery): Promise<Paginated<SecurityLogItem>>;
}
