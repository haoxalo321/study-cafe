import { availableParallelism } from 'node:os';
import { defineConfig } from 'vitest/config';
import { E2E_REPORT_FILE, E2E_WORKERS_ENV } from './test/support/test-database.js';

/**
 * Số worker e2e: mỗi worker 1 DB riêng nên chạy song song được. Mặc định = số nhân, tối đa
 * MAX_WORKERS (mỗi worker giữ 1 pool kết nối Postgres); đặt E2E_WORKERS để ghi đè (vd E2E_WORKERS=1 để chạy tuần tự).
 */
// Đo 2026-12-19 (máy dev 8 nhân): 1 → 263 s, 2 → 174 s, 3 → 152 s, 4 → 136 s, 7 → 149 s — quá 4 không lợi thêm.
// Runner GitHub (repo private) có 2 nhân: "số nhân − 1" chỉ cho 1 worker (E2E 10 phút) → dùng đủ số nhân.
const MAX_WORKERS = 4;
const workers =
  Number(process.env[E2E_WORKERS_ENV]) || Math.max(1, Math.min(availableParallelism(), MAX_WORKERS));
// globalSetup chạy cùng tiến trình này → đọc được để tạo đủ DB cho các worker.
process.env[E2E_WORKERS_ENV] = String(workers);

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    globalSetup: ['./test/support/global-setup.ts'],
    fileParallelism: true,
    maxWorkers: workers,
    testTimeout: 20_000,
    // CI: thêm báo cáo JSON → scripts/e2e-timing.mjs in file chậm nhất + lưu artifact.
    reporters: process.env['CI'] ? ['default', 'json'] : ['default'],
    outputFile: { json: E2E_REPORT_FILE },
  },
});
