import { Injectable } from '@nestjs/common';
import { DEFAULT_LOCALE, type FloorPlanData } from '@cafe/shared';
import { PrismaService } from '../../../../core/database/prisma.service.js';
import type { FloorPlanReadPort } from '../../application/ports/floor-plan.read.port.js';

const byName = new Intl.Collator(DEFAULT_LOCALE).compare;

const withVersion = <T extends { updatedAt: Date }>({ updatedAt, ...row }: T) => ({
  ...row,
  version: updatedAt.toISOString(),
});

@Injectable()
export class FloorPlanReadRepository implements FloorPlanReadPort {
  constructor(private readonly prisma: PrismaService) {}

  async load({ withRetired }: { withRetired: boolean }): Promise<FloorPlanData> {
    const [zones, seatTypes, rows] = await Promise.all([
      this.prisma.zone.findMany({
        select: { id: true, name: true, labelX: true, labelY: true, updatedAt: true },
      }),
      this.prisma.seatType.findMany({
        select: { id: true, name: true, capacity: true, shape: true, updatedAt: true },
      }),
      this.prisma.seat.findMany({
        where: withRetired ? {} : { retiredAt: null },
        orderBy: { number: 'asc' },
        select: {
          id: true,
          number: true,
          zoneId: true,
          seatTypeId: true,
          rightSeatId: true,
          x: true,
          y: true,
          rotation: true,
          pauseReason: true,
          retiredAt: true,
          updatedAt: true,
        },
      }),
    ]);
    const seats = rows.map(({ retiredAt, ...seat }) => ({
      retired: retiredAt !== null,
      seat: withVersion(seat),
    }));
    const pick = (retired: boolean) => seats.filter((row) => row.retired === retired).map((row) => row.seat);
    const active = pick(false);
    const firstSeat = new Map<string, number>();
    for (const { zoneId, number } of active) if (!firstSeat.has(zoneId)) firstSeat.set(zoneId, number);
    const order = (zoneId: string) => firstSeat.get(zoneId) ?? Number.MAX_SAFE_INTEGER;
    return {
      zones: zones.map(withVersion).sort((a, b) => order(a.id) - order(b.id) || byName(a.name, b.name)),
      seatTypes: seatTypes.map(withVersion).sort((a, b) => byName(a.name, b.name)),
      seats: active,
      retiredSeats: pick(true),
    };
  }
}
