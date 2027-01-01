import type { Page } from '@playwright/test';
import { API_ROUTES, apiUrl, type FloorPlanData } from '@cafe/shared';
import { ROUTES } from '@/config/routes';
import { ACCOUNT } from '../support/accounts';
import { confirm, expect, ready, test } from '../support/test';

/** Các bài chạy cùng lúc trên một database: mỗi bài dùng chỗ riêng. */
const SEAT = { PAUSED: 50, MOVED: 51, CONTESTED: 52, KEPT: 56 } as const;
/** Vùng nhấn tối thiểu trên màn hình cảm ứng (spec 06 §5). */
const TOUCH_SIZE = 44;

const seatOf = (page: Page, number: number) =>
  page.getByRole('button', { name: new RegExp(`^Chỗ ${number},`) });

async function open(page: Page) {
  await page.goto(ROUTES.FLOOR_PLAN);
  await ready(page);
  await expect(seatOf(page, 1)).toBeVisible();
}
async function startEditing(page: Page) {
  await page.getByRole('button', { name: 'Chỉnh sửa sơ đồ' }).click();
  // Sơ đồ được vẽ lại ở màn hình chỉnh sửa: chờ xong rồi mới đo vị trí để kéo.
  await expect(page.getByRole('heading', { level: 1, name: 'Chỉnh sửa sơ đồ' })).toBeVisible();
}
const save = (page: Page) => page.getByRole('button', { name: 'Lưu' }).click();

async function drag(page: Page, number: number, dx: number, dy: number) {
  const box = (await seatOf(page, number).boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 8 });
  await page.mouse.up();
}
const placeOf = (page: Page, number: number) => seatOf(page, number).getAttribute('transform');

const changePlan = (page: Page, change: (plan: FloorPlanData) => FloorPlanData) =>
  page.route(`**${apiUrl(API_ROUTES.FLOOR_PLAN)}`, async (route) => {
    const response = await route.fetch();
    const { data } = (await response.json()) as { data: FloorPlanData };
    await route.fulfill({ response, json: { data: change(data) } });
  });

test('nhân viên tạm ngưng chỗ phải ghi lý do, chủ quán thấy ở sơ đồ và danh sách, mở lại được', async ({
  as,
}) => {
  const [staff, owner] = [await as(ACCOUNT.STAFF), await as(ACCOUNT.OWNER)];
  await open(staff);
  await expect(staff.getByRole('button', { name: 'Chỉnh sửa sơ đồ' })).toHaveCount(0);
  await seatOf(staff, SEAT.PAUSED).click();
  const dialog = staff.getByRole('dialog');
  await expect(dialog).toContainText('Phòng yên tĩnh');
  await dialog.getByRole('button', { name: 'Tạm ngưng' }).click();
  await dialog.getByRole('button', { name: 'Tạm ngưng' }).click();
  await expect(dialog.getByText('Vui lòng nhập thông tin này')).toBeVisible();
  await dialog.getByLabel('Lý do tạm ngưng').fill('Hỏng đèn');
  await dialog.getByRole('button', { name: 'Tạm ngưng' }).click();
  await expect(seatOf(staff, SEAT.PAUSED)).toHaveAccessibleName(/Tạm ngưng: Hỏng đèn$/);
  await expect(seatOf(staff, SEAT.PAUSED)).toBeFocused();

  await open(owner);
  await expect(seatOf(owner, SEAT.PAUSED)).toHaveAccessibleName(/Tạm ngưng: Hỏng đèn$/);
  await owner.getByRole('tab', { name: 'Danh sách' }).click();
  await owner.getByRole('button', { name: 'Tất cả khu' }).click();
  await owner.getByPlaceholder('Gõ để tìm…').fill('phong yen');
  await owner.getByRole('option', { name: 'Phòng yên tĩnh', exact: true }).click();
  const row = owner.getByRole('row').filter({ hasText: `Chỗ ${SEAT.PAUSED}` });
  await expect(row).toContainText('Hỏng đèn');
  await owner.getByRole('button', { name: `Thao tác với chỗ ${SEAT.PAUSED}` }).click();
  await owner.getByRole('menuitem', { name: 'Mở lại' }).click();
  await expect(row).toContainText('Đang mở');
});

test('dùng bằng bàn phím: một điểm dừng, mũi tên sang chỗ gần nhất, Enter mở, đóng thì về chỗ cũ', async ({
  as,
}) => {
  const page = await as(ACCOUNT.STAFF);
  await open(page);
  await expect(page.locator('[data-seat][tabindex="0"]')).toHaveCount(1);
  await seatOf(page, 18).focus();
  for (const [key, number] of [
    ['ArrowRight', 19],
    ['ArrowDown', 25],
    ['ArrowLeft', 24],
  ] as const) {
    await page.keyboard.press(key);
    await expect(seatOf(page, number)).toBeFocused();
  }
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toContainText('Chỗ 24');
  await page.keyboard.press('Escape');
  await expect(seatOf(page, 24)).toBeFocused();
});

