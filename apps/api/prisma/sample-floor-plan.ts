import type { TransactionHost } from '@nestjs-cls/transactional';
import type { Prisma } from '../src/generated/prisma/client.js';
import { SAMPLE_FLOOR_PLAN } from '../src/modules/floor-plan/domain/sample-floor-plan.js';
import { FloorPlanRepository } from '../src/modules/floor-plan/infrastructure/persistence/floor-plan.repository.js';

/** Sơ đồ mẫu, giống nút "Dùng sơ đồ mẫu" (spec 06 §5). Đã có chỗ ngồi thì giữ nguyên, trả `false`. */
export async function seedFloorPlan(db: Prisma.TransactionClient): Promise<boolean> {
  if ((await db.seat.count()) > 0) return false;
  // Ngoài Nest không có transaction host: repository chỉ cần Prisma client hiện hành.
  const host = { tx: db } as unknown as TransactionHost;
  await new FloorPlanRepository(host).addSample(SAMPLE_FLOOR_PLAN, new Date());
  return true;
}
