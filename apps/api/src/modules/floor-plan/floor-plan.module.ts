import { Module } from '@nestjs/common';
import { FloorPlanQueries } from './application/floor-plan.queries.js';
import { FloorPlanCommands } from './application/floor-plan.use-cases.js';
import { FLOOR_PLAN_READ } from './application/ports/floor-plan.read.port.js';
import { FLOOR_PLAN_REPOSITORY } from './application/ports/floor-plan.repository.port.js';
import { SEAT_USAGE } from './application/ports/seat-usage.port.js';
import { SeatsFacade } from './application/seats.facade.js';
import { FloorPlanReadRepository } from './infrastructure/persistence/floor-plan.read.repository.js';
import { FloorPlanRepository } from './infrastructure/persistence/floor-plan.repository.js';
import { SeatUsageRepository } from './infrastructure/persistence/seat-usage.repository.js';
import { FloorPlanController } from './presentation/floor-plan.controller.js';

@Module({
  controllers: [FloorPlanController],
  providers: [
    FloorPlanQueries,
    FloorPlanCommands,
    SeatsFacade,
    { provide: FLOOR_PLAN_READ, useClass: FloorPlanReadRepository },
    { provide: FLOOR_PLAN_REPOSITORY, useClass: FloorPlanRepository },
    { provide: SEAT_USAGE, useClass: SeatUsageRepository },
  ],
  exports: [SeatsFacade],
})
export class FloorPlanModule {}
