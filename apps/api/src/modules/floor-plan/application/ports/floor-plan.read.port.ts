import type { FloorPlanData } from '@cafe/shared';

export const FLOOR_PLAN_READ = Symbol('FLOOR_PLAN_READ');

export interface FloorPlanReadPort {
  load(options: { withRetired: boolean }): Promise<FloorPlanData>;
}
