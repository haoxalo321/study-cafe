import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { keepsSeats } from '@cafe/shared';
import type { PrismaTxHost } from '../../../../core/database/prisma-tx.js';
import type { SeatUsagePort } from '../../application/ports/seat-usage.port.js';

/** Đọc thẳng bảng của module bookings: module đó đã gọi module này, gọi ngược lại thành vòng phụ thuộc. */
@Injectable()
export class SeatUsageRepository implements SeatUsagePort {
  constructor(private readonly txHost: TransactionHost) {}

  async firstInUse(seatIds: string[], now: Date): Promise<{ number: number; count: number } | null> {
    const rows = await (this.txHost as PrismaTxHost).tx.bookingSeat.findMany({
      where: { seatId: { in: seatIds }, holding: true, endsAt: { gt: now } },
      orderBy: { seat: { number: 'asc' } },
      select: {
        seat: { select: { number: true } },
        booking: {
          select: { startsAt: true, endsAt: true, deposit: true, arrivedAt: true, closing: true },
        },
      },
    });
    const inUse = rows.filter(({ booking }) => keepsSeats(booking, now.getTime()));
    const number = inUse[0]?.seat.number;
    if (number === undefined) return null;
    return { number, count: inUse.filter(({ seat }) => seat.number === number).length };
  }
}
