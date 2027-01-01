import { ROUTES } from '@/config/routes';
import { ACCOUNT, sessionFile } from './support/accounts';
import { expect, ready, signIn, test } from './support/test';

for (const account of Object.values(ACCOUNT))
  test(`${account.label} đăng nhập và vào trang chủ`, async ({ page }) => {
    await signIn(page, account);
    await page.waitForURL((url) => url.pathname === ROUTES.HOME);
    await ready(page);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(account.fullName);
    await page.context().storageState({ path: sessionFile(account) });
  });
