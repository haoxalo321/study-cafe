import type { Page } from '@playwright/test';
import { API_ROUTES, apiUrl } from '@cafe/shared';
import { ROUTES } from '@/config/routes';
import { ACCOUNT } from '../support/accounts';
import { nextMail } from '../support/mail';
import { addAccount, type NewAccount, newAccount, setPassword } from '../support/new-account';
import { expect, ready, test } from '../support/test';

/** Mở nhật ký email, tìm người này. Trả về các dòng của người đó, mới nhất trước. */
async function openLog(owner: Page, { email }: NewAccount) {
  await owner.goto(ROUTES.EMAIL_LOG);
  await ready(owner);
  await owner.getByPlaceholder('Tìm theo tên, email').fill(email);
  const rows = owner.getByRole('row').filter({ hasText: email });
  await expect(rows.first()).toBeVisible();
  return rows;
}

const resendButton = (owner: Page, { fullName }: NewAccount) =>
  owner.getByRole('button', { name: `Gửi lại email cho ${fullName}` });

test('gửi lại email mời từ nhật ký: thêm dòng mới, chỉ liên kết mới dùng được', async ({ as, page }) => {
  const owner = await as(ACCOUNT.OWNER);
  const account = newAccount('Nhật ký email');
  await addAccount(owner, account);
  const first = await nextMail(account.email);

  const rows = await openLog(owner, account);
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Mời đặt mật khẩu');
  await expect(rows.first()).toContainText('Đã gửi');
  await resendButton(owner, account).click();
  await expect(owner.getByText(`Đã gửi lại email đến ${account.email}`)).toBeVisible();
  const second = await nextMail(account.email, 2);

  await expect(rows).toHaveCount(2);
  await expect(resendButton(owner, account)).toHaveCount(1);
  await expect(rows.first().getByRole('button')).toBeVisible();

  await page.goto(first.link!);
  await expect(page.getByText(/Liên kết đã hết hạn hoặc đã được sử dụng/)).toBeVisible();
  await page.goto(ROUTES.LOGIN);
  await setPassword(page, second.link!);

  // Đã đặt mật khẩu thì không còn gì để gửi lại.
  await expect(await openLog(owner, account)).toHaveCount(2);
  await expect(resendButton(owner, account)).toHaveCount(0);
});

test('gửi lại khi danh sách còn đang tải thì vẫn thấy dòng mới', async ({ as }) => {
  const owner = await as(ACCOUNT.OWNER);
  const account = newAccount('Gửi lại sớm');
  await addAccount(owner, account);
  await owner.goto(ROUTES.EMAIL_LOG);
  await ready(owner);

  // Lượt tìm đầu đọc dữ liệu trước khi gửi lại, nhưng chỉ trả về sau khi đã gửi xong.
  let release = () => {};
  const resent = new Promise<void>((resolve) => (release = resolve));
  await owner.route(
    (url) => url.pathname === apiUrl(API_ROUTES.EMAIL_LOGS) && url.searchParams.has('search'),
    async (route) => {
      const response = await route.fetch();
      await resent;
      await route.fulfill({ response }).catch(() => {}); // lượt này có thể đã bị trang hủy
    },
    { times: 1 },
  );
  const searched = owner.waitForRequest((request) => request.url().includes('search='));
  await owner.getByPlaceholder('Tìm theo tên, email').fill(account.email);
  await searched;
  const answered = owner.waitForResponse((response) => response.request().method() === 'POST');
  await resendButton(owner, account).click();
  await answered;
  release();
  await expect(owner.getByText(`Đã gửi lại email đến ${account.email}`)).toBeVisible();
  await expect(owner.getByRole('row').filter({ hasText: account.email })).toHaveCount(2);
});

test('gửi lại mà máy chủ email lỗi thì báo chưa gửi được', async ({ as }) => {
  const owner = await as(ACCOUNT.OWNER);
  const account = newAccount('Gửi lại lỗi');
  await addAccount(owner, account);
  await openLog(owner, account);
  await owner.route(`**${apiUrl(API_ROUTES.EMAIL_LOG_RESEND, { id: '*' }).replace('%2A', '*')}`, (route) =>
    route.fulfill({ json: { data: { sent: false } } }),
  );
  await resendButton(owner, account).click();
  await expect(owner.getByText('Chưa gửi được email. Vui lòng thử lại sau.')).toBeVisible();
});

test('nhân viên không mở được nhật ký email', async ({ as }) => {
  const staff = await as(ACCOUNT.STAFF);
  await staff.goto(ROUTES.EMAIL_LOG);
  await expect(staff.getByRole('navigation').getByText('Nhật ký email')).toHaveCount(0);
  await expect(staff.getByPlaceholder('Tìm theo tên, email')).toHaveCount(0);
  await expect(staff.getByRole('main').getByRole('heading').first()).toBeVisible();
});
