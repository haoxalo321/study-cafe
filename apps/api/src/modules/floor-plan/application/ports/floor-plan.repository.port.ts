import type { SeatTypeInput, ZoneInput } from '@cafe/shared';
import type { FloorPlanEdit, FloorPlanState } from '../../domain/floor-plan-edit.js';
import type { SampleFloorPlan } from '../../domain/sample-floor-plan.js';

export const FLOOR_PLAN_REPOSITORY = Symbol('FLOOR_PLAN_REPOSITORY');

/** Chỗ đang dùng, để giữ cho khách. */
export interface BookableSeat {
  id: string;
  number: number;
  capacity: number;
  paused: boolean;
}

/** Gọi trong transaction. */
export interface FloorPlanRepositoryPort {
  /** Khóa cả sơ đồ đến hết transaction rồi đọc: hai lần chỉnh, hai lần tạo sơ đồ mẫu chạy lần lượt. */
  lock(): Promise<FloorPlanState>;
  save(edit: FloorPlanEdit, at: Date): Promise<void>;
  addSample(sample: SampleFloorPlan, at: Date): Promise<void>;

  /** Khóa một chỗ đang dùng. `false` = không có, hoặc đã ngưng dùng. */
  lockSeat(id: string): Promise<boolean>;
  /** Khóa nhiều chỗ để giữ cho khách: chặn việc tạm ngưng, không chặn lượt giữ khác. */
  lockForBooking(ids: string[]): Promise<BookableSeat[]>;
  pause(id: string, reason: string, at: Date): Promise<void>;
  resume(id: string): Promise<void>;

  zoneExists(id: string): Promise<boolean>;
  /** Trùng tên → `ZoneNameTakenError`. */
  addZone(zone: ZoneInput & { labelX: number; labelY: number }): Promise<void>;
  updateZone(id: string, zone: ZoneInput): Promise<void>;

  seatTypeExists(id: string): Promise<boolean>;
  /** Trùng tên → `SeatTypeNameTakenError`. */
  addSeatType(seatType: SeatTypeInput): Promise<void>;
  updateSeatType(id: string, seatType: SeatTypeInput): Promise<void>;
}
