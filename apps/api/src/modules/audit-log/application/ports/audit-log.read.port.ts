import type { AuditLogItem, ListAuditLogsQuery } from '@cafe/shared';
import type { Paginated } from '../../../../common/pagination/paginated.js';

export const AUDIT_LOG_READ = Symbol('AUDIT_LOG_READ');

export interface AuditLogReadPort {
  /** Mới nhất trước. */
  list(query: ListAuditLogsQuery): Promise<Paginated<AuditLogItem>>;
  find(id: string): Promise<AuditLogItem | null>;
}
