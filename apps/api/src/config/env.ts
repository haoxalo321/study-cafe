import { existsSync } from 'node:fs';
import { APP_NAME } from '@cafe/shared';
import { z } from 'zod';
import { EmailDriver } from '../common/ports/email-sender.port.js';
import { FileStorageDriver } from '../common/ports/file-storage.port.js';

/** Ô để trống trong file env (`COOKIE_SECURE=`) = chưa đặt. */
const blankAsUnset = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), schema.optional());

const baseSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4100),
  /** Chuỗi pooled của Neon. Migration dùng `DIRECT_URL`, chỉ `prisma.config.ts` đọc. */
  DATABASE_URL: z.url(),
  /** Mỗi Function trên Vercel giữ riêng chừng này kết nối. */
  DB_POOL_MAX: z.coerce.number().int().positive().default(5),
  /** DB không trả lời sau chừng này (ms) → đóng kết nối, báo bận. Phải lớn hơn `statement_timeout` của DB. */
  DB_QUERY_TIMEOUT_MS: z.coerce.number().int().positive().default(12_000),
  /** Số lượt băm mật khẩu chạy cùng lúc. */
  PASSWORD_HASH_CONCURRENCY: z.coerce.number().int().positive().default(2),
  /** Địa chỉ web: để từ chối yêu cầu do web khác gửi, và để tạo liên kết trong email. */
  WEB_ORIGIN: z.url(),
  /** Cookie phiên chỉ gửi qua HTTPS. Trống → bật ở production. */
  COOKIE_SECURE: blankAsUnset(z.stringbool()),
  /** Cách gửi email: xem `EmailDriver`. */
  EMAIL_DRIVER: z.enum(EmailDriver).default(EmailDriver.DISABLED),
  /** Tên người gửi hiển thị trong hộp thư. */
  EMAIL_FROM_NAME: z.string().min(1).default(APP_NAME),
  SMTP_HOST: z.string().min(1).default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  /** Địa chỉ Gmail dùng để gửi, cũng là địa chỉ người gửi. */
  SMTP_USER: blankAsUnset(z.email()),
  /** Mật khẩu ứng dụng của Gmail. Google hiển thị có khoảng trắng, dán nguyên cũng được. */
  SMTP_PASSWORD: blankAsUnset(z.string().transform((v) => v.replace(/\s/g, ''))),
  /** Máy chủ email không trả lời sau chừng này (ms) thì coi như chưa gửi được. */
  SMTP_TIMEOUT_MS: z.coerce.number().int().positive().default(8_000),
  /** Nơi lưu tệp: xem `FileStorageDriver`. */
  FILE_STORAGE_DRIVER: z.enum(FileStorageDriver).default(FileStorageDriver.DISABLED),
  S3_ENDPOINT: blankAsUnset(z.url()),
  /** `auto` dùng cho Cloudflare R2. */
  S3_REGION: z.string().min(1).default('auto'),
  S3_BUCKET: blankAsUnset(z.string()),
  S3_ACCESS_KEY_ID: blankAsUnset(z.string()),
  S3_SECRET_ACCESS_KEY: blankAsUnset(z.string()),
  /** Khóa để Vercel Cron gọi việc dọn dữ liệu. Trống = không ai gọi được. */
  CRON_SECRET: blankAsUnset(z.string().min(16)),
  /** Commit đang chạy, Vercel tự đặt. `/health` trả ra để biết bản mới đã lên. */
  VERCEL_GIT_COMMIT_SHA: blankAsUnset(z.string().min(1)),
});

type RawEnv = z.infer<typeof baseSchema>;
/** Biến bắt buộc thêm khi chọn cách chạy này. */
const REQUIRED_WITH = [
  { driver: 'EMAIL_DRIVER', value: EmailDriver.SMTP, names: ['SMTP_USER', 'SMTP_PASSWORD'] },
  {
    driver: 'FILE_STORAGE_DRIVER',
    value: FileStorageDriver.S3,
    names: ['S3_ENDPOINT', 'S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'],
  },
] as const satisfies readonly { driver: keyof RawEnv; value: string; names: readonly (keyof RawEnv)[] }[];
/** Ghi ra ổ đĩa: trên Vercel sẽ mất. */
const DEV_ONLY = [
  { driver: 'EMAIL_DRIVER', value: EmailDriver.FILE },
  { driver: 'FILE_STORAGE_DRIVER', value: FileStorageDriver.LOCAL },
] as const;

/** Cấu hình thiếu hoặc không hợp nơi chạy thì báo ngay lúc khởi động, không đợi đến lúc gửi thư, tải tệp. */
const envSchema = baseSchema.superRefine((env, ctx) => {
  const report = (name: string, message: string) => ctx.addIssue({ code: 'custom', path: [name], message });
  for (const { driver, value, names } of REQUIRED_WITH)
    if (env[driver] === value)
      for (const name of names) if (!env[name]) report(name, `bắt buộc khi ${driver}=${value}`);
  if (env.NODE_ENV === 'production')
    for (const { driver, value } of DEV_ONLY)
      if (env[driver] === value) report(driver, `không dùng "${value}" ở production`);
});

export type Env = z.infer<typeof envSchema>;

export const ENV = Symbol('ENV');

/** File biến môi trường nạp lúc khởi động, nằm trong .gitignore. */
const ENV_FILE = '.env';

/** Nạp `.env` nếu có (Node 22 tự đọc, không cần dotenv). Biến đã có sẵn được giữ. */
export function loadEnvFiles(): void {
  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);
}

/** Cho logger: cần trước khi `loadEnv` chạy (lỗi biến môi trường cũng phải ghi ra được). */
export const isProduction = (source: NodeJS.ProcessEnv = process.env): boolean =>
  source['NODE_ENV'] === 'production';

/** Đọc và kiểm biến môi trường. Thiếu hoặc sai → ném lỗi ghi rõ tên biến, app không khởi động. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Biến môi trường không hợp lệ:\n${problems}`);
  }
  return result.data;
}
