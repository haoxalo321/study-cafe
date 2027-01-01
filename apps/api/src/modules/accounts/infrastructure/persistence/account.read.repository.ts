import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import {
  ACCOUNT_STATUSES,
  type AccountCounts,
  AccountSortField,
  type CountAccountsQuery,
  type ListAccountsQuery,
  SortDirection,
} from '@cafe/shared';
import { toListCounts } from '../../../../common/pagination/list-counts.js';
import { Paginated, toSkipTake } from '../../../../common/pagination/paginated.js';
import { listOrderBy, type OrderByMap } from '../../../../common/pagination/sort.js';
import { matchingIds } from '../../../../core/database/fold-sql.js';
import type { PrismaTxHost } from '../../../../core/database/prisma-tx.js';
import { Prisma } from '../../../../generated/prisma/client.js';
import type { AccountReadPort, AccountRow } from '../../application/ports/account.read.port.js';

const ORDER: OrderByMap<AccountSortField, Prisma.StaffUserOrderByWithRelationInput> = {
  [AccountSortField.FULL_NAME]: (d) => ({ fullName: d }),
  [AccountSortField.CREATED_AT]: (d) => ({ createdAt: d }),
};

@Injectable()
export class AccountReadRepository implements AccountReadPort {
  private readonly txHost: PrismaTxHost;

  constructor(txHost: TransactionHost) {
    this.txHost = txHost as PrismaTxHost;
  }

  private get db() {
    return this.txHost.tx;
  }

  async list(query: ListAccountsQuery): Promise<Paginated<AccountRow>> {
    const where = { ...(await this.matching(query)), status: query.status };
    const [rows, total] = await Promise.all([
      this.db.staffUser.findMany({
        where,
        ...toSkipTake(query),
        orderBy: listOrderBy(query.sort, ORDER, [{ createdAt: SortDirection.DESC }]),
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.db.staffUser.count({ where }),
    ]);
    return new Paginated(
      rows.map(({ createdAt, updatedAt, ...row }) => ({
        ...row,
        createdAt: createdAt.toISOString(),
        version: updatedAt.toISOString(),
      })),
      { page: query.page, pageSize: query.pageSize, total },
    );
  }

  async counts(query: CountAccountsQuery): Promise<AccountCounts> {
    const groups = await this.db.staffUser.groupBy({
      by: ['status'],
      where: await this.matching(query),
      _count: true,
    });
    return toListCounts(
      ACCOUNT_STATUSES,
      groups.map((group) => [group.status, group._count] as const),
    );
  }

  /** Ô tìm không phân biệt dấu và chữ hoa: "nguyen" ra "Nguyễn". */
  private async matching({ search, role }: CountAccountsQuery): Promise<Prisma.StaffUserWhereInput> {
    if (!search) return { role };
    const ids = await matchingIds(
      this.db,
      Prisma.sql`staff_users`,
      [Prisma.sql`full_name`, Prisma.sql`email`],
      search,
    );
    return { role, id: { in: ids } };
  }
}
