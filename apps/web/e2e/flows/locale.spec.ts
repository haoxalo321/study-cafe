import type { Page } from '@playwright/test';
import { ROUTES } from '@/config/routes';
import { ACCOUNT } from '../support/accounts';
import { nextMail } from '../support/mail';
import { activeAccount, NEW_PASSWORD } from '../support/new-account';
import { expect, ready, test } from '../support/test';

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true });

async function choose(page: Page, language: string) {
  const option = page.getByRole('menuitem', { name: language, exact: true });
  // Khung "Đang tải…" cũng có nút này: nhấn đúng lúc nội dung thật thay vào thì menu đóng, nhấn lại.
  await expect(async () => {
    if (!(await option.isVisible())) await page.getByRole('button', { name: /^(Ngôn ngữ|Language)/ }).click();
    await expect(option).toBeVisible({ timeout: 1000 });
  }).toPass();
  await option.click();
}

test('chưa chọn gì thì trang bằng tiếng Việt, kể cả khi trình duyệt dùng tiếng Anh', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ baseURL, locale: 'en-US' });
  const page = await context.newPage();
  await page.goto(ROUTES.LOGIN);
  await expect(heading(page, 'Đăng nhập')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await context.close();
});

test('chọn tiếng Anh: câu báo lỗi, email cũng bằng tiếng Anh, thiết bị khác nhận theo tài khoản', async ({
  as,
  page,
  browser,
  baseURL,
}) => {
  const account = await activeAccount(await as(ACCOUNT.OWNER), page, 'Tiếng Anh');
  await page.goto(ROUTES.LOGIN);
  await choose(page, 'English');
  await expect(heading(page, 'Sign in')).toBeVisible();
  await expect(page).toHaveURL(ROUTES.LOGIN);

  // Next giữ trang tiếng Việt vừa rời ở dạng ẩn.
  const email = page.getByLabel('Email', { exact: true }).filter({ visible: true });
  const signInEnglish = async (password: string) => {
    await email.fill(account.email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
  };
  await signInEnglish('SaiMatKhau@1');
  await expect(page.getByRole('alert').filter({ hasText: /incorrect|not correct/i })).toBeVisible();
  await signInEnglish(NEW_PASSWORD);
  await expect(page).toHaveURL(ROUTES.HOME);
  await ready(page);

  const otherDevice = await browser.newContext({ baseURL });
  const other = await otherDevice.newPage();
  await other.goto(ROUTES.LOGIN);
  await other.getByLabel('Email').fill(account.email);
  await other.getByLabel('Mật khẩu', { exact: true }).fill(NEW_PASSWORD);
  await other.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(other).toHaveURL(ROUTES.HOME);
  await expect(other.locator('html')).toHaveAttribute('lang', 'en');
  await other.goto(ROUTES.ACCOUNT);
  await expect(heading(other, 'My account')).toBeVisible();
  await otherDevice.close();

  await page.context().clearCookies();
  await page.goto(ROUTES.FORGOT_PASSWORD);
  await page.getByLabel('Email').fill(account.email);
  await page.getByRole('button', { name: 'Lấy lại mật khẩu' }).click();
  expect((await nextMail(account.email, 2)).html).toContain('lang="en"');
});
