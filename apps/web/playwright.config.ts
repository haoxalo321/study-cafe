import { defineConfig } from '@playwright/test';

/**
 * Test giao diện (ADR-013). Chạy bằng `pnpm test:ui` (`e2e/run.mjs` dựng DB, API, web trước), không gọi thẳng Playwright.
 * Mặc định dùng Chrome có sẵn trên máy; `UI_BROWSER_CHANNEL=chromium` khi máy không có Chrome (cần `playwright install`).
 */
const DESKTOP = { viewport: { width: 1440, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
/**
 * Quét trang không ghi trace: ghi cho cả bài xanh tốn khoảng 1/4 thời gian, mà lỗi đã nêu rõ trang nào. Cần xem từng bước:
 * `pnpm test:ui pages --trace on`.
 */
const SWEEP = { trace: 'off' } as const;

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results/ui/artifacts',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  // Máy của GitHub ít nhân hơn máy dev, và API, web, DB chạy cùng máy.
  workers: process.env.CI ? 2 : 4,
  // Các bài trong một file độc lập với nhau; bài nào nối tiếp nhau thì tự khai báo `serial`.
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { outputFolder: 'test-results/ui/report', open: 'never' }]],
  use: {
    baseURL: process.env.UI_WEB_URL,
    channel: process.env.UI_BROWSER_CHANNEL ?? 'chrome',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'đăng nhập', testMatch: /login\.setup\.ts/, use: DESKTOP },
    {
      name: 'máy tính',
      testMatch: /pages\.spec\.ts/,
      dependencies: ['đăng nhập'],
      use: { ...DESKTOP, ...SWEEP },
    },
    {
      name: 'điện thoại',
      testMatch: /pages\.spec\.ts/,
      dependencies: ['đăng nhập'],
      use: { ...PHONE, ...SWEEP },
    },
    // Mỗi file luồng dùng bản ghi riêng của dữ liệu mẫu → chạy cùng lúc với nhau được.
    { name: 'luồng', testMatch: /flows\/.*\.spec\.ts/, dependencies: ['đăng nhập'], use: DESKTOP },
  ],
});
