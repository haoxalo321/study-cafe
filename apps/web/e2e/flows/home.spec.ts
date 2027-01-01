import type { Page } from '@playwright/test';
import {
  addDays,
  API_ROUTES,
  apiUrl,
  BookingClosing,
  type BookingDayTotals,
  businessDateOf,
  instantAt,
  minuteOfClock,
} from '@cafe/shared';
import { bookingsUrl, QUERY_PARAM, ROUTES, SUB_PAGE } from '@/config/routes';
import { ACCOUNT } from '../support/accounts';
import { fakeBookings } from '../support/fake-booking';
import { addAccount, newAccount } from '../support/new-account';
import { confirm, expect, ready, test } from '../support/test';

const today = businessDateOf(Date.now());
const card = (page: Page, title: string) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
const metric = (page: Page, label: string) =>
  page
    .getByRole('region', { name: 'Hôm nay' })
    .locator('dl > div')
    .filter({ has: page.getByText(label, { exact: true }) });
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true });

async function openHome(page: Page) {
  await page.goto(ROUTES.HOME);
  await ready(page);
}

test('khách cần đón, số liệu và biểu đồ của hôm nay; đánh dấu đã đến thì đổi ngay, hoàn tác được', async ({
  as,
}) => {
  const page = await as(ACCOUNT.STAFF);
  const day = await fakeBookings(page, { date: today, clock: '14:10' }, [
    { name: 'Hết Hạn', seat: 1, from: '13:50' },
    { name: 'Trễ Hẹn', seat: 2, from: '14:00' },
    { name: 'Sắp Đến', seat: 3, from: '14:40', more: { guestCount: 2 } },
    { name: 'Còn Lâu', seat: 2, from: '18:00', to: '22:00' },
    { name: 'Đã Ngồi', seat: 4, from: '14:00', more: { arrivedAt: instantAt(today, 840).toISOString() } },
    { name: 'Đã Hủy', seat: 5, from: '19:00', to: '22:00', more: { closing: BookingClosing.CANCELLED } },
  ]);
  const late = day.items[1]!;
  for (const [route, arrivedAt] of [
    [API_ROUTES.BOOKING_ARRIVE, day.serverTime],
    [API_ROUTES.BOOKING_REOPEN, null],
  ] as const)
    await page.route(`**${apiUrl(route, { id: late.id })}`, async (call) => {
      late.arrivedAt = arrivedAt;
      await call.fulfill({ status: 204 });
    });
  await openHome(page);

  const expected = card(page, 'Khách cần đón');
  await expect(expected.getByRole('listitem')).toHaveCount(2);
  await expect(expected.getByRole('listitem').nth(0)).toContainText('Trễ Hẹn');
  await expect(expected.getByRole('listitem').nth(1)).toContainText('Sắp Đến');
  for (const [label, text] of [
    ['Chưa đến', '34 khách'],
    ['Đã đến', '11 khách'],
    ['Vắng mặt, đã hủy', '22 khách'],
    ['Tất cả hôm nay', '67 khách'],
  ] as const)
    await expect(metric(page, label)).toHaveText(`${label}${text}`);
  const hours = card(page, 'Chỗ được giữ theo giờ');
  await expect(hours).toContainText('Đông nhất lúc 14:00: 3 trên 60 chỗ.');
  // Chỗ 2 có hai lượt sát nhau: 14–18 giờ và 18–22 giờ.
  await expect(hours.getByRole('listitem').filter({ hasText: '17:00–18:00' })).toContainText(
    '17:00–18:00: 3',
  );
  await expect(hours.getByRole('listitem').filter({ hasText: '18:00–19:00' })).toContainText(
    '18:00–19:00: 1',
  );

  const lateRow = expected.getByRole('listitem').filter({ hasText: 'Trễ Hẹn' });
  await lateRow.getByRole('button', { name: 'Đánh dấu đã đến' }).click();
  await confirm(page, 'Đánh dấu đã đến');
  await expect(lateRow).toHaveCount(0);
  await expect(metric(page, 'Đã đến')).toHaveText('Đã đến22 khách');
  await page
    .locator('[data-sonner-toast]')
    .filter({ hasText: 'Đã ghi nhận khách đến' })
    .getByRole('button', { name: 'Hoàn tác' })
    .click();
  await expect(lateRow).toBeVisible();
  await expect(metric(page, 'Đã đến')).toHaveText('Đã đến11 khách');

  // Nhấn vào dòng: hộp chi tiết. Sửa và xem trên sơ đồ thì sang trang Giữ chỗ.
  await lateRow.getByRole('button', { name: 'Trễ Hẹn', exact: true }).click();
  await page.getByRole('dialog', { name: 'Trễ Hẹn' }).getByRole('button', { name: 'Xem trên sơ đồ' }).click();
  await expect(title(page, 'Giữ chỗ')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Chỗ 2, / })).toHaveAttribute('aria-pressed', 'true');
  await page.goBack();
  await lateRow.getByRole('button', { name: 'Trễ Hẹn', exact: true }).click();
  await page.getByRole('dialog', { name: 'Trễ Hẹn' }).getByRole('button', { name: 'Sửa' }).click();
  await expect(title(page, 'Sửa lượt giữ chỗ')).toBeVisible();

  // Qua 15 phút mà khách chưa cọc chưa đến: tự rời khỏi danh sách.
  day.serverTime = instantAt(today, minuteOfClock('14:15')).toISOString();
  await openHome(page);
  await expect(expected.getByRole('listitem')).toHaveCount(1);
  await expect(metric(page, 'Vắng mặt, đã hủy')).toHaveText('Vắng mặt, đã hủy33 khách');
});

