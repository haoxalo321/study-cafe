import { existsSync } from 'node:fs';

/** Hậu tố DB test. Không bao giờ đụng DB dev: mọi DB test có tên `<tên>_test…`. */
const TEST_SUFFIX = '_test';

/** Số worker e2e (đặt ở `vitest.config.e2e.ts`, ghi đè được bằng E2E_WORKERS) — `globalSetup` tạo đủ chừng ấy DB. */
export const E2E_WORKERS_ENV = 'E2E_WORKERS';

/** Báo cáo thời gian e2e (JSON của Vitest) khi chạy trên CI — đường dẫn tính từ apps/api. */
export const E2E_REPORT_FILE = 'test-results/e2e-report.json';

/** Giữ giá trị đầu: `createTestApp` đổi `DATABASE_URL` sang DB test. */
let ownerUrl: string | undefined;

/** URL DB mẫu: cùng server với DIRECT_URL, database `<tên>_test` — được migrate 1 lần, làm khuôn cho DB của từng worker. */
export function templateDatabaseUrl(): string {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const raw = (ownerUrl ??= process.env['DIRECT_URL']);
  if (!raw) throw new Error('Thiếu DIRECT_URL để suy ra DB test');
  const url = new URL(raw);
  const name = url.pathname.replace(/^\//, '');
  if (!name.endsWith(TEST_SUFFIX)) url.pathname = `/${name}${TEST_SUFFIX}`;
  return url.toString();
}

/** DB riêng của worker `n`: `<tên>_test_<n>`, chép từ DB mẫu. */
export function workerDatabaseUrl(worker: number): string {
  const url = new URL(templateDatabaseUrl());
  url.pathname = `${url.pathname}_${worker}`;
  return url.toString();
}

/** DB của tiến trình test đang chạy: worker của Vitest có `VITEST_POOL_ID` (1…maxWorkers); ngoài Vitest → DB mẫu. */
export function testDatabaseUrl(): string {
  const worker = Number(process.env['VITEST_POOL_ID']);
  return worker > 0 ? workerDatabaseUrl(worker) : templateDatabaseUrl();
}

export const databaseName = (url: string) => new URL(url).pathname.slice(1);