test('chủ quán kéo chỗ, thêm chỗ, số trùng thì báo ngay; lưu xong nhân viên thấy đúng', async ({ as }) => {
  const [owner, staff] = [await as(ACCOUNT.OWNER), await as(ACCOUNT.STAFF)];
  await open(owner);
  await startEditing(owner);
  const before = await placeOf(owner, SEAT.MOVED);
  await drag(owner, SEAT.MOVED, 30, 90);
  await owner.keyboard.press('Shift+ArrowDown');
  const after = await placeOf(owner, SEAT.MOVED);
  expect(after).not.toBe(before);

  await owner.getByRole('button', { name: 'Thêm chỗ' }).click();
  const number = owner.getByLabel('Số chỗ');
  await number.fill(String(SEAT.MOVED));
  await expect(owner.getByText('Số này đã được dùng.')).toBeVisible();
  await save(owner);
  await expect(owner.getByText('Chưa lưu được sơ đồ.')).toBeVisible();
  await number.fill('700');
  await save(owner);
  await expect(owner.getByText('Đã lưu sơ đồ')).toBeVisible();

  await open(staff);
  expect(await placeOf(staff, SEAT.MOVED)).toBe(after);
  await expect(seatOf(staff, 700)).toBeVisible();

  // Ngưng dùng: biến mất khỏi sơ đồ, số không cấp lại, dùng lại được.
  await startEditing(owner);
  await seatOf(owner, 700).click();
  await owner.getByRole('button', { name: 'Ngưng dùng' }).click();
  await save(owner);
  await expect(seatOf(owner, 700)).toHaveCount(0);
  await startEditing(owner);
  await owner.getByLabel('Chỗ đã ngưng dùng').click();
  await owner.getByRole('option', { name: 'Chỗ 700' }).click();
  await expect(seatOf(owner, 700)).toBeVisible();
});

test('bỏ thay đổi: hỏi lại, sơ đồ về bản đã lưu', async ({ as }) => {
  const owner = await as(ACCOUNT.OWNER);
  await open(owner);
  const before = await placeOf(owner, SEAT.KEPT);
  await startEditing(owner);
  await expect(owner.getByRole('button', { name: 'Lưu' })).toBeDisabled();
  await seatOf(owner, SEAT.KEPT).focus();
  await owner.keyboard.press('ArrowDown');
  await owner.getByRole('button', { name: 'Bỏ thay đổi' }).click();
  await confirm(owner, 'Bỏ thay đổi');
  expect(await placeOf(owner, SEAT.KEPT)).toBe(before);
});

test('hai chủ quán cùng chỉnh một chỗ: người lưu sau được báo, không ghi đè', async ({ as }) => {
  const [first, second] = [await as(ACCOUNT.OWNER), await as(ACCOUNT.OWNER)];
  for (const page of [first, second]) {
    await open(page);
    await startEditing(page);
  }
  for (const [page, key] of [
    [first, 'ArrowDown'],
    [second, 'ArrowRight'],
  ] as const) {
    await seatOf(page, SEAT.CONTESTED).focus();
    await page.keyboard.press(key);
  }
  const saved = await placeOf(first, SEAT.CONTESTED);
  await save(first);
  await expect(first.getByText('Đã lưu sơ đồ')).toBeVisible();
  await save(second);
  await second.getByRole('button', { name: 'Tải lại' }).click();
  await expect(seatOf(second, SEAT.CONTESTED)).toHaveAttribute('transform', saved!);
  await expect(second.getByRole('button', { name: 'Lưu' })).toBeDisabled();
});

test('quán chưa có chỗ nào: chủ quán có nút dùng sơ đồ mẫu, nhân viên thì không', async ({ as }) => {
  for (const account of [ACCOUNT.OWNER, ACCOUNT.STAFF]) {
    const page = await as(account);
    await changePlan(page, () => ({ zones: [], seatTypes: [], seats: [], retiredSeats: [] }));
    await page.goto(ROUTES.FLOOR_PLAN);
    await expect(page.getByText('Chưa có chỗ ngồi nào.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Dùng sơ đồ mẫu' })).toHaveCount(
      account === ACCOUNT.OWNER ? 1 : 0,
    );
  }
});

test('điện thoại mở sẵn tất cả khu, chọn khu nào vùng nhấn cũng đủ 44px', async ({ as }) => {
  const page = await as(ACCOUNT.STAFF);
  await page.setViewportSize({ width: 375, height: 812 });
  let plan: FloorPlanData | undefined;
  await changePlan(page, (data) => (plan = data));
  await open(page);
  const zoneSelect = page.locator('main button[aria-haspopup="listbox"]');
  await expect(zoneSelect).toHaveText('Tất cả khu');
  for (const { id, name } of plan!.zones) {
    await zoneSelect.click();
    await page.getByRole('option', { name, exact: true }).click();
    const seat = plan!.seats.find(({ zoneId }) => zoneId === id)!;
    const box = (await seatOf(page, seat.number).locator('rect.fill-transparent').boundingBox())!;
    expect.soft(Math.min(box.width, box.height), name).toBeGreaterThanOrEqual(TOUCH_SIZE - 0.5);
  }
});
