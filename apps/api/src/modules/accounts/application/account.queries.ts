import { Inject, Injectable } from '@nestjs/common';
import {
  type AccountCounts,
  type AccountListItem,
  AccountStatus,
  type CountAccountsQuery,
  type ListAccountsQuery,
} from '@cafe/shared';
import { Paginated } from '../../../common/pagination/paginated.js';
import { EmailsFacade } from '../../emails/index.js';
import { ACCOUNT_READ, type AccountReadPort } from './ports/account.read.port.js';

@Injectable()
export class AccountQueries {
  constructor(
    @Inject(ACCOUNT_READ) private readonly read: AccountReadPort,
    private readonly emails: EmailsFacade,
  ) {}

  async list(query: ListAccountsQuery): Promise<Paginated<AccountListItem>> {
    const { items, meta } = await this.read.list(query);
    const invited = items.filter((item) => item.status === AccountStatus.INVITED).map((item) => item.id);
    const sent = await this.emails.invitationsSent(invited);
    return new Paginated(
      items.map((item) => ({
        ...item,
        invitationSent: item.status === AccountStatus.INVITED ? sent.has(item.id) : null,
      })),
      meta,
    );
  }

  counts(query: CountAccountsQuery): Promise<AccountCounts> {
    return this.read.counts(query);
  }
}
