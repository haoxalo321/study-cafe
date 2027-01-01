import { Inject, Injectable } from '@nestjs/common';
import {
  FLOOR_HEIGHT,
  FLOOR_WIDTH,
  type PauseSeatInput,
  type SaveFloorPlanInput,
  type SeatTypeInput,
  type ZoneInput,
} from '@cafe/shared';
import { CLOCK, type ClockPort } from '../../../common/ports/clock.port.js';
import {
  RECORD_VERSION,
  type RecordVersionPort,
  type SeenVersion,
  VersionedRecord,
} from '../../../common/ports/record-version.port.js';
import { TRANSACTION, type TransactionPort } from '../../../common/ports/transaction.port.js';
import {
  FloorPlanNotEmptyError,
  SeatHasBookingsError,
  SeatNotFoundError,
  SeatTypeNotFoundError,
  ZoneNotFoundError,
} from '../domain/floor-plan.errors.js';
import { applyEdit } from '../domain/floor-plan-edit.js';
import { SAMPLE_FLOOR_PLAN } from '../domain/sample-floor-plan.js';
import { FLOOR_PLAN_REPOSITORY, type FloorPlanRepositoryPort } from './ports/floor-plan.repository.port.js';
import { SEAT_USAGE, type SeatUsagePort } from './ports/seat-usage.port.js';

/** Tên khu mới nằm giữa sơ đồ, chủ quán kéo về đúng chỗ. */
const NEW_LABEL = { labelX: FLOOR_WIDTH / 2, labelY: FLOOR_HEIGHT / 2 };

@Injectable()
export class FloorPlanCommands {
  constructor(
    @Inject(FLOOR_PLAN_REPOSITORY) private readonly plan: FloorPlanRepositoryPort,
    @Inject(SEAT_USAGE) private readonly usage: SeatUsagePort,
    @Inject(RECORD_VERSION) private readonly versions: RecordVersionPort,
    @Inject(TRANSACTION) private readonly tx: TransactionPort,
    @Inject(CLOCK) private readonly clock: ClockPort,
  ) {}

  /** Chỉ khi quán chưa có chỗ ngồi, khu hay loại chỗ nào. */
  createSample(): Promise<void> {
    return this.tx.run(async () => {
      const { seats, zones, seatTypeIds } = await this.plan.lock();
      if (seats.length + zones.length + seatTypeIds.length > 0) throw new FloorPlanNotEmptyError();
      await this.plan.addSample(SAMPLE_FLOOR_PLAN, this.clock.now());
    });
  }

  save(input: SaveFloorPlanInput): Promise<void> {
    return this.tx.run(async () => {
      const edit = applyEdit(await this.plan.lock(), input);
      await this.requireNotBooked(input.retired.map(({ id }) => id));
      await this.plan.save(edit, this.clock.now());
    });
  }

  pause(id: string, { reason }: PauseSeatInput): Promise<void> {
    return this.tx.run(async () => {
      await this.requireSeat(id);
      await this.requireNotBooked([id]);
      await this.plan.pause(id, reason, this.clock.now());
    });
  }

  resume(id: string): Promise<void> {
    return this.tx.run(async () => {
      await this.requireSeat(id);
      await this.plan.resume(id);
    });
  }

  createZone(zone: ZoneInput): Promise<void> {
    return this.tx.run(() => this.plan.addZone({ ...zone, ...NEW_LABEL }));
  }

  updateZone(id: string, zone: ZoneInput, seen: SeenVersion): Promise<void> {
    return this.tx.run(async () => {
      await this.versions.open(VersionedRecord.ZONE, id, seen, async () => {
        if (!(await this.plan.zoneExists(id))) throw new ZoneNotFoundError();
      });
      await this.plan.updateZone(id, zone);
    });
  }

  createSeatType(seatType: SeatTypeInput): Promise<void> {
    return this.tx.run(() => this.plan.addSeatType(seatType));
  }

  updateSeatType(id: string, seatType: SeatTypeInput, seen: SeenVersion): Promise<void> {
    return this.tx.run(async () => {
      await this.versions.open(VersionedRecord.SEAT_TYPE, id, seen, async () => {
        if (!(await this.plan.seatTypeExists(id))) throw new SeatTypeNotFoundError();
      });
      await this.plan.updateSeatType(id, seatType);
    });
  }

  /** BR-6: đổi chỗ cho các lượt giữ trước, rồi mới tạm ngưng hoặc ngưng dùng. */
  private async requireNotBooked(seatIds: string[]): Promise<void> {
    const seat = await this.usage.firstInUse(seatIds, this.clock.now());
    if (seat) throw new SeatHasBookingsError(seat);
  }

  private async requireSeat(id: string): Promise<void> {
    if (!(await this.plan.lockSeat(id))) throw new SeatNotFoundError();
  }
}
