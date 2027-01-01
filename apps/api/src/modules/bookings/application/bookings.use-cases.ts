import { Inject, Injectable } from '@nestjs/common';
import {
  BookingAction,
  BookingClosing,
  bookingStatus,
  BookingStatus,
  canDo,
  type CancelBookingInput,
  type SaveBookingInput,
} from '@cafe/shared';
import { CLOCK, type ClockPort } from '../../../common/ports/clock.port.js';
import {
  RECORD_VERSION,
  type RecordVersionPort,
  type SeenVersion,
  VersionedRecord,
} from '../../../common/ports/record-version.port.js';
import { TRANSACTION, type TransactionPort } from '../../../common/ports/transaction.port.js';
import { SeatsFacade } from '../../floor-plan/index.js';
import { PriceListFacade } from '../../price-list/index.js';
import { BookingNotFoundError, BookingStatusError, TicketNotOnSaleError } from '../domain/booking.errors.js';
import {
  checkPeriod,
  checkRoom,
  checkUsable,
  type ChosenSeat,
  expiredAmong,
  type Period,
} from '../domain/booking-rules.js';
import {
  BOOKING_REPOSITORY,
  type BookingData,
  type BookingRepositoryPort,
  type StoredBooking,
} from './ports/booking.repository.port.js';

@Injectable()
export class BookingCommands {
  constructor(
    @Inject(BOOKING_REPOSITORY) private readonly bookings: BookingRepositoryPort,
    private readonly seats: SeatsFacade,
    private readonly prices: PriceListFacade,
    @Inject(RECORD_VERSION) private readonly versions: RecordVersionPort,
    @Inject(TRANSACTION) private readonly tx: TransactionPort,
    @Inject(CLOCK) private readonly clock: ClockPort,
  ) {}

  create(input: SaveBookingInput): Promise<{ id: string }> {
    return this.tx.run(async () => {
      await this.bookings.lock();
      const data = await this.prepare(input, null);
      return { id: await this.bookings.create(data) };
    });
  }

  update(id: string, input: SaveBookingInput, seen: SeenVersion): Promise<void> {
    return this.change(id, BookingAction.EDIT, seen, async (booking) => {
      await this.bookings.update(id, await this.prepare(input, { id, ...booking }));
    });
  }

  arrive(id: string, seen: SeenVersion): Promise<void> {
    return this.change(id, BookingAction.ARRIVE, seen, async (booking, now) => {
      // Hết hạn chờ thì chỗ có thể đã giữ cho khách khác.
      if (bookingStatus(booking, now.getTime()) === BookingStatus.NO_SHOW) await this.claim(id, booking, now);
      await this.bookings.arrive(id, now);
    });
  }

  markNoShow(id: string, seen: SeenVersion): Promise<void> {
    return this.change(id, BookingAction.NO_SHOW, seen, (_, now) =>
      this.bookings.close([id], BookingClosing.NO_SHOW, now),
    );
  }

  cancel(id: string, { reason }: CancelBookingInput, seen: SeenVersion): Promise<void> {
    return this.change(id, BookingAction.CANCEL, seen, (_, now) =>
      this.bookings.close([id], BookingClosing.CANCELLED, now, reason),
    );
  }

  /** Hoàn tác đã đến, vắng mặt, hủy (BR-13). */
  reopen(id: string, seen: SeenVersion): Promise<void> {
    return this.change(id, BookingAction.REOPEN, seen, async (booking, now) => {
      if (booking.closing) await this.claim(id, booking, now);
      await this.bookings.reopen(id);
    });
  }

  private change(
    id: string,
    action: BookingAction,
    seen: SeenVersion,
    run: (booking: StoredBooking, now: Date) => Promise<void>,
  ): Promise<void> {
    return this.tx.run(async () => {
      await this.bookings.lock();
      const booking = await this.versions.open(VersionedRecord.BOOKING, id, seen, async () => {
        const found = await this.bookings.find(id);
        if (!found) throw new BookingNotFoundError();
        return found;
      });
      const now = this.clock.now();
      if (!canDo(action, booking, now.getTime())) throw new BookingStatusError();
      await run(booking, now);
    });
  }

  private async prepare(
    input: SaveBookingInput,
    current: (StoredBooking & { id: string }) | null,
  ): Promise<BookingData> {
    const now = this.clock.now();
    const period = { startsAt: new Date(input.startsAt), endsAt: new Date(input.endsAt) };
    const arrivedAt = current?.arrivedAt ?? null;
    checkPeriod({ ...period, deposit: input.deposit, arrivedAt, closing: null }, now);
    const seats = await this.claim(current?.id ?? null, { ...period, seatIds: input.seatIds }, now);
    checkRoom(seats, input.guestCount);
    return { ...input, ...period, ticketName: await this.ticketName(input.ticketTypeId, current) };
  }

  /** Các chỗ dùng được trong khung giờ này. Lượt đã hết hạn chờ thì trả chỗ ngay tại đây (BR-3). */
  private async claim(
    id: string | null,
    { seatIds, startsAt, endsAt }: Period & { seatIds: string[] },
    now: Date,
  ): Promise<ChosenSeat[]> {
    const chosen = await this.seats.lockForBooking(seatIds);
    checkUsable(chosen, seatIds);
    const expired = expiredAmong(await this.bookings.overlapping(seatIds, { startsAt, endsAt }, id), now);
    await this.bookings.close(expired, BookingClosing.NO_SHOW, now);
    return chosen;
  }

  /** Giữ nguyên combo thì giữ nguyên tên đã chép, kể cả khi combo đã đổi tên hoặc ngừng bán (BR-11). */
  private async ticketName(id: string | null, current: StoredBooking | null): Promise<string | null> {
    if (id === null) return null;
    if (id === current?.ticketTypeId) return current.ticketName;
    const name = await this.prices.ticketNameOnSale(id);
    if (name === null) throw new TicketNotOnSaleError();
    return name;
  }
}
