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
  Put,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  API_ROUTES,
  type FloorPlanData,
  type PauseSeatInput,
  pauseSeatSchema,
  Permission,
  ROUTE_PARAM,
  type SaveFloorPlanInput,
  saveFloorPlanSchema,
  type SeatTypeInput,
  seatTypeSchema,
  type ZoneInput,
  zoneSchema,
} from '@cafe/shared';
import type { Actor } from '../../../common/access/actor.js';
import type { SeenVersion } from '../../../common/ports/record-version.port.js';
import { CurrentActor, RequirePermission } from '../../../core/auth/decorators.js';
import { RecordVersion } from '../../../core/http/record-version.decorator.js';
import { FloorPlanQueries } from '../application/floor-plan.queries.js';
import { FloorPlanCommands } from '../application/floor-plan.use-cases.js';

@ApiTags('floor-plan')
@Controller()
export class FloorPlanController {
  constructor(
    private readonly queries: FloorPlanQueries,
    private readonly commands: FloorPlanCommands,
  ) {}

  @Get(API_ROUTES.FLOOR_PLAN)
  @RequirePermission(Permission.SEAT_VIEW)
  load(@CurrentActor() actor: Actor): Promise<FloorPlanData> {
    return this.queries.load(actor);
  }

  @Post(API_ROUTES.FLOOR_PLAN_SAMPLE)
  @RequirePermission(Permission.SEAT_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  createSample(): Promise<void> {
    return this.commands.createSample();
  }

  @Put(API_ROUTES.FLOOR_PLAN_SEATS)
  @RequirePermission(Permission.SEAT_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  save(@Body({ schema: saveFloorPlanSchema }) body: SaveFloorPlanInput): Promise<void> {
    return this.commands.save(body);
  }

  @Post(API_ROUTES.SEAT_PAUSE)
  @RequirePermission(Permission.SEAT_PAUSE)
  @HttpCode(HttpStatus.NO_CONTENT)
  pause(
    @Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string,
    @Body({ schema: pauseSeatSchema }) body: PauseSeatInput,
  ): Promise<void> {
    return this.commands.pause(id, body);
  }

  @Post(API_ROUTES.SEAT_RESUME)
  @RequirePermission(Permission.SEAT_PAUSE)
  @HttpCode(HttpStatus.NO_CONTENT)
  resume(@Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string): Promise<void> {
    return this.commands.resume(id);
  }

  @Post(API_ROUTES.ZONES)
  @RequirePermission(Permission.SEAT_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  createZone(@Body({ schema: zoneSchema }) body: ZoneInput): Promise<void> {
    return this.commands.createZone(body);
  }

  @Patch(API_ROUTES.ZONE)
  @RequirePermission(Permission.SEAT_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  updateZone(
    @Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string,
    @Body({ schema: zoneSchema }) body: ZoneInput,
    @RecordVersion() seen: SeenVersion,
  ): Promise<void> {
    return this.commands.updateZone(id, body, seen);
  }

  @Post(API_ROUTES.SEAT_TYPES)
  @RequirePermission(Permission.SEAT_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  createSeatType(@Body({ schema: seatTypeSchema }) body: SeatTypeInput): Promise<void> {
    return this.commands.createSeatType(body);
  }

  @Patch(API_ROUTES.SEAT_TYPE)
  @RequirePermission(Permission.SEAT_UPDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  updateSeatType(
    @Param(ROUTE_PARAM.ID, ParseUUIDPipe) id: string,
    @Body({ schema: seatTypeSchema }) body: SeatTypeInput,
    @RecordVersion() seen: SeenVersion,
  ): Promise<void> {
    return this.commands.updateSeatType(id, body, seen);
  }
}
