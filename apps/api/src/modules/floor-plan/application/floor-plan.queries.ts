import { Inject, Injectable } from '@nestjs/common';
import { type FloorPlanData, hasPermission, Permission } from '@cafe/shared';
import type { Actor } from '../../../common/access/actor.js';
import { FLOOR_PLAN_READ, type FloorPlanReadPort } from './ports/floor-plan.read.port.js';

@Injectable()
export class FloorPlanQueries {
  constructor(@Inject(FLOOR_PLAN_READ) private readonly read: FloorPlanReadPort) {}

  /** Chỗ đã ngưng dùng chỉ cần khi chỉnh sơ đồ. */
  load({ role }: Actor): Promise<FloorPlanData> {
    return this.read.load({ withRetired: hasPermission(role, Permission.SEAT_UPDATE) });
  }
}
