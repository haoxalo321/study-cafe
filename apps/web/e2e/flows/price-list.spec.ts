import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import { ROUTES } from '@/config/routes';
import { API_ROUTES, type ApiRoute, type ExtraItemRow } from '@cafe/shared';
import { ACCOUNT } from '../support/accounts';
import { confirm, expect, ready, test } from '../support/test';

const unique = (name: string) => `${name} ${randomUUID().slice(0, 8)}`;
const rowOf = (page: Page, name: string) => page.getByRole('row').filter({ hasText: name });

/** Sửa danh sách ngay trong câu trả lời của API, không đụng database mà các bài khác đang dùng. */
const changeList = (page: Page, list: ApiRoute, change: (rows: ExtraItemRow[]) => ExtraItemRow[]) =>
  page.route(`**/${list}`, async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    const response = await route.fetch();
    const body = (await response.json()) as { data: ExtraItemRow[] };
    await route.fulfill({ response, json: { ...body, data: change(body.data) } });
  });

/** Chỉ hiện mục của bài này: mục của bài khác có thể đẩy nó sang trang sau. */
const showOnly = (page: Page, list: ApiRoute, name: string) =>
  changeList(page, list, (rows) => rows.filter((row) => row.name === name));

async function open(page: Page) {
  await page.goto(ROUTES.PRICE_LIST);
  await ready(page);
}

