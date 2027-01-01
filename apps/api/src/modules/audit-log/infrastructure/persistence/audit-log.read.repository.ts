import { Injectable } from '@nestjs/common';
import {
  AUDIT_ENTITIES,
  AuditAction,
  AuditActorKind,
  type AuditEntity,
  type AuditLogItem,
  type AuditValue,
  type ListAuditLogsQuery,
  SortDirection,
} from '@cafe/shared';
import { businessDayRange } from '../../../../common/dates/business-day.js';
import { Paginated, toSkipTake } from '../../../../common/pagination/paginated.js';
import { escapeLike, matchingIds } from '../../../../core/database/fold-sql.js';
import { PrismaService } from '../../../../core/database/prisma.service.js';
import { Prisma } from '../../../../generated/prisma/client.js';
import type { AuditLogReadPort } from '../../application/ports/audit-log.read.port.js';

const SELECT = {
  id: true,
  createdAt: true,
  action: true,
  entity: true,
  recordId: true,
  label: true,
  requestId: true,
  changes: true,
  actorRole: true,
  actor: { select: { fullName: true, email: true } },
} as const;
type Row = Prisma.AuditLogGetPayload<{ select: typeof SELECT }>;
/** `[]` = đã đổi, không giữ giá trị. */
type Changes = Record<string, [] | [AuditValue, AuditValue]>;

const ACTOR: Record<AuditActorKind, Prisma.AuditLogWhereInput> = {
  [AuditActorKind.PERSON]: { actorRole: { not: null } },
  [AuditActorKind.SYSTEM]: { actorRole: null },
};

@Injectable()
export class AuditLogReadRepository implements AuditLogReadPort {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListAuditLogsQuery): Promise<Paginated<AuditLogItem>> {
    const where = await this.matching(query);
    const [rows, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        ...toSkipTake(query),
        orderBy: [{ createdAt: SortDirection.DESC }, { id: SortDirection.DESC }],
        select: SELECT,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return new Paginated(rows.map(toItem), { page: query.page, pageSize: query.pageSize, total });
  }

  async find(id: string): Promise<AuditLogItem | null> {
    const row = await this.prisma.auditLog.findFirst({
      where: { id, entity: { in: AUDIT_ENTITIES } },
      select: SELECT,
    });
    return row && toItem(row);
  }

  private async matching(query: ListAuditLogsQuery): Promise<Prisma.AuditLogWhereInput> {
    const { search, entity, action, actor, recordId } = query;
    return {
      entity: entity ?? { in: AUDIT_ENTITIES },
      action,
      recordId,
      createdAt: businessDayRange(query),
      AND: [actor ? ACTOR[actor] : {}, search ? await this.about(search) : {}],
    };
  }

  /** Bảng tài khoản ít dòng nên tìm không dấu. Tên lưu trong nhật ký thì phải gõ đúng dấu. */
  private async about(search: string): Promise<Prisma.AuditLogWhereInput> {
    const columns = [Prisma.sql`full_name`, Prisma.sql`email`];
    const people = await matchingIds(this.prisma, Prisma.sql`staff_users`, columns, search);
    return {
      OR: [
        { actorId: { in: people } },
        { recordId: { in: people } },
        { label: { contains: escapeLike(search), mode: 'insensitive' } },
      ],
    };
  }
}

function toItem({ createdAt, actorRole, actor, changes, entity, ...row }: Row): AuditLogItem {
  return {
    ...row,
    entity: entity as AuditEntity,
    at: createdAt.toISOString(),
    actor: actor && actorRole && { ...actor, role: actorRole },
    changes: Object.entries(changes as Changes)
      .map(([field, values]) => ({
        field,
        hidden: values.length === 0,
        from: values[0] ?? null,
        to: values[1] ?? null,
      }))
      // Bản ghi vừa thêm hoặc đã xóa: mục không giữ giá trị thì không có gì để nói.
      .filter(({ hidden }) => !hidden || row.action === AuditAction.UPDATED)
      .sort((a, b) => a.field.localeCompare(b.field)),
  };
}
