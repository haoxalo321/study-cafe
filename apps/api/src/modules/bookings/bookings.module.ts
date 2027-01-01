import { Module } from '@nestjs/common';
import { FloorPlanModule } from '../floor-plan/index.js';
import { PriceListModule } from '../price-list/index.js';
import { BookingQueries } from './application/bookings.queries.js';
import { BookingCommands } from './application/bookings.use-cases.js';
import { BOOKING_READ } from './application/ports/booking.read.port.js';
import { BOOKING_REPOSITORY } from './application/ports/booking.repository.port.js';
import { BookingReadRepository } from './infrastructure/persistence/booking.read.repository.js';
import { BookingRepository } from './infrastructure/persistence/booking.repository.js';
import { BookingsController } from './presentation/bookings.controller.js';

@Module({
  imports: [FloorPlanModule, PriceListModule],
  controllers: [BookingsController],
  providers: [
    BookingQueries,
    BookingCommands,
    { provide: BOOKING_READ, useClass: BookingReadRepository },
    { provide: BOOKING_REPOSITORY, useClass: BookingRepository },
  ],
})
export class BookingsModule {}
