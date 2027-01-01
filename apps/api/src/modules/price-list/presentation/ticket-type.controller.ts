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
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  API_ROUTES,
  type CreateTicketTypeInput,
  createTicketTypeSchema,
  type TicketTypeItem,
  Permission,
  ROUTE_PARAM,
  type UpdateTicketTypeInput,
  updateTicketTypeSchema,
} from '@cafe/shared';
import type { Actor } from '../../../common/access/actor.js';
import type { SeenVersion } from '../../../common/ports/record-version.port.js';
import { CurrentActor, RequirePermission } from '../../../core/auth/decorators.js';
import { RecordVersion } from '../../../core/http/record-version.decorator.js';
import { PriceListQueries } from '../application/price-list.queries.js';
import { TicketTypeCommands } from '../application/price-list.use-cases.js';

@ApiTags('price-list')
@Controller()
export class TicketTypeController {
  constructor(
    private readonly queries: PriceListQueries,
    private readonly commands: TicketTypeCommands,
  ) {}

  @Get(API_ROUTES.TICKET_TYPES)
  @RequirePermission(Permission.PRICE_VIEW)
  list(@CurrentActor() actor: Actor): Promise<TicketTypeItem[]> {
    return this.queries.ticketTypes(actor);
  }

  @Post(API_ROUTES.TICKET_TYPES)
  @RequirePermission(Permission.PRICE_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  create(@Body({ schema: createTicketTypeSchema }) body: CreateTicketTypeInput): Promise<void> {
    return this.commands.create(body);
  }

  @Patch(API_ROUTES.TICKET_TYPE)
  @RequirePermission(Permission.PRICE_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  update(
    @Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string,
    @Body({ schema: updateTicketTypeSchema }) body: UpdateTicketTypeInput,
    @RecordVersion() seen: SeenVersion,
  ): Promise<void> {
    return this.commands.update(id, body, seen);
  }

  @Post(API_ROUTES.TICKET_TYPE_STOP)
  @RequirePermission(Permission.PRICE_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  stopSelling(@Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string): Promise<void> {
    return this.commands.stopSelling(id);
  }

  @Post(API_ROUTES.TICKET_TYPE_RESUME)
  @RequirePermission(Permission.PRICE_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  resumeSelling(@Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string): Promise<void> {
    return this.commands.resumeSelling(id);
  }
}
