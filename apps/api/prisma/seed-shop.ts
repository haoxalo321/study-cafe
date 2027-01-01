import { connect } from './database.js';
import { seedFloorPlan } from './sample-floor-plan.js';
import { seedPriceList } from './sample-price-list.js';
import { chooseDatabase, createPrompt, databaseName } from './terminal.js';

/**
 * Đưa bảng giá và sơ đồ mẫu lên một database, `--remote` là database thật. Không tạo tài khoản. Phần nào đã có dữ liệu
 * thì giữ nguyên, nên chạy lại được. Lỗi giữa chừng thì không ghi gì.
 */
/** Neon ở xa và có thể đang ngủ, mặc định 5 giây của Prisma là quá ngắn. */
const TIMEOUT = { maxWait: 20_000, timeout: 60_000 };

const prompt = createPrompt();
await chooseDatabase(prompt);
prompt.close();

const db = connect();
console.log(`Database: ${databaseName()}`);
try {
  const [priceList, floorPlan] = await db.$transaction(
    async (tx) => [await seedPriceList(tx), await seedFloorPlan(tx)],
    TIMEOUT,
  );
  console.log(priceList ? '✓ Đã thêm bảng giá' : '– Đã có bảng giá, giữ nguyên');
  console.log(floorPlan ? '✓ Đã thêm sơ đồ quán' : '– Đã có chỗ ngồi, giữ nguyên');
} finally {
  await db.$disconnect();
}