test('nhiều hơn 5 khách thì có liên kết xem tất cả, không có khách thì ghi lượt tiếp theo', async ({
  as,
}) => {
  const page = await as(ACCOUNT.STAFF);
  const names = ['Một', 'Hai', 'Ba', 'Bốn', 'Năm', 'Sáu'];
  const day = await fakeBookings(
    page,
    { date: today, clock: '13:50' },
    names.map((name, index) => ({ name: `Khách ${name}`, seat: index + 1 })),
  );
  await openHome(page);
  const expected = card(page, 'Khách cần đón');
  await expect(expected.getByRole('listitem')).toHaveCount(5);
  await expect(expected.getByRole('link', { name: 'Xem tất cả 6 lượt' })).toHaveAttribute(
    'href',
    ROUTES.BOOKINGS,
  );

  day.serverTime = instantAt(today, minuteOfClock('10:00')).toISOString();
  await openHome(page);
  await expect(expected).toContainText(
    'Hiện không có khách trễ hẹn hoặc sắp đến. Lượt tiếp theo lúc 14:00, Khách Một.',
  );
  day.items = [];
  await openHome(page);
  await expect(expected).toContainText('Hôm nay không còn lượt giữ chỗ nào chưa đến.');
  await expect(card(page, 'Chỗ được giữ theo giờ')).toContainText('Chưa có lượt giữ chỗ nào trong ngày này.');
});

test('7 ngày tới mở đúng ngày; một phần tải lỗi thì chỉ phần đó báo lỗi và thử lại được', async ({ as }) => {
  const page = await as(ACCOUNT.STAFF);
  const tomorrow = addDays(today, 1);
  const totals: BookingDayTotals[] = Array.from({ length: 7 }, (_, index) => ({
    date: addDays(tomorrow, index),
    bookings: index === 0 ? 9 : 0,
    guests: index === 0 ? 21 : 0,
  }));
  let works = false;
  await page.route(`**${apiUrl(API_ROUTES.BOOKING_DAILY_TOTALS)}?*`, (route) =>
    works
      ? route.fulfill({ json: { data: totals } })
      : route.fulfill({ status: 400, json: { error: { code: 'VALIDATION_FAILED', message: 'Lỗi thử' } } }),
  );
  await openHome(page);
  const days = card(page, '7 ngày tới');
  await expect(days.getByRole('alert')).toBeVisible();
  await expect(card(page, 'Khách cần đón').getByRole('alert')).toHaveCount(0);
  works = true;
  await days.getByRole('button', { name: 'Thử lại' }).click();
  await expect(days.getByRole('link')).toHaveCount(7);
  await expect(days.getByRole('link').nth(1)).toContainText('Chưa có lượt nào');
  await expect(days.getByRole('link').first()).toContainText('9 lượt · 21 khách');
  await days.getByRole('link').first().click();
  await expect(page).toHaveURL(bookingsUrl({ [QUERY_PARAM.DATE]: tomorrow }));
  await expect(title(page, 'Giữ chỗ')).toBeVisible();
});

test('liên kết cũ của trang Giữ chỗ vẫn mở đúng ngày và đúng biểu mẫu', async ({ as }) => {
  const page = await as(ACCOUNT.STAFF);
  const date = addDays(today, 2);
  await page.goto(`${ROUTES.HOME}?${QUERY_PARAM.DATE}=${date}`);
  await expect(page).toHaveURL(bookingsUrl({ [QUERY_PARAM.DATE]: date }));
  await page.goto(`${ROUTES.HOME}?${SUB_PAGE.EDIT}=new`);
  await expect(title(page, 'Giữ chỗ mới')).toBeVisible();

  await openHome(page);
  await page.getByRole('link', { name: 'Giữ chỗ', exact: true }).last().click();
  await expect(title(page, 'Giữ chỗ mới')).toBeVisible();
});

test('cần kiểm tra: chủ quán mở đúng danh sách đã lọc, nhân viên không thấy', async ({ as }) => {
  const owner = await as(ACCOUNT.OWNER);
  await addAccount(owner, newAccount('Chưa đặt mật khẩu'));
  await openHome(owner);
  const review = card(owner, 'Cần kiểm tra');
  await review.getByRole('link', { name: /Tài khoản chưa đặt mật khẩu/ }).click();
  await expect(owner).toHaveURL(`${ROUTES.ACCOUNTS}?status=INVITED`);
  await expect(owner.getByText('ui-').first()).toBeVisible();

  const staff = await as(ACCOUNT.STAFF);
  const asked: string[] = [];
  staff.on('request', (request) => asked.push(new URL(request.url()).pathname));
  await openHome(staff);
  await expect(card(staff, '7 ngày tới').getByRole('link')).toHaveCount(7);
  await expect(card(staff, 'Cần kiểm tra')).toHaveCount(0);
  expect(asked).not.toContain(apiUrl(API_ROUTES.EMAIL_LOGS));
  expect(asked).not.toContain(apiUrl(API_ROUTES.ACCOUNTS));
});
