import { ROUTES } from '@/config/routes';
import { ACCOUNT } from '../support/accounts';
import { MESSAGES } from '../support/messages';
import { expect, ready, test } from '../support/test';

const { nav } = MESSAGES.vi;

test('gập nhóm vẫn hiển thị mục đang mở, tải lại trang vẫn giữ', async ({ as }) => {
  const page = await as(ACCOUNT.OWNER);
  await page.goto(ROUTES.ACCOUNTS);
  await ready(page);
  const menu = page.getByRole('navigation', { name: nav.label });
  const group = menu.getByRole('button', { name: nav.section.admin, exact: true });
  const other = menu.getByRole('link', { name: nav.item.auditLog, exact: true });

  await expect(other).toBeVisible();
  await group.click();
  await expect(group).toHaveAttribute('aria-expanded', 'false');
  await expect(other).toBeHidden();
  await expect(menu.getByRole('link', { name: nav.item.accounts, exact: true })).toBeVisible();

  await page.reload();
  await ready(page);
  await expect(other).toBeHidden();
  await group.click();
  await expect(other).toBeVisible();
});

test('ghim mục lên nhóm Đã ghim rồi bỏ ghim', async ({ as }) => {
  const page = await as(ACCOUNT.OWNER);
  await page.goto(ROUTES.ACCOUNTS);
  await ready(page);
  const menu = page.getByRole('navigation', { name: nav.label });
  const pinned = menu.getByRole('group', { name: nav.section.pinned });
  const name = nav.item.emailLog;

  await expect(pinned).toHaveCount(0);
  await menu.getByRole('link', { name, exact: true }).hover();
  await menu.getByRole('button', { name: nav.pin.replace('{item}', name), exact: true }).click();
  await expect(pinned.getByRole('link', { name, exact: true })).toBeVisible();
  await expect(menu.getByRole('link', { name, exact: true })).toHaveCount(1);

  await menu.getByRole('button', { name: nav.unpin.replace('{item}', name), exact: true }).click();
  await expect(pinned).toHaveCount(0);
});
