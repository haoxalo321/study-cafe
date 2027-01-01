import { Injectable } from '@nestjs/common';
import type { BookingItem } from '@cafe/shared';
import { businessDayRange } from '../../../../common/dates/business-day.js';
import { PrismaService } from '../../../../core/database/prisma.service.js';
import type { BookingReadPort } from '../../application/ports/booking.read.port.js';

@Injectable()
export class BookingReadRepository implements BookingReadPort {
  constructor(private readonly prisma: PrismaService) {}

  async onDate(date: string): Promise<BookingItem[]> {
    const rows = await this.prisma.booking.findMany({
      where: { startsAt: businessDayRange({ from: date, to: date }) },
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        guestName: true,
        guestCount: true,
        seatRequest: true,
        note: true,
        startsAt: true,
        endsAt: true,
        ticketTypeId: true,
        ticketName: true,
        total: true,
        deposit: true,
        arrivedAt: true,
        closing: true,
        cancelReason: true,
        closedAt: true,
        createdAt: true,
        updatedAt: true,
        seats: {
          select: { seat: { select: { id: true, number: true } } },
          orderBy: { seat: { number: 'asc' } },
        },
      },
    });
    return rows.map(({ startsAt, endsAt, arrivedAt, closedAt, createdAt, updatedAt, seats, ...row }) => ({
      ...row,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      arrivedAt: arrivedAt?.toISOString() ?? null,
      closedAt: closedAt?.toISOString() ?? null,
      createdAt: createdAt.toISOString(),
      version: updatedAt.toISOString(),
      seats: seats.map(({ seat }) => seat),
    }));
  }
}
