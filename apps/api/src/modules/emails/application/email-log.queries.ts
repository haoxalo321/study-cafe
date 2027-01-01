import { Inject, Injectable } from '@nestjs/common';
import type { EmailLogItem, ListEmailLogsQuery } from '@cafe/shared';
import type { Paginated } from '../../../common/pagination/paginated.js';
import { EMAIL_LOG_READ, type EmailLogReadPort } from './ports/email-log.read.port.js';

@Injectable()
export class EmailLogQueries {
  constructor(@Inject(EMAIL_LOG_READ) private readonly logs: EmailLogReadPort) {}

  list(query: ListEmailLogsQuery): Promise<Paginated<EmailLogItem>> {
    return this.logs.list(query);
  }
}
