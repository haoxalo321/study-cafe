import { Injectable } from '@nestjs/common';
import {
  type EmailLogItem,
  EmailStatus,
  EmailStatusFilter,
  type ListEmailLogsQuery,
  SortDirection,
} from '@cafe/shared';
import { businessDayRange } from '../../../../common/dates/business-day.js';
import { Paginated, toSkipTake } from '../../../../common/pagination/paginated.js';
import { matchingIds } from '../../../../core/database/fold-sql.js';
import { PrismaService } from '../../../../core/database/prisma.service.js';
import { Prisma } from '../../../../generated/prisma/client.js';
import type { EmailLogReadPort } from '../../application/ports/email-log.read.port.js';
import { canResend } from '../../domain/email-log.js';

@Injectable()
export class EmailLogReadRepository implements EmailLogReadPort {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListEmailLogsQuery): Promise<Paginated<EmailLogItem>> {
    const { page, pageSize, search, kind, status } = query;
    const columns = [Prisma.sql`full_name`, Prisma.sql`email`];
    const where: Prisma.EmailLogWhereInput = {
      kind,
      ...(status === EmailStatusFilter.NEEDS_RESEND ? { id: { in: await this.idsToResend() } } : { status }),
      createdAt: businessDayRange(query),
      userId: search && { in: await matchingIds(this.prisma, Prisma.sql`staff_users`, columns, search) },
    };
    const [rows, total] = await Promise.all([
      this.prisma.emailLog.findMany({
        where,
        ...toSkipTake(query),
        orderBy: [{ createdAt: SortDirection.DESC }, { id: SortDirection.DESC }],
        select: {
          id: true,
          kind: true,
          status: true,
          error: true,
          createdAt: true,
          userId: true,
          user: { select: { fullName: true, email: true, status: true } },
        },
      }),
      this.prisma.emailLog.count({ where }),
    ]);
    const latest = await this.latestIds([...new Set(rows.map((row) => row.userId))]);
    return new Paginated(
      rows.map(({ id, kind: rowKind, status: rowStatus, error, createdAt, user }) => ({
        id,
        kind: rowKind,
        status: rowStatus,
        error,
        recipient: { fullName: user.fullName, email: user.email },
        at: createdAt.toISOString(),
        canResend: latest.has(id) && canResend(rowKind, user.status),
      })),
      { page, pageSize, total },
    );
  }

  /** Email lỗi chưa có email nào cùng loại gửi sau nó, và tài khoản còn nhận được loại đó (spec 10 BR-9). */
  private async idsToResend(): Promise<string[]> {
    const failed = await this.prisma.emailLog.findMany({
      where: { status: EmailStatus.FAILED },
      select: { id: true, kind: true, userId: true, user: { select: { status: true } } },
    });
    const latest = await this.latestIds([...new Set(failed.map(({ userId }) => userId))]);
    return failed
      .filter(({ id, kind, user }) => latest.has(id) && canResend(kind, user.status))
      .map(({ id }) => id);
  }

  /** Email mới nhất của từng loại, tính trên toàn bộ nhật ký chứ không chỉ trang đang xem. */
  private async latestIds(userIds: string[]): Promise<Set<string>> {
    const rows = await this.prisma.emailLog.findMany({
      where: { userId: { in: userIds } },
      orderBy: [
        { userId: SortDirection.ASC },
        { kind: SortDirection.ASC },
        { createdAt: SortDirection.DESC },
        { id: SortDirection.DESC },
      ],
      distinct: ['userId', 'kind'],
      select: { id: true },
    });
    return new Set(rows.map((row) => row.id));
  }
}
