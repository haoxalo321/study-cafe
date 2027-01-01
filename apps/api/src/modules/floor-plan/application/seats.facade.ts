import { Inject, Injectable } from '@nestjs/common';
import {
  type BookableSeat,
  FLOOR_PLAN_REPOSITORY,
  type FloorPlanRepositoryPort,
} from './ports/floor-plan.repository.port.js';

/** Cho module khác: dùng chỗ ngồi của quán. */
@Injectable()
export class SeatsFacade {
  constructor(@Inject(FLOOR_PLAN_REPOSITORY) private readonly plan: FloorPlanRepositoryPort) {}

  /** Khóa để không ai tạm ngưng hoặc ngưng dùng các chỗ này đến hết transaction. Chỗ đã ngưng dùng không có trong kết quả. */
  lockForBooking(ids: string[]): Promise<BookableSeat[]> {
    return this.plan.lockForBooking(ids);
  }
}
