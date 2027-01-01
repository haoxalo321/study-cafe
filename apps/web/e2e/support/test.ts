import { type Browser, expect, type Page, test as base } from '@playwright/test';
import { type Locale, LOCALE_COOKIE } from '@cafe/shared';
import { ROUTES } from '@/config/routes';
import { type Account, PASSWORD, sessionFile } from './accounts';
import { MESSAGES } from './messages';

/**
 * Lỗi trình duyệt ghi khi API trả 4xx đúng ý (vd 401 lúc chưa đăng nhập) hoặc bài test cố ý ngắt mạng (`route.abort`) —
 * không phải lỗi của trang.
 */
const EXPECTED_CONSOLE =
  /Failed to load resource: (the server responded with a status of 4\d\d|net::ERR_FAILED)/;

function watch(page: Page, problems: string[]) {
  const report = (problem: string) => problems.push(`${new URL(page.url()).pathname}: ${problem}`);
  page.on('pageerror', (error) => report(`lỗi JavaScript: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error' && !EXPECTED_CONSOLE.test(message.text()))
      report(`console: ${message.text()}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 500) report(`${response.status()} ${response.url()}`);
  });
}

interface Fixtures {
  /** Mở một cửa sổ đã đăng nhập bằng tài khoản này. Trang có lỗi JavaScript hoặc API trả 5xx → bài test đỏ. */
  as: (account: Account, locale?: Locale) => Promise<Page>;
}

export const test = base.extend<Fixtures>({
  page: async ({ page }, provide) => {
    const problems: string[] = [];
    watch(page, problems);
    await provide(page);
    expect(problems, 'trang có lỗi').toEqual([]);
  },
  as: async ({ browser, baseURL, viewport, isMobile, hasTouch, deviceScaleFactor }, provide) => {
    const problems: string[] = [];
    const opened: Awaited<ReturnType<Browser['newContext']>>[] = [];
    await provide(async (account, locale) => {
      const context = await browser.newContext({
        baseURL,
        storageState: sessionFile(account),
        viewport,
        isMobile,
        hasTouch,
        deviceScaleFactor,
      });
      if (locale) await context.addCookies([{ name: LOCALE_COOKIE, value: locale, url: baseURL! }]);
      opened.push(context);
      const page = await context.newPage();
      watch(page, problems);
      return page;
    });
    await Promise.all(opened.map((context) => context.close()));
    expect(problems, 'trang có lỗi').toEqual([]);
  },
});

export { expect };

export async function signIn(page: Page, account: Pick<Account, 'email'>, password = PASSWORD) {
  await page.goto(ROUTES.LOGIN);
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
}

const LOADING_TEXTS = Object.values(MESSAGES).map(({ common }) => common.loading);

/** Chạy trong trình duyệt, xét lại ở mỗi khung hình. Cùng điều kiện với các `expect` trong `ready`. */
function isLoaded(loadingTexts: string[]) {
  const visible = (selector: string) =>
    [...document.querySelectorAll(selector)].filter((element) =>
      element.checkVisibility({ visibilityProperty: true }),
    );
  return (
    visible('main h1').length > 0 &&
    visible('main [aria-busy=true]').length === 0 &&
    !visible('main *').some((element) => loadingTexts.includes(element.textContent?.trim() ?? ''))
  );
}

/**
 * Trang đã tải xong: có tiêu đề, không còn khối "Đang tải…". Chỉ xét phần đang hiển thị: Next.js giữ trang vừa rời đi
 * ở dạng ẩn, và khối đang tải của trang ẩn không chạy tiếp.
 */
export async function ready(page: Page) {
  // `expect` hỏi lại thưa dần (tới 1 giây một lần) nên chờ thừa ở mỗi trang; `expect` bên dưới để báo lỗi rõ khi quá giờ.
  await page.waitForFunction(isLoaded, LOADING_TEXTS, { polling: 'raf', timeout: 10_000 }).catch(() => {});
  await expect(page.getByRole('main').getByRole('heading', { level: 1 }).first()).toBeVisible();
  await expect(page.locator('main [aria-busy=true]:visible')).toHaveCount(0);
  for (const text of LOADING_TEXTS)
    await expect(page.locator('main').getByText(text, { exact: true }).filter({ visible: true })).toHaveCount(
      0,
    );
}

/** Nhấn nút đồng ý trong hộp xác nhận và chờ hộp đóng. */
export async function confirm(page: Page, name: string) {
  const dialog = page.getByRole('alertdialog').or(page.getByRole('dialog'));
  await dialog.getByRole('button', { name, exact: true }).click();
  await expect(dialog).toBeHidden();
}
