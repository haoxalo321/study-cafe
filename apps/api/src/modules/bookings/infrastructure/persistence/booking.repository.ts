import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import type { BookingClosing } from '@cafe/shared';
import type { PrismaTxHost } from '../../../../core/database/prisma-tx.js';
import type {
  BookingData,
  BookingRepositoryPort,
  StoredBooking,
} from '../../application/ports/booking.repository.port.js';
import type { OverlappingBooking, Period } from '../../domain/booking-rules.js';

const MILESTONES = { startsAt: true, endsAt: true, deposit: true, arrivedAt: true, closing: true } as const;
/** Chưa đóng: còn giữ chỗ. */
const OPEN = { closedAt: null, closing: null, cancelReason: null, holding: true } as const;

@Injectable()
export class BookingRepository implements BookingRepositoryPort {
  constructor(private readonly txHost: TransactionHost) {}

  private get db() {
    return (this.txHost as PrismaTxHost).tx;
  }

  async lock(): Promise<void> {
    await this.db.$executeRaw`LOCK TABLE booking_seats IN SHARE ROW EXCLUSIVE MODE`;
  }

  async find(id: string): Promise<StoredBooking | null> {
    const row = await this.db.booking.findUnique({
      where: { id },
      select: {
        ...MILESTONES,
        guestCount: true,
        ticketTypeId: true,
        ticketName: true,
        seats: { select: { seatId: true } },
      },
    });
    if (!row) return null;
    const { seats, ...booking } = row;
    return { ...booking, seatIds: seats.map(({ seatId }) => seatId) };
  }

  async overlapping(
    seatIds: string[],
    { startsAt, endsAt }: Period,
    exceptId: string | null,
  ): Promise<OverlappingBooking[]> {
    const shared = { seatId: { in: seatIds } };
    const rows = await this.db.booking.findMany({
      where: {
        ...(exceptId && { id: { not: exceptId } }),
        seats: { some: { ...shared, holding: true, startsAt: { lt: endsAt }, endsAt: { gt: startsAt } } },
      },
      orderBy: { startsAt: 'asc' },
      select: {
        id: true,
        ...MILESTONES,
        seats: { where: shared, select: { seat: { select: { number: true } } } },
      },
    });
    return rows.map(({ seats, ...row }) => ({ ...row, seatNumbers: seats.map(({ seat }) => seat.number) }));
  }

  async create({ seatIds, ...data }: BookingData): Promise<string> {
    const { id } = await this.db.booking.create({ data, select: { id: true } });
    await this.addSeats(id, seatIds, data);
    return id;
  }

  async update(id: string, { seatIds, ...data }: BookingData): Promise<void> {
    // Bỏ chỗ cũ trước khi đổi giờ: giờ mới có thể vướng ở chỗ mà lượt này không còn dùng.
    await this.db.bookingSeat.deleteMany({ where: { bookingId: id } });
    await this.db.booking.update({ where: { id }, data: { ...data, ...OPEN } });
    await this.addSeats(id, seatIds, data);
  }

  async arrive(id: string, arrivedAt: Date): Promise<void> {
    await this.db.booking.update({ where: { id }, data: { arrivedAt, ...OPEN } });
  }

  async close(
    ids: string[],
    closing: BookingClosing,
    closedAt: Date,
    cancelReason: string | null = null,
  ): Promise<void> {
    if (ids.length === 0) return;
    await this.db.booking.updateMany({
      where: { id: { in: ids } },
      data: { closing, closedAt, cancelReason, holding: false },
    });
  }

  async reopen(id: string): Promise<void> {
    await this.db.booking.update({ where: { id }, data: { arrivedAt: null, ...OPEN } });
  }

  private async addSeats(bookingId: string, seatIds: string[], { startsAt, endsAt }: Period): Promise<void> {
    await this.db.bookingSeat.createMany({
      data: seatIds.map((seatId) => ({ bookingId, seatId, startsAt, endsAt })),
    });
  }
}
