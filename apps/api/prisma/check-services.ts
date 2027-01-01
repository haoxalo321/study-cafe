import { buffer } from 'node:stream/consumers';
import { FILE_TYPE } from '@cafe/shared';
import { EmailDriver } from '../src/common/ports/email-sender.port.js';
import { FileStorageDriver } from '../src/common/ports/file-storage.port.js';
import { type Env, loadEnv, loadEnvFiles } from '../src/config/env.js';
import { createEmailSender } from '../src/core/email/create-email-sender.js';
import { createFileStorage } from '../src/core/storage/create-file-storage.js';

/**
 * Thử Gmail và kho tệp bằng đúng phần code mà API dùng, trước khi đặt cùng giá trị ở Vercel (docs/06-DEPLOY.md).
 * Email gửi cho chính địa chỉ `SMTP_USER`. Tệp thử được xóa ngay sau khi đọc lại.
 */
const FOLDER = 'check';

async function checkEmail(env: Env): Promise<string> {
  const { EMAIL_DRIVER: driver, SMTP_USER: user } = env;
  if (driver !== EmailDriver.SMTP || !user) return `bỏ qua, EMAIL_DRIVER=${driver}`;
  await createEmailSender(env).send({
    to: { email: user, name: env.EMAIL_FROM_NAME },
    subject: `${env.EMAIL_FROM_NAME}: thử gửi email`,
    text: 'Gửi email hoạt động.',
    html: '<p>Gửi email hoạt động.</p>',
  });
  return `đã gửi đến ${user}, vui lòng mở hộp thư để kiểm tra`;
}

async function checkStorage(env: Env): Promise<string> {
  const { FILE_STORAGE_DRIVER: driver } = env;
  if (driver !== FileStorageDriver.S3) return `bỏ qua, FILE_STORAGE_DRIVER=${driver}`;
  const storage = createFileStorage(env);
  const content = Buffer.from(`study-cafe ${new Date().toISOString()}`);
  const key = await storage.put(FOLDER, FILE_TYPE.PNG.extension, content);
  const stored = await buffer(await storage.read(key));
  await storage.delete(key);
  if (!stored.equals(content)) throw new Error('nội dung đọc lại khác nội dung đã lưu');
  // `delete` không ném lỗi: đọc lại để biết khóa có quyền xóa không.
  const left = await storage.read(key).then(
    () => true,
    () => false,
  );
  if (left) throw new Error(`lưu và đọc được nhưng không xóa được tệp ${key}`);
  return 'lưu, đọc, xóa được';
}

loadEnvFiles();
const env = loadEnv();
const CHECKS = { Email: checkEmail, 'Kho tệp': checkStorage };
for (const [name, check] of Object.entries(CHECKS))
  try {
    console.log(`✓ ${name}: ${await check(env)}`);
  } catch (error) {
    console.error(`✗ ${name}: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
