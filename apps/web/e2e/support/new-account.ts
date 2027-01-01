import type { Page } from '@playwright/test';
import { ROUTES } from '@/config/routes';
import { nextMail } from './mail';
import { expect, ready } from './test';

export interface NewAccount {
  email: string;
  fullName: string;
}

export const NEW_PASSWORD = 'MatKhauMoi@1';

let created = 0;
/** Tên và email không trùng giữa các bài chạy cùng lúc. */
export function newAccount(name: string): NewAccount {
  const id = `${process.env.TEST_PARALLEL_INDEX}-${Date.now()}-${++created}`;
  return { email: `ui-${id}@cafe.local`, fullName: `${name} ${id}` };
}

export async function addAccount(owner: Page, { email, fullName }: NewAccount) {
  await owner.goto(ROUTES.ACCOUNTS);
  await ready(owner);
  await owner.getByRole('button', { name: 'Thêm tài khoản', exact: true }).click();
  const dialog = owner.getByRole('dialog');
  await dialog.getByLabel('Họ tên').fill(fullName);
  await dialog.getByLabel('Email').fill(email);
  await dialog.getByRole('button', { name: 'Thêm tài khoản', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(owner.getByText('Đã thêm tài khoản và gửi email mời')).toBeVisible();
}

export async function setPassword(page: Page, link: string, password = NEW_PASSWORD) {
  await page.goto(link);
  await page.getByLabel('Mật khẩu mới', { exact: true }).fill(password);
  await page.getByLabel('Nhập lại mật khẩu', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Đặt mật khẩu' }).click();
  await page.waitForURL(`**${ROUTES.LOGIN}`);
}

/** Chủ quán thêm tài khoản, người được mời đặt mật khẩu từ liên kết trong email. */
export async function activeAccount(owner: Page, page: Page, name: string): Promise<NewAccount> {
  const account = newAccount(name);
  await addAccount(owner, account);
  await setPassword(page, (await nextMail(account.email)).link!);
  return account;
}

/** Chọn một thao tác ở dòng của tài khoản này trong danh sách. */
export async function actOn(owner: Page, { email, fullName }: NewAccount, action: string) {
  await owner.goto(ROUTES.ACCOUNTS);
  await ready(owner);
  await owner.getByPlaceholder('Tìm theo tên, email').fill(email);
  await owner.getByRole('button', { name: `Thao tác với ${fullName}` }).click();
  await owner.getByRole('menuitem', { name: action, exact: true }).click();
}
