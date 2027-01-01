import type { Page } from '@playwright/test';
import { ROUTES } from '../../src/config/routes';
import { ACCOUNT } from '../support/accounts';
import { confirm, expect, ready, test } from '../support/test';

const message = (page: Page) => page.getByLabel('Tin xác nhận');
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true });
const question = (page: Page) => page.getByRole('alertdialog', { name: 'Bỏ thay đổi chưa lưu?' });
const back = (page: Page) => page.getByRole('main').getByText('Quay lại', { exact: true });

async function typeBooking(page: Page) {
  await page.goto(ROUTES.BOOKINGS);
  await ready(page);
  await page.getByRole('button', { name: 'Giữ chỗ', exact: true }).click();
  await message(page).fill('đang nhập dở');
}

test('rời trang khi đang nhập dở: hỏi bằng hộp thoại của ứng dụng, ở lại thì còn nguyên nội dung', async ({
  as,
}) => {
  const page = await as(ACCOUNT.OWNER);
  // Hộp của trình duyệt chỉ được xuất hiện khi đóng thẻ hoặc tải lại.
  const browserDialogs: string[] = [];
  page.on('dialog', (dialog) => {
    browserDialogs.push(dialog.type());
    void dialog.accept();
  });
  await typeBooking(page);

  const ways: [string, () => Promise<unknown>][] = [
    ['menu', () => page.getByRole('link', { name: 'Sơ đồ quán' }).click()],
    ['nút lùi của trình duyệt', () => page.goBack()],
    ['nút Quay lại', () => back(page).click()],
    ['nút Hủy', () => page.getByRole('button', { name: 'Hủy', exact: true }).click()],
  ];
  for (const [way, leave] of ways)
    await test.step(way, async () => {
      await leave();
      await expect(question(page)).toBeVisible();
      await page.getByRole('button', { name: 'Tiếp tục nhập' }).click();
      await expect(question(page)).toBeHidden();
      await expect(message(page)).toHaveValue('đang nhập dở');
      await expect(title(page, 'Giữ chỗ mới')).toBeVisible();
    });

  await page.getByRole('link', { name: 'Sơ đồ quán' }).click();
  await confirm(page, 'Bỏ thay đổi');
  await expect(title(page, 'Sơ đồ quán')).toBeVisible();
  expect(browserDialogs).toEqual([]);
});

test('đồng ý bỏ thay đổi khi nhấn nút lùi: về danh sách', async ({ as }) => {
  const page = await as(ACCOUNT.OWNER);
  await typeBooking(page);
  await page.goBack();
  await confirm(page, 'Bỏ thay đổi');
  await expect(title(page, 'Giữ chỗ')).toBeVisible();
  await expect(page).toHaveURL(ROUTES.BOOKINGS);
});

test('điện thoại: đồng ý bỏ thay đổi khi chọn mục trong menu thì chuyển trang', async ({ as }) => {
  const page = await as(ACCOUNT.OWNER);
  await page.setViewportSize({ width: 375, height: 812 });
  await typeBooking(page);
  await page.getByRole('button', { name: 'Mở menu' }).click();
  await page.getByRole('link', { name: 'Bảng giá' }).click();
  // Ngăn menu khép lại cùng lúc nên chỉ xét hộp hỏi.
  await question(page).getByRole('button', { name: 'Bỏ thay đổi' }).click();
  await expect(title(page, 'Bảng giá')).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('đổi ngôn ngữ khi đang nhập dở: hỏi lại, ở lại thì không đổi', async ({ as }) => {
  const page = await as(ACCOUNT.OWNER);
  await typeBooking(page);
  await page.getByRole('button', { name: /Chủ quán/ }).click();
  await page.getByRole('menuitemradio', { name: 'English' }).click();
  await expect(question(page)).toContainText('đổi ngôn ngữ');
  await page.getByRole('button', { name: 'Tiếp tục nhập' }).click();
  await expect(message(page)).toHaveValue('đang nhập dở');
  // Trang vẫn nhận thao tác sau khi menu và hộp thoại cùng đóng.
  await page.getByRole('tab', { name: 'Nhập thủ công' }).click();
  await expect(page.getByLabel('Tên khách')).toBeVisible();
});

test('màn hình con: có đường dẫn trang, tải lại vẫn đúng, Quay lại về trang cha', async ({ as }) => {
  const page = await as(ACCOUNT.OWNER);
  await page.goto(ROUTES.FLOOR_PLAN);
  await ready(page);
  await page.getByRole('button', { name: 'Chỉnh sửa sơ đồ' }).click();
  const trail = page.getByRole('navigation', { name: 'Đường dẫn trang' });
  await expect(trail.getByRole('listitem')).toHaveText(['Trang chủ', 'Sơ đồ quán', 'Chỉnh sửa sơ đồ']);

  await page.reload();
  await expect(title(page, 'Chỉnh sửa sơ đồ')).toBeVisible();
  await back(page).click();
  await expect(title(page, 'Sơ đồ quán')).toBeVisible();

  await page.goto(ROUTES.HOME);
  await ready(page);
  // Trang chủ: vẫn có đường dẫn, không có trang cha nên nút mờ đi.
  await expect(trail.getByRole('listitem')).toHaveText(['Trang chủ']);
  await expect(page.getByRole('button', { name: 'Quay lại' })).toBeDisabled();
  await page.goto(ROUTES.BOOKINGS);
  await ready(page);
  await expect(trail.getByRole('listitem')).toHaveText(['Trang chủ', 'Giữ chỗ']);
  await page.getByRole('button', { name: 'Giữ chỗ', exact: true }).click();
  await expect(trail.getByRole('listitem')).toHaveText(['Trang chủ', 'Giữ chỗ', 'Giữ chỗ mới']);
  await page.goBack();
  await expect(title(page, 'Giữ chỗ')).toBeVisible();
});
