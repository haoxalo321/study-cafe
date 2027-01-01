import { Inject, Injectable, Logger } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { ClsService } from 'nestjs-cls';
import { CLOCK, type ClockPort } from '../../common/ports/clock.port.js';
import type { SecurityEventEntry, SecurityLogPort } from '../../common/ports/security-log.port.js';
import type { PrismaTxHost } from '../database/prisma-tx.js';
import { PrismaService } from '../database/prisma.service.js';

/** Người dò mật khẩu không làm đầy database: các lần giống nhau trong một khung 10 phút chung một dòng. */
const GROUP_WINDOW_MS = 600_000;

/** Khung cố định theo đồng hồ (10:00, 10:10…) → một câu ghi có điều kiện là đủ, hai bản API không đếm lệch. */
export const securityEventGroup = ({ type, userId, reason }: SecurityEventEntry, now: Date): string =>
  [type, userId ?? '', reason ?? '', Math.floor(now.getTime() / GROUP_WINDOW_MS)].join('|');

@Injectable()
export class PrismaSecurityLog implements SecurityLogPort {
  private readonly logger = new Logger(PrismaSecurityLog.name);
  private readonly txHost: PrismaTxHost;

  constructor(
    txHost: TransactionHost,
    private readonly prisma: PrismaService,
    private readonly cls: ClsService,
    @Inject(CLOCK) private readonly clock: ClockPort,
  ) {
    this.txHost = txHost as PrismaTxHost;
  }

  async record(entry: SecurityEventEntry): Promise<void> {
    await this.txHost.tx.securityEvent.create({ data: this.toRow(entry) });
  }

  async recordRejected(entry: SecurityEventEntry): Promise<void> {
    try {
      const row = this.toRow(entry);
      const groupKey = securityEventGroup(entry, row.lastAt);
      // Client gốc: dòng này phải còn kể cả khi thao tác bị hủy.
      await this.prisma.securityEvent.upsert({
        where: { groupKey },
        create: { ...row, groupKey },
        update: { count: { increment: 1 }, lastAt: row.lastAt, requestId: row.requestId },
      });
    } catch (error) {
      this.logger.error(
        `Không ghi được nhật ký bảo mật ${entry.type}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  private toRow(entry: SecurityEventEntry) {
    const now = this.clock.now();
    return {
      ...entry,
      requestId: this.cls.isActive() ? this.cls.getId() : null,
      createdAt: now,
      lastAt: now,
    };
  }
}
