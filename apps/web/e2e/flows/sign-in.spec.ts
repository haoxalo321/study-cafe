import { SESSION_COOKIE } from '@cafe/shared';
import { loginUrl, ROUTES } from '@/config/routes';
import { ACCOUNT, PASSWORD } from '../support/accounts';
import { nextMail } from '../support/mail';
import { activeAccount, NEW_PASSWORD, setPassword } from '../support/new-account';
import { expect, ready, signIn, test } from '../support/test';

const OTHER_PASSWORD = 'MatKhauKhac@2';

test('sai mật khẩu thì ở lại trang đăng nhập và thấy lý do', async ({ page }) => {
  await signIn(page, ACCOUNT.STAFF, 'SaiMatKhau@1');
  await expect(page.getByRole('alert').filter({ hasText: /không đúng/ })).toBeVisible();
  await expect(page).toHaveURL(ROUTES.LOGIN);
});

test('chưa đăng nhập mà mở trang bên trong: đăng nhập xong thì về đúng trang đó', async ({ page }) => {
  const target = `${ROUTES.ACCOUNTS}?search=owner`;
  await page.goto(target);
  await expect(page).toHaveURL(loginUrl(target));
  await page.getByLabel('Email').fill(ACCOUNT.OWNER.email);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(target);
  await ready(page);
});

test('đã đăng nhập mà mở trang đăng nhập thì về trang chủ', async ({ as }) => {
  const page = await as(ACCOUNT.STAFF);
  await page.goto(ROUTES.LOGIN);
  await expect(page).toHaveURL(ROUTES.HOME);
});

test('phiên hết hạn khi đang dùng thì về trang đăng nhập', async ({ as }) => {
  const page = await as(ACCOUNT.OWNER);
  await page.goto(ROUTES.HOME);
  await ready(page);
  await page.context().clearCookies({ name: SESSION_COOKIE });
  await page.getByRole('navigation').getByRole('link', { name: 'Tài khoản', exact: true }).click();
  // Không dùng `waitForURL`: nhiều API cùng trả 401 thì web chuyển trang nhiều lần, lần bị đè làm lệnh đó báo lỗi.
  await expect(page).toHaveURL(loginUrl(ROUTES.ACCOUNTS));
});

test('nhân viên không thấy mục quản trị, mở thẳng địa chỉ thì bị từ chối', async ({ as }) => {
  const page = await as(ACCOUNT.STAFF);
  await page.goto(ROUTES.HOME);
  await ready(page);
  const menu = page.getByRole('navigation', { name: 'Menu chính' });
  await expect(menu.getByRole('link', { name: 'Trang chủ' })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Tài khoản' })).toHaveCount(0);
  for (const path of [ROUTES.ACCOUNTS, ROUTES.AUDIT_LOG, ROUTES.SECURITY_LOG]) {
    await page.goto(path);
    await expect(page.getByText('Không có quyền truy cập').first(), path).toBeVisible();
  }
});

test('quên mật khẩu: đặt lại bằng liên kết trong email, liên kết chỉ dùng được một lần', async ({
  as,
  page,
}) => {
  const account = await activeAccount(await as(ACCOUNT.OWNER), page, 'Quên mật khẩu');
  await page.goto(ROUTES.LOGIN);
  await page.getByRole('link', { name: 'Quên mật khẩu?' }).click();
  await page.waitForURL(`**${ROUTES.FORGOT_PASSWORD}`);
  // Next giữ trang đăng nhập vừa rời ở dạng ẩn.
  await page.getByLabel('Email').filter({ visible: true }).fill(account.email);
  await page.getByRole('button', { name: 'Lấy lại mật khẩu' }).click();
  await expect(page.getByText(/Nếu địa chỉ này đã có tài khoản/)).toBeVisible();

  const { link } = await nextMail(account.email, 2);
  await setPassword(page, link!, OTHER_PASSWORD);
  await signIn(page, account, OTHER_PASSWORD);
  await expect(page).toHaveURL(ROUTES.HOME);

  await page.context().clearCookies();
  await page.goto(ROUTES.LOGIN);
  await page.goto(link!);
  await expect(page.getByText(/Liên kết đã hết hạn hoặc đã được sử dụng/)).toBeVisible();
});

test('đổi mật khẩu: thiết bị khác bị đăng xuất, thiết bị đang dùng thì không', async ({
  as,
  page,
  browser,
  baseURL,
}) => {
  const account = await activeAccount(await as(ACCOUNT.OWNER), page, 'Đổi mật khẩu');
  const otherDevice = await browser.newContext({ baseURL });
  const other = await otherDevice.newPage();
  for (const device of [page, other]) {
    await signIn(device, account, NEW_PASSWORD);
    await expect(device).toHaveURL(ROUTES.HOME);
  }

  await page.goto(ROUTES.ACCOUNT);
  await page.getByLabel('Mật khẩu hiện tại', { exact: true }).fill(NEW_PASSWORD);
  await page.getByLabel('Mật khẩu mới', { exact: true }).fill(OTHER_PASSWORD);
  await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click();
  await expect(page.getByText('Đã đổi mật khẩu')).toBeVisible();

  await page.reload();
  await ready(page);
  await other.goto(ROUTES.ACCOUNT);
  await other.waitForURL(`**${ROUTES.LOGIN}**`);
  await otherDevice.close();
});
