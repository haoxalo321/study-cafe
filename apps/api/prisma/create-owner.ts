import { existsSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { parseEnv } from 'node:util';
import { AccountStatus, loginSchema, nameSchema, Role } from '@cafe/shared';
import { z } from 'zod';
import { hashPassword } from '../src/core/security/password-hash.js';
import { connect } from './database.js';

/**
 * Tạo chủ quán đầu tiên (spec 02 §3). Hỏi thông tin khi chạy, mật khẩu không hiện ra màn hình và không vào lịch sử lệnh.
 * `--remote`: tạo ở database thật. Chuỗi kết nối lấy từ tệp của `pnpm setup:production`, không có thì hỏi.
 */
const REMOTE_FLAG = '--remote';
const REMOTE_ENV_FILE = '.env.production';

const savedRemoteUrl = () =>
  existsSync(REMOTE_ENV_FILE)
    ? parseEnv(readFileSync(REMOTE_ENV_FILE, 'utf8'))['DIRECT_URL']?.trim()
    : undefined;
const ownerSchema = z.object({
  fullName: nameSchema,
  email: loginSchema.shape.email,
  password: z.string().min(8).max(128),
});

let muted = false;
const output = new Writable({
  write(chunk: Buffer, _encoding, done) {
    if (!muted) process.stdout.write(chunk);
    done();
  },
});
const prompt = createInterface({ input: process.stdin, output, terminal: true });

async function askSecret(question: string): Promise<string> {
  process.stdout.write(question);
  muted = true;
  const answer = await prompt.question('');
  muted = false;
  process.stdout.write('\n');
  return answer;
}

if (process.argv.includes(REMOTE_FLAG))
  process.env['DIRECT_URL'] =
    savedRemoteUrl() || (await askSecret('Chuỗi kết nối direct của database: ')).trim();
const input = {
  fullName: await prompt.question('Họ và tên: '),
  email: await prompt.question('Email: '),
  password: await askSecret('Mật khẩu (từ 8 đến 128 ký tự): '),
};
const again = await askSecret('Nhập lại mật khẩu: ');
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
const { host, pathname } = new URL(process.env['DIRECT_URL'] ?? '');
console.log(`Database: ${host}${pathname}`);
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
