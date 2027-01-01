import { ROUTES } from '@/config/routes';
import { ACCOUNT } from '../support/accounts';
import { nextMail } from '../support/mail';
import {
  activeAccount,
  actOn,
  addAccount,
  NEW_PASSWORD,
  newAccount,
  setPassword,
} from '../support/new-account';
import { confirm, expect, ready, signIn, test } from '../support/test';

test('thêm nhân viên: nhận email mời, đặt mật khẩu rồi đăng nhập được', async ({ as, page }) => {
  const account = await activeAccount(await as(ACCOUNT.OWNER), page, 'Nhân viên mới');
  await signIn(page, account, NEW_PASSWORD);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(account.fullName);
});

test('gửi lại lời mời thì liên kết cũ hết tác dụng', async ({ as, page }) => {
  const owner = await as(ACCOUNT.OWNER);
  const account = newAccount('Mời lại');
  await addAccount(owner, account);
  const first = await nextMail(account.email);
  await actOn(owner, account, 'Gửi lại lời mời');
  await expect(owner.getByText('Đã gửi lại email mời')).toBeVisible();
  const second = await nextMail(account.email, 2);

  await page.goto(first.link!);
  await expect(page.getByText(/Liên kết đã hết hạn hoặc đã được sử dụng/)).toBeVisible();
  await page.goto(ROUTES.LOGIN);
  await setPassword(page, second.link!);
});

test('khóa tài khoản: người đang dùng bị đăng xuất, mở khóa thì đăng nhập lại được', async ({ as, page }) => {
  const owner = await as(ACCOUNT.OWNER);
  const account = await activeAccount(owner, page, 'Bị khóa');
  await signIn(page, account, NEW_PASSWORD);
  await expect(page).toHaveURL(ROUTES.HOME);

  await actOn(owner, account, 'Khóa tài khoản…');
  await confirm(owner, 'Khóa tài khoản');
  await expect(owner.getByText('Đã khóa tài khoản')).toBeVisible();
  await page.goto(ROUTES.ACCOUNT);
  await page.waitForURL(`**${ROUTES.LOGIN}**`);
  await signIn(page, account, NEW_PASSWORD);
  await expect(page.getByRole('alert').first()).toBeVisible();

  await actOn(owner, account, 'Mở khóa tài khoản…');
  await confirm(owner, 'Mở khóa tài khoản');
  await expect(owner.getByText('Đã mở khóa tài khoản')).toBeVisible();
  await signIn(page, account, NEW_PASSWORD);
  await expect(page).toHaveURL(ROUTES.HOME);
});

test('sửa họ tên: danh sách đổi theo, nhật ký ghi đúng người sửa', async ({ as }) => {
  const owner = await as(ACCOUNT.OWNER);
  const account = newAccount('Sửa tên');
  await addAccount(owner, account);
  await actOn(owner, account, 'Sửa');
  const dialog = owner.getByRole('dialog');
  const renamed = `${account.fullName} đã sửa`;
  await dialog.getByLabel('Họ tên').fill(renamed);
  await dialog.getByRole('button', { name: 'Lưu' }).click();
  await expect(owner.getByText('Đã lưu tài khoản')).toBeVisible();
  await expect(owner.getByRole('table').getByText(renamed)).toBeVisible();

  await owner.goto(ROUTES.AUDIT_LOG);
  await ready(owner);
  const row = owner.getByRole('row').filter({ hasText: renamed }).filter({ hasText: 'Đã sửa' });
  await expect(row.first()).toContainText(ACCOUNT.OWNER.fullName);

  const added = owner.getByRole('row').filter({ hasText: account.email.split('@')[0]!.slice(3) });
  await added.filter({ hasText: 'Đã thêm' }).first().click();
  await expect(owner.getByText('Thông tin đã thêm')).toBeVisible();
  // Giá trị có sẵn hiển thị bằng nhãn, không hiển thị mã `STAFF`, `INVITED`.
  await expect(owner.getByRole('main').getByText('Nhân viên', { exact: true })).toBeVisible();
  await expect(owner.getByRole('main').getByText('Chờ đặt mật khẩu', { exact: true })).toBeVisible();
});

test('đóng hộp thoại khi đang nhập dở thì hỏi lại', async ({ as }) => {
  const owner = await as(ACCOUNT.OWNER);
  await owner.goto(ROUTES.ACCOUNTS);
  await ready(owner);
  await owner.getByRole('button', { name: 'Thêm tài khoản', exact: true }).click();
  await owner.getByRole('dialog').getByLabel('Họ tên').fill('Nhập dở');
  await owner.keyboard.press('Escape');
  await expect(owner.getByText('Bỏ thay đổi chưa lưu?')).toBeVisible();
  await owner.getByRole('button', { name: 'Tiếp tục nhập' }).click();
  await expect(owner.getByRole('dialog').getByLabel('Họ tên')).toHaveValue('Nhập dở');
});

test('đăng nhập sai được ghi vào nhật ký bảo mật', async ({ as, page }) => {
  const owner = await as(ACCOUNT.OWNER);
  const account = await activeAccount(owner, page, 'Sai mật khẩu');
  await signIn(page, account, 'SaiMatKhau@1');
  await expect(page.getByRole('alert').filter({ hasText: /không đúng/ })).toBeVisible();
  await owner.goto(ROUTES.SECURITY_LOG);
  await ready(owner);
  await expect(owner.getByRole('row').filter({ hasText: account.email }).first()).toBeVisible();
});
