import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import type { SeatTypeInput, ZoneInput } from '@cafe/shared';
import { translateUnique } from '../../../../core/database/prisma-errors.js';
import type { PrismaTxHost } from '../../../../core/database/prisma-tx.js';
import type {
  BookableSeat,
  FloorPlanRepositoryPort,
} from '../../application/ports/floor-plan.repository.port.js';
import { SeatTypeNameTakenError, ZoneNameTakenError } from '../../domain/floor-plan.errors.js';
import type { FloorPlanEdit, FloorPlanState } from '../../domain/floor-plan-edit.js';
import type { SampleFloorPlan } from '../../domain/sample-floor-plan.js';

const LAYOUT = {
  id: true,
  number: true,
  zoneId: true,
  seatTypeId: true,
  rightSeatId: true,
  x: true,
  y: true,
  rotation: true,
} as const;

const versionOf = (updatedAt: Date) => updatedAt.toISOString();

@Injectable()
export class FloorPlanRepository implements FloorPlanRepositoryPort {
  constructor(private readonly txHost: TransactionHost) {}

  private get db() {
    return (this.txHost as PrismaTxHost).tx;
  }

  async lock(): Promise<FloorPlanState> {
    // Khóa bảng: người lưu sau chờ người trước, kể cả khi cả hai cùng thêm chỗ mới. Không chặn người đang xem.
    await this.db.$executeRaw`LOCK TABLE seats, zones, seat_types IN SHARE ROW EXCLUSIVE MODE`;
    // Khóa dòng: chờ các transaction đang dùng chỗ này để tham chiếu.
    await this.db.$queryRaw`SELECT 1 FROM seats ORDER BY id FOR NO KEY UPDATE`;
    const [zones, seatTypes, seats] = await Promise.all([
      this.db.zone.findMany({ select: { id: true, updatedAt: true } }),
      this.db.seatType.findMany({ select: { id: true } }),
      this.db.seat.findMany({ select: { ...LAYOUT, retiredAt: true, updatedAt: true } }),
    ]);
    return {
      zones: zones.map(({ id, updatedAt }) => ({ id, version: versionOf(updatedAt) })),
      seatTypeIds: seatTypes.map(({ id }) => id),
      seats: seats.map(({ retiredAt, updatedAt, ...seat }) => ({
        ...seat,
        retired: retiredAt !== null,
        version: versionOf(updatedAt),
      })),
    };
  }

  /** Một câu lệnh cho tất cả: hai chỗ đổi số cho nhau, chỗ cũ trỏ đến chỗ mới đều được. */
  async save({ seats, labels }: FloorPlanEdit, at: Date): Promise<void> {
    await this.db.$executeRaw`
      INSERT INTO seats (id, number, zone_id, seat_type_id, right_seat_id, x, y, rotation, retired_at, created_at, updated_at)
      SELECT id, number, "zoneId", "seatTypeId", "rightSeatId", x, y, rotation, CASE WHEN retired THEN ${at}::timestamptz END, ${at}, ${at}
        FROM jsonb_to_recordset(${JSON.stringify(seats)}::jsonb)
          AS s(id uuid, number int, "zoneId" uuid, "seatTypeId" uuid, "rightSeatId" uuid, x int, y int, rotation int, retired boolean)
      ON CONFLICT (id) DO UPDATE SET number = EXCLUDED.number, zone_id = EXCLUDED.zone_id,
        seat_type_id = EXCLUDED.seat_type_id, right_seat_id = EXCLUDED.right_seat_id, x = EXCLUDED.x, y = EXCLUDED.y,
        rotation = EXCLUDED.rotation, updated_at = EXCLUDED.updated_at,
        retired_at = CASE WHEN EXCLUDED.retired_at IS NOT NULL THEN coalesce(seats.retired_at, EXCLUDED.retired_at) END`;
    await this.db.$executeRaw`
      UPDATE zones SET label_x = s."labelX", label_y = s."labelY", updated_at = ${at}
        FROM jsonb_to_recordset(${JSON.stringify(labels)}::jsonb) AS s(id uuid, "labelX" int, "labelY" int)
       WHERE zones.id = s.id`;
  }

  async addSample(sample: SampleFloorPlan, at: Date): Promise<void> {
    const byName = { id: true, name: true } as const;
    const zones = await this.db.zone.createManyAndReturn({ data: [...sample.zones], select: byName });
    const seatTypes = await this.db.seatType.createManyAndReturn({
      data: [...sample.seatTypes],
      select: byName,
    });
    const idOf = (rows: { id: string; name: string }[], name: string) =>
      rows.find((row) => row.name === name)!.id;
    const seatIds = new Map(sample.seats.map(({ number }) => [number, randomUUID()]));
    const seats = sample.seats.map(({ zone, seatType, right, ...seat }) => ({
      ...seat,
      id: seatIds.get(seat.number)!,
      zoneId: idOf(zones, zone),
      seatTypeId: idOf(seatTypes, seatType),
      rightSeatId: right === null ? null : seatIds.get(right)!,
      retired: false,
    }));
    await this.save({ seats, labels: [] }, at);
  }

  async lockSeat(id: string): Promise<boolean> {
    const rows = await this.db.$queryRaw<unknown[]>`
      SELECT 1 FROM seats WHERE id = ${id}::uuid AND retired_at IS NULL FOR NO KEY UPDATE`;
    return rows.length > 0;
  }

  lockForBooking(ids: string[]): Promise<BookableSeat[]> {
    return this.db.$queryRaw<BookableSeat[]>`
      SELECT s.id, s.number, t.capacity, s.paused_at IS NOT NULL AS paused
        FROM seats s JOIN seat_types t ON t.id = s.seat_type_id
       WHERE s.id = ANY (${ids}::uuid[]) AND s.retired_at IS NULL
       ORDER BY s.id FOR SHARE OF s`;
  }

  async pause(id: string, pauseReason: string, pausedAt: Date): Promise<void> {
    await this.db.seat.update({ where: { id }, data: { pausedAt, pauseReason } });
  }

  async resume(id: string): Promise<void> {
    await this.db.seat.update({ where: { id }, data: { pausedAt: null, pauseReason: null } });
  }

  async zoneExists(id: string): Promise<boolean> {
    return (await this.db.zone.count({ where: { id } })) > 0;
  }

  async addZone(data: ZoneInput & { labelX: number; labelY: number }): Promise<void> {
    await translateUnique(
      () => this.db.zone.create({ data }),
      () => new ZoneNameTakenError(),
    );
  }

  async updateZone(id: string, data: ZoneInput): Promise<void> {
    await translateUnique(
      () => this.db.zone.update({ where: { id }, data }),
      () => new ZoneNameTakenError(),
    );
  }

  async seatTypeExists(id: string): Promise<boolean> {
    return (await this.db.seatType.count({ where: { id } })) > 0;
  }

  async addSeatType(data: SeatTypeInput): Promise<void> {
    await translateUnique(
      () => this.db.seatType.create({ data }),
      () => new SeatTypeNameTakenError(),
    );
  }

  async updateSeatType(id: string, data: SeatTypeInput): Promise<void> {
    await translateUnique(
      () => this.db.seatType.update({ where: { id }, data }),
      () => new SeatTypeNameTakenError(),
    );
  }
}
