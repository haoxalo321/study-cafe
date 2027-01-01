import { AccountStatus, Role } from '@cafe/shared';
import { hashPassword } from '../src/core/security/password-hash.js';
import { connect } from './database.js';
import { seedFloorPlan } from './sample-floor-plan.js';
import { seedPriceList } from './sample-price-list.js';

/**
 * Tài khoản, bảng giá và sơ đồ mẫu để chạy ở máy dev. Chỉ chạy với database trên chính máy này: mật khẩu nằm trong repo công khai nên
 * không được có ở bản chạy thật. Chủ quán thật tạo bằng `pnpm create-owner`.
 */
const PASSWORD = 'Cafe@12345';
const LOCAL_HOSTS: readonly string[] = ['localhost', '127.0.0.1', '[::1]'];

const ACCOUNTS = [
  { email: 'owner@cafe.local', fullName: 'Chủ quán mẫu', role: Role.OWNER, status: AccountStatus.ACTIVE },
  { email: 'staff@cafe.local', fullName: 'Nhân viên mẫu', role: Role.STAFF, status: AccountStatus.ACTIVE },
  { email: 'invited@cafe.local', fullName: 'Người mới mời', role: Role.STAFF, status: AccountStatus.INVITED },
  { email: 'locked@cafe.local', fullName: 'Người đã nghỉ', role: Role.STAFF, status: AccountStatus.LOCKED },
];

const db = connect();
const { hostname } = new URL(process.env['DIRECT_URL'] ?? '');
if (!LOCAL_HOSTS.includes(hostname))
  throw new Error(`Chỉ tạo dữ liệu mẫu ở database trên máy này, không phải ${hostname}`);

const passwordHash = await hashPassword(PASSWORD);
for (const account of ACCOUNTS) {
  const data = { ...account, passwordHash: account.status === AccountStatus.INVITED ? null : passwordHash };
  await db.staffUser.upsert({ where: { email: account.email }, create: data, update: data });
}
const priceList = await seedPriceList(db);
const floorPlan = await seedFloorPlan(db);
await db.$disconnect();
console.log(`Đã tạo ${ACCOUNTS.length} tài khoản mẫu. Mật khẩu: xem prisma/seed.ts`);
console.log(priceList ? 'Đã tạo bảng giá mẫu' : 'Đã có bảng giá, giữ nguyên');
console.log(floorPlan ? 'Đã tạo sơ đồ mẫu' : 'Đã có chỗ ngồi, giữ nguyên');
