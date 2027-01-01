import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  API_ROUTES,
  type BookingDay,
  type BookingDayQuery,
  bookingDayQuerySchema,
  type BookingDayTotals,
  type BookingTotalsQuery,
  bookingTotalsQuerySchema,
  type CancelBookingInput,
  cancelBookingSchema,
  Permission,
  ROUTE_PARAM,
  type SaveBookingInput,
  saveBookingSchema,
} from '@cafe/shared';
import type { SeenVersion } from '../../../common/ports/record-version.port.js';
import { RequirePermission } from '../../../core/auth/decorators.js';
import { Idempotent } from '../../../core/http/idempotency.interceptor.js';
import { RecordVersion } from '../../../core/http/record-version.decorator.js';
import { BookingQueries } from '../application/bookings.queries.js';
import { BookingCommands } from '../application/bookings.use-cases.js';

@ApiTags('bookings')
@Controller()
export class BookingsController {
  constructor(
    private readonly queries: BookingQueries,
    private readonly commands: BookingCommands,
  ) {}

  @Get(API_ROUTES.BOOKINGS)
  @RequirePermission(Permission.BOOKING_VIEW)
  day(@Query({ schema: bookingDayQuerySchema }) query: BookingDayQuery): Promise<BookingDay> {
    return this.queries.day(query);
  }

  @Get(API_ROUTES.BOOKING_DAILY_TOTALS)
  @RequirePermission(Permission.BOOKING_VIEW)
  dailyTotals(
    @Query({ schema: bookingTotalsQuerySchema }) query: BookingTotalsQuery,
  ): Promise<BookingDayTotals[]> {
    return this.queries.dailyTotals(query);
  }

  @Post(API_ROUTES.BOOKINGS)
  @RequirePermission(Permission.BOOKING_UPDATE)
  @Idempotent()
  create(@Body({ schema: saveBookingSchema }) body: SaveBookingInput): Promise<{ id: string }> {
    return this.commands.create(body);
  }

  @Patch(API_ROUTES.BOOKING)
  @RequirePermission(Permission.BOOKING_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  update(
    @Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string,
    @Body({ schema: saveBookingSchema }) body: SaveBookingInput,
    @RecordVersion() seen: SeenVersion,
  ): Promise<void> {
    return this.commands.update(id, body, seen);
  }

  @Post(API_ROUTES.BOOKING_ARRIVE)
  @RequirePermission(Permission.BOOKING_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  arrive(
    @Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string,
    @RecordVersion() seen: SeenVersion,
  ): Promise<void> {
    return this.commands.arrive(id, seen);
  }

  @Post(API_ROUTES.BOOKING_NO_SHOW)
  @RequirePermission(Permission.BOOKING_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  markNoShow(
    @Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string,
    @RecordVersion() seen: SeenVersion,
  ): Promise<void> {
    return this.commands.markNoShow(id, seen);
  }

  @Post(API_ROUTES.BOOKING_CANCEL)
  @RequirePermission(Permission.BOOKING_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  cancel(
    @Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string,
    @Body({ schema: cancelBookingSchema }) body: CancelBookingInput,
    @RecordVersion() seen: SeenVersion,
  ): Promise<void> {
    return this.commands.cancel(id, body, seen);
  }

  @Post(API_ROUTES.BOOKING_REOPEN)
  @RequirePermission(Permission.BOOKING_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  reopen(
    @Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string,
    @RecordVersion() seen: SeenVersion,
  ): Promise<void> {
    return this.commands.reopen(id, seen);
  }
}