async function addItem(page: Page, name: string, price: string) {
  await page.getByRole('button', { name: 'Thêm món' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Tên món').fill(name);
  await dialog.getByLabel('Giá').pressSequentially(price);
  await dialog.getByRole('button', { name: 'Lưu' }).click();
  await expect(dialog).toBeHidden();
}

async function act(page: Page, name: string, action: string) {
  await page.getByRole('button', { name: `Thao tác với ${name}`, exact: true }).click();
  await page.getByRole('menuitem', { name: action, exact: true }).click();
}

test('thêm món, đổi giá: danh sách đổi theo, nhật ký có giá cũ và giá mới', async ({ as }) => {
  const owner = await as(ACCOUNT.OWNER);
  const name = unique('Bánh mì');
  await showOnly(owner, API_ROUTES.EXTRA_ITEMS, name);
  await open(owner);
  await addItem(owner, name, '15000');
  await expect(rowOf(owner, name)).toContainText(/15\.000\s₫/);

  await act(owner, name, 'Sửa');
  const dialog = owner.getByRole('dialog');
  const price = dialog.getByLabel('Giá');
  await expect(price).toHaveValue('15.000');
  await price.fill('18000');
  await expect(price).toHaveValue('18.000');
  await dialog.getByRole('button', { name: 'Lưu' }).click();
  await expect(rowOf(owner, name)).toContainText(/18\.000\s₫/);

  await owner.goto(ROUTES.AUDIT_LOG);
  await ready(owner);
  await rowOf(owner, name).filter({ hasText: 'Đã sửa' }).click();
  const change = owner.getByRole('main');
  await expect(change).toContainText(/15\.?000/);
  await expect(change).toContainText(/18\.?000/);
});

test('ô giá: xóa giữa số vẫn đúng chỗ, bỏ trống thì báo phải nhập', async ({ as }) => {
  const owner = await as(ACCOUNT.OWNER);
  await open(owner);
  await owner.getByRole('button', { name: 'Thêm món' }).click();
  const dialog = owner.getByRole('dialog');
  const price = dialog.getByLabel('Giá');
  await price.pressSequentially('1234567');
  await expect(price).toHaveValue('1.234.567');
  for (let i = 0; i < 4; i++) await price.press('ArrowLeft');
  await price.press('Backspace');
  await expect(price).toHaveValue('123.567');
  await price.press('Backspace');
  await expect(price).toHaveValue('12.567');
  await price.fill('');
  await dialog.getByRole('button', { name: 'Lưu' }).click();
  await expect(dialog.getByText('Vui lòng nhập thông tin này')).toHaveCount(2);
});

test('trùng tên thì báo ngay ở ô tên, giữ nguyên nội dung đang nhập', async ({ as }) => {
  const owner = await as(ACCOUNT.OWNER);
  const name = unique('Kẹo');
  await open(owner);
  await addItem(owner, name, '5000');
  await owner.getByRole('button', { name: 'Thêm món' }).click();
  const dialog = owner.getByRole('dialog');
  await dialog.getByLabel('Tên món').fill(name.toUpperCase());
  await dialog.getByLabel('Giá').fill('6000');
  await dialog.getByRole('button', { name: 'Lưu' }).click();
  await expect(dialog.getByText('Tên này đã có trong danh sách')).toBeVisible();
  await expect(dialog.getByLabel('Giá')).toHaveValue('6.000');
});

test('thêm combo giờ rồi ngừng bán: nhân viên không thấy, bán lại thì thấy', async ({ as }) => {
  const [owner, staff] = [await as(ACCOUNT.OWNER), await as(ACCOUNT.STAFF)];
  const name = unique('Combo');
  for (const page of [owner, staff]) await showOnly(page, API_ROUTES.TICKET_TYPES, name);
  await open(owner);
  await owner.getByRole('button', { name: 'Thêm combo' }).click();
  const dialog = owner.getByRole('dialog');
  await dialog.getByLabel('Tên combo').fill(name);
  await dialog.getByLabel('Giá').fill('40000');
  await dialog.getByLabel('Mô tả').fill('Nước tự chọn');
  await dialog.getByRole('button', { name: 'Lưu' }).click();
  await expect(rowOf(owner, name)).toContainText('4 giờ');

  await open(staff);
  await expect(rowOf(staff, name)).toContainText('Nước tự chọn');
  await expect(staff.getByRole('button', { name: /^(Thêm|Thao tác)/ })).toHaveCount(0);

  await act(owner, name, 'Ngừng bán…');
  await confirm(owner, 'Ngừng bán');
  await expect(rowOf(owner, name)).toContainText('Ngừng bán');
  await open(staff);
  await expect(rowOf(staff, name)).toHaveCount(0);

  await act(owner, name, 'Bán lại');
  await expect(rowOf(owner, name)).toContainText('Đang bán');
  await open(staff);
  await expect(rowOf(staff, name)).toBeVisible();
});

test('hai chủ quán cùng sửa: người lưu sau được báo và không ghi đè', async ({ as }) => {
  const [first, second] = [await as(ACCOUNT.OWNER), await as(ACCOUNT.OWNER)];
  const name = unique('Nước suối');
  for (const page of [first, second]) await showOnly(page, API_ROUTES.EXTRA_ITEMS, name);
  await open(first);
  await addItem(first, name, '10000');
  await open(second);
  await act(second, name, 'Sửa');
  await act(first, name, 'Sửa');
  for (const [page, price] of [
    [first, '12000'],
    [second, '9000'],
  ] as const) {
    await page.getByRole('dialog').getByLabel('Giá').fill(price);
    await page.getByRole('dialog').getByRole('button', { name: 'Lưu' }).click();
    if (page === first) await expect(page.getByRole('dialog')).toBeHidden();
  }
  await second.getByRole('dialog').getByRole('button', { name: 'Tải lại' }).click();
  await expect(second.getByRole('dialog').getByLabel('Giá')).toHaveValue('12.000');
});

test('đồ bán thêm dài hơn một trang: tìm không dấu, thấy cả món ở trang sau', async ({ as }) => {
  const staff = await as(ACCOUNT.STAFF);
  await changeList(staff, API_ROUTES.EXTRA_ITEMS, ([sample]) => [
    { ...sample!, name: 'Bánh cua' },
    ...Array.from({ length: 30 }, (_, i) => ({ ...sample!, id: randomUUID(), name: `Thử ${i}` })),
    { ...sample!, id: randomUUID(), name: 'Xôi gấc đậu xanh' },
  ]);
  await open(staff);
  await expect(rowOf(staff, 'Xôi gấc')).toHaveCount(0);

  const search = staff.getByPlaceholder('Tìm theo tên món');
  await search.fill('xoi GAC');
  await expect(rowOf(staff, 'Xôi gấc đậu xanh')).toBeVisible();
  await expect(rowOf(staff, 'Thử')).toHaveCount(0);
  await expect(staff.getByText('Combo 1', { exact: true })).toBeVisible();

  await search.fill('không có món này');
  await expect(staff.getByText('Không có kết quả phù hợp')).toBeVisible();
  await staff.getByRole('button', { name: 'Xóa từ khóa' }).click();
  await expect(rowOf(staff, 'Bánh cua')).toBeVisible();
});

test('đồ bán thêm vừa một trang thì không có ô tìm', async ({ as }) => {
  const staff = await as(ACCOUNT.STAFF);
  await showOnly(staff, API_ROUTES.EXTRA_ITEMS, 'Bánh cua');
  await open(staff);
  await expect(rowOf(staff, 'Bánh cua')).toBeVisible();
  await expect(staff.getByPlaceholder('Tìm theo tên món')).toHaveCount(0);
});
