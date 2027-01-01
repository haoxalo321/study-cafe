import { type Locale, LOCALES } from '@cafe/shared';
import type { Page } from '@playwright/test';
import { ROUTES } from '@/config/routes';
import { ACCOUNT } from './support/accounts';
import { MESSAGES } from './support/messages';
import { expect, ready, test } from './support/test';

/** Nút, link, ô nhập không có tên thì người dùng trình đọc màn hình không biết để làm gì. */
const namelessControls = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('main button, main a[href]')]
      .filter((e) => e.offsetParent && !e.closest('[aria-hidden=true]'))
      .filter((e) => {
        const labelled = e.getAttribute('aria-labelledby');
        return !(
          e.innerText.trim() ||
          e.textContent?.trim() ||
          e.getAttribute('aria-label') ||
          e.title ||
          labelled ||
          e.querySelector('img[alt]:not([alt=""])')
        );
      })
      .map((e) => e.outerHTML.slice(0, 160)),
  );

const extraWidth = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/**
 * Chạy trong trình duyệt: GET đã gọi một lần thì lần sau trả ngay. API nhanh hơn lúc React gắn thân trang là lúc lộ lỗi
 * "HTML của máy chủ khác lần dựng đầu" (React #418, xem `use-hydration-safe-query.ts`); mạng thật chỉ thỉnh thoảng mới gặp.
 */
function answerRepeatedReadsAtOnce() {
  const real = window.fetch;
  window.fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    if ((init?.method ?? 'GET') !== 'GET' || !url.includes('/api/v1/')) return real(input, init);
    const key = `ui-test:${url}`;
    const known = sessionStorage.getItem(key);
    if (known) return new Response(known, { headers: { 'content-type': 'application/json' } });
    const response = await real(input, init);
    if (response.ok && response.headers.get('content-type')?.includes('json'))
      sessionStorage.setItem(key, await response.clone().text());
    return response;
  };
}

/**
 * Chạy trong trình duyệt: bỏ các lượt Next.js tải trước trang của link đang hiện (khoảng 12 lượt mỗi trang). Bài này mở trang
 * bằng địa chỉ nên không dùng tới, mà chúng chiếm khoảng 1/4 thời gian trên máy CI. Không chặn bằng `page.route`: nó tắt bộ
 * nhớ đệm của Chrome nên chậm hơn cả không chặn. Các bài trong `flows/` vẫn tải trước như người dùng thật.
 */
function skipPrefetch() {
  const real = window.fetch;
  window.fetch = async (input, init) =>
    new Headers(init?.headers).has('next-router-prefetch')
      ? new Response('', { status: 404 })
      : real(input, init);
}

/** Các cỡ cửa sổ laptop hay gặp: bảng phải vừa thẻ, không bị cắt cột cuối. */
const LAPTOP_WIDTHS = [1024, 1180, 1280, 1440];

/** Bảng rộng hơn thẻ chứa nó. Bảng cố ý cuộn ngang (chấm công theo ngày) có `data-scroll-x`. */
const clippedTables = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('main [data-slot=table-container]')]
      .filter((e) => e.offsetParent && !e.closest('[data-scroll-x]') && e.scrollWidth - e.clientWidth > 1)
      .map((e) => `${e.innerText.slice(0, 60).replace(/\s+/g, ' ')} (+${e.scrollWidth - e.clientWidth}px)`),
  );

async function checkTables(page: Page, path: string) {
  const size = page.viewportSize()!;
  for (const width of LAPTOP_WIDTHS) {
    await page.setViewportSize({ width, height: size.height });
    expect.soft(await clippedTables(page), `${path} ở ${width}px có bảng bị cắt cột`).toEqual([]);
  }
  await page.setViewportSize(size);
}

async function check(page: Page, path: string, { common }: Messages) {
  await page.goto(path);
  await ready(page);
  expect.soft(await extraWidth(page), `${path} bị tràn ngang`).toBeLessThanOrEqual(0);
  expect.soft(await namelessControls(page), `${path} có nút không có tên`).toEqual([]);
  await expect
    .soft(page.getByRole('navigation', { name: common.breadcrumb }), `${path} không có đường dẫn trang`)
    .toBeVisible();
}

type Messages = (typeof MESSAGES)[Locale];

/** Đường dẫn các mục trong menu (điện thoại: menu nằm trong ngăn kéo). */
async function menuPaths(page: Page, { nav }: Messages): Promise<string[]> {
  const opener = page.getByRole('button', { name: nav.open });
  if (await opener.isVisible()) await opener.click();
  const menu = page.getByRole('navigation', { name: nav.label }).filter({ visible: true });
  const links = menu.getByRole('link');
  await expect(links.first()).toBeVisible();
  // Mở các nhóm đang gập để thấy đủ mục.
  const closed = menu.getByRole('button', { expanded: false });
  while (await closed.count()) await closed.first().click();
  return links.evaluateAll((items) => items.map((a) => new URL((a as HTMLAnchorElement).href).pathname));
}

/** Mục đang sáng trên menu. */
const openItem = (page: Page, { nav }: Messages) =>
  page
    .getByRole('navigation', { name: nav.label })
    .filter({ visible: true })
    .locator('[aria-current="page"]');

/** Link tới trang chi tiết của dòng đầu tiên trong bảng / danh sách. */
const firstDetail = (page: Page, list: string) =>
  page.evaluate(
    (prefix) =>
      [...document.querySelectorAll<HTMLAnchorElement>('main a[href]')]
        .map((a) => new URL(a.href).pathname)
        .find((path) => path.startsWith(`${prefix}/`) && /[0-9a-f]{8}-[0-9a-f]{4}/.test(path)),
    list,
  );

const CASES = Object.values(ACCOUNT).flatMap((account) =>
  LOCALES.map((locale) => ({ account, locale, messages: MESSAGES[locale] })),
);

for (const { account, locale, messages } of CASES)
  test(`${account.label} (${locale}): mở được mọi trang trong menu và trang chi tiết đầu tiên`, async ({
    as,
    isMobile,
  }) => {
    const page = await as(account, locale);
    await page.addInitScript(skipPrefetch);
    if (!isMobile) await page.addInitScript(answerRepeatedReadsAtOnce);
    await page.goto(ROUTES.HOME);
    await ready(page);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    const paths = await menuPaths(page, messages);
    expect(paths).toContain(ROUTES.HOME);
    for (const path of paths) {
      await check(page, path, messages);
      const detail = path === ROUTES.HOME ? undefined : await firstDetail(page, path);
      if (!isMobile) {
        await checkTables(page, path);
        await expect
          .soft(openItem(page, messages), `${path} làm sáng sai mục menu`)
          .toHaveAttribute('href', path);
        await page.reload();
        await ready(page);
      }
      if (!detail) continue;
      await check(page, detail, messages);
      if (isMobile) continue;
      await checkTables(page, detail);
      await expect
        .soft(openItem(page, messages), `${detail} làm sáng sai mục menu`)
        .toHaveAttribute('href', path);
    }
    // Mở từ menu tài khoản, không có trên menu chính.
    await check(page, ROUTES.ACCOUNT, messages);
  });
