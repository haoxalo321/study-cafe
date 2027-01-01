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
  type CreateExtraItemInput,
  createExtraItemSchema,
  type ExtraItemRow,
  Permission,
  ROUTE_PARAM,
  type UpdateExtraItemInput,
  updateExtraItemSchema,
} from '@cafe/shared';
import type { Actor } from '../../../common/access/actor.js';
import type { SeenVersion } from '../../../common/ports/record-version.port.js';
import { CurrentActor, RequirePermission } from '../../../core/auth/decorators.js';
import { RecordVersion } from '../../../core/http/record-version.decorator.js';
import { PriceListQueries } from '../application/price-list.queries.js';
import { ExtraItemCommands } from '../application/price-list.use-cases.js';

@ApiTags('price-list')
@Controller()
export class ExtraItemController {
  constructor(
    private readonly queries: PriceListQueries,
    private readonly commands: ExtraItemCommands,
  ) {}

  @Get(API_ROUTES.EXTRA_ITEMS)
  @RequirePermission(Permission.PRICE_VIEW)
  list(@CurrentActor() actor: Actor): Promise<ExtraItemRow[]> {
    return this.queries.extraItems(actor);
  }

  @Post(API_ROUTES.EXTRA_ITEMS)
  @RequirePermission(Permission.PRICE_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  create(@Body({ schema: createExtraItemSchema }) body: CreateExtraItemInput): Promise<void> {
    return this.commands.create(body);
  }

  @Patch(API_ROUTES.EXTRA_ITEM)
  @RequirePermission(Permission.PRICE_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  update(
    @Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string,
    @Body({ schema: updateExtraItemSchema }) body: UpdateExtraItemInput,
    @RecordVersion() seen: SeenVersion,
  ): Promise<void> {
    return this.commands.update(id, body, seen);
  }

  @Post(API_ROUTES.EXTRA_ITEM_STOP)
  @RequirePermission(Permission.PRICE_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  stopSelling(@Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string): Promise<void> {
    return this.commands.stopSelling(id);
  }

  @Post(API_ROUTES.EXTRA_ITEM_RESUME)
  @RequirePermission(Permission.PRICE_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  resumeSelling(@Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string): Promise<void> {
    return this.commands.resumeSelling(id);
  }
}
