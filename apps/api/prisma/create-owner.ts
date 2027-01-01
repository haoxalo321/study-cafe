import { AccountStatus, loginSchema, nameSchema, Role } from '@cafe/shared';
import { z } from 'zod';
import { hashPassword } from '../src/core/security/password-hash.js';
import { connect } from './database.js';
import { chooseDatabase, createPrompt, databaseName } from './terminal.js';

/**
 * Tạo chủ quán đầu tiên (spec 02 §3). Hỏi thông tin khi chạy, mật khẩu không hiện ra màn hình và không vào lịch sử lệnh.
 * `--remote`: tạo ở database thật. Chuỗi kết nối lấy từ tệp của `pnpm setup:production`, không có thì hỏi.
 */
const ownerSchema = z.object({
  fullName: nameSchema,
  email: loginSchema.shape.email,
  password: z.string().min(8).max(128),
});

const prompt = createPrompt();
await chooseDatabase(prompt);
const input = {
  fullName: await prompt.ask('Họ và tên: '),
  email: await prompt.ask('Email: '),
  password: await prompt.askSecret('Mật khẩu (từ 8 đến 128 ký tự): '),
};
const again = await prompt.askSecret('Nhập lại mật khẩu: ');
prompt.close();

const owner = ownerSchema.safeParse(input);
if (!owner.success || again !== input.password) {
  const fields = owner.success
    ? 'mật khẩu nhập lại'
    : owner.error.issues.map((i) => i.path.join('.')).join(', ');
  console.error(`Chưa tạo được tài khoản. Thông tin không hợp lệ: ${fields}.`);
  process.exit(1);
}

const db = connect();
console.log(`Database: ${databaseName()}`);
const { password, ...data } = owner.data;
const { count } = await db.staffUser.createMany({
  data: {
    ...data,
    role: Role.OWNER,
    status: AccountStatus.ACTIVE,
    passwordHash: await hashPassword(password),
  },
  skipDuplicates: true,
});
await db.$disconnect();
console.log(count > 0 ? `Đã tạo chủ quán ${data.email}.` : `Email ${data.email} đã có tài khoản.`);
process.exit(count > 0 ? 0 : 1);
