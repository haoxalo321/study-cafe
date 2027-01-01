import { Injectable } from '@nestjs/common';
import { type ListSecurityLogsQuery, type SecurityLogItem, SortDirection } from '@cafe/shared';
import { businessDayRange } from '../../../../common/dates/business-day.js';
import { Paginated, toSkipTake } from '../../../../common/pagination/paginated.js';
import { matchingIds } from '../../../../core/database/fold-sql.js';
import { PrismaService } from '../../../../core/database/prisma.service.js';
import { Prisma } from '../../../../generated/prisma/client.js';
import type { SecurityLogReadPort } from '../../application/ports/security-log.read.port.js';

@Injectable()
export class SecurityLogReadRepository implements SecurityLogReadPort {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListSecurityLogsQuery): Promise<Paginated<SecurityLogItem>> {
    const { page, pageSize, search, type } = query;
    const columns = [Prisma.sql`full_name`, Prisma.sql`email`];
    const where: Prisma.SecurityEventWhereInput = {
      type,
      lastAt: businessDayRange(query),
      userId: search && { in: await matchingIds(this.prisma, Prisma.sql`staff_users`, columns, search) },
    };
    const [rows, total] = await Promise.all([
      this.prisma.securityEvent.findMany({
        where,
        ...toSkipTake(query),
        orderBy: [{ lastAt: SortDirection.DESC }, { id: SortDirection.DESC }],
        select: {
          id: true,
          type: true,
          reason: true,
          count: true,
          lastAt: true,
          user: { select: { fullName: true, email: true } },
        },
      }),
      this.prisma.securityEvent.count({ where }),
    ]);
    return new Paginated(
      rows.map(({ lastAt, user, ...row }) => ({ ...row, account: user, at: lastAt.toISOString() })),
      { page, pageSize, total },
    );
  }
}
