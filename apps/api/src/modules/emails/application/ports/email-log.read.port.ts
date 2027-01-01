import type { EmailLogItem, ListEmailLogsQuery } from '@cafe/shared';
import type { Paginated } from '../../../../common/pagination/paginated.js';

export const EMAIL_LOG_READ = Symbol('EMAIL_LOG_READ');

export interface EmailLogReadPort {
  /** Mới nhất trước. */
  list(query: ListEmailLogsQuery): Promise<Paginated<EmailLogItem>>;
}
