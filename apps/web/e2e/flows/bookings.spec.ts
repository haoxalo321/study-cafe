import type { Page, Request } from '@playwright/test';
import {
  addDays,
  API_ROUTES,
  apiUrl,
  BOOKING_DAYS_AHEAD,
  BookingClosing,
  businessDateOf,
  clockOf,
  minuteOfDay,
  OPENING_MINUTE,
} from '@cafe/shared';
import { bookingsUrl, QUERY_PARAM } from '@/config/routes';
import { ACCOUNT } from '../support/accounts';
import { fakeBookings } from '../support/fake-booking';
import { confirm, expect, ready, test } from '../support/test';

const today = businessDateOf(Date.now());
/** Các bài chạy cùng lúc trên một database: mỗi bài dùng một ngày riêng. */
const DAY = {
  MESSAGE: addDays(today, 3),
  UNSURE: addDays(today, 4),
  MANUAL: addDays(today, 5),
  OFFLINE: addDays(today, 6),
  CONTESTED: addDays(today, 7),
  STALE: addDays(today, 8),
  PHONE: addDays(today, 9),
  FOLDED: addDays(today, 10),
  TABLET: addDays(today, 11),
  DETAIL: addDays(today, 12),
} as const;

const shortDate = (date: string) => `${Number(date.slice(8))}/${Number(date.slice(5, 7))}`;
const messageOf = ({
  name = 'Minh An',
  date,
  from = '14h',
  to = '18h',
  money = 'Tổng tiền: 50k - Cọc: 50k',
  note = 'ghế đôi hướng ra mặt tiền',
}: {
  name?: string;
  date: string;
  from?: string;
  to?: string;
  money?: string;
  note?: string;
}) => `${name}
Shop xác nhận giữ bàn cho bạn như sau:
📅 Ngày: ${from} ${shortDate(date)} - ${to} ${shortDate(date)}
👥 Số khách: 2 người
🏡 Loại bàn: Ghế đôi
💰 ${money}
Note : ${note}`;

/** Chỗ trên sơ đồ, khác với nút "Chỗ 10, 11" ở danh sách. */
const seatOf = (page: Page, number: number) =>
  page.getByRole('button', { name: new RegExp(`^Chỗ ${number}, \\D`) });
const bookingOf = (page: Page, name: string) =>
  page.getByRole('listitem').filter({ visible: true }).filter({ hasText: name });
const picked = (page: Page) => page.getByRole('region', { name: 'Chỗ giữ' });

async function open(page: Page, date: string) {
  await page.goto(bookingsUrl({ [QUERY_PARAM.DATE]: date }));
  await ready(page);
  await expect(page.getByRole('heading', { level: 2 }).first()).toContainText(shortDateText(date));
}
const shortDateText = (date: string) => `${date.slice(8)}/${date.slice(5, 7)}`;
const add = (page: Page) => page.getByRole('button', { name: 'Giữ chỗ', exact: true }).click();
const save = (page: Page) => page.getByRole('button', { name: 'Lưu giữ chỗ' }).click();
async function paste(page: Page, text: string) {
  await add(page);
  await page.getByLabel('Tin xác nhận').fill(text);
}
async function choose(page: Page, label: string, option: string) {
  await page.getByLabel(new RegExp(`^${label}`)).click();
  await page.getByRole('option', { name: option }).first().click();
  // Danh sách đóng hẳn rồi mới mở ô khác.
  await expect(page.getByRole('listbox')).toHaveCount(0);
}
async function act(page: Page, name: string, action: string) {
  await bookingOf(page, name)
    .getByRole('button', { name: `Thao tác với lượt của ${name}` })
    .click();
  await page.getByRole('menuitem', { name: action }).click();
}

test('dán tin xác nhận: điền đủ các ô, gợi ý hai chỗ liền kề ở mặt tiền, một lần nhấn là lưu', async ({
  as,
}) => {
  const page = await as(ACCOUNT.STAFF);
  await open(page, today);
  await paste(page, messageOf({ date: DAY.MESSAGE }));
  await expect(page.getByText('Đã nhập đủ thông tin từ tin nhắn.')).toBeVisible();
  await expect(page.getByLabel('Tên khách')).toHaveValue('Minh An');
  await expect(page.getByLabel('Ngày', { exact: true })).toHaveValue(DAY.MESSAGE);
  await expect(page.getByLabel('Giờ bắt đầu')).toHaveText('14:00');
  await expect(page.getByLabel('Giờ kết thúc')).toHaveText('18:00');
  await expect(page.getByLabel('Tiền cọc')).toHaveValue('50.000');
  await expect(picked(page)).toContainText('Chỗ 10, 11');
  await save(page);

  // Lưu cho ngày khác thì chuyển sang ngày đó, chỗ vừa giữ nổi lên.
  await expect(page).toHaveURL(new RegExp(DAY.MESSAGE));
  const row = bookingOf(page, 'Minh An');
  await expect(row).toContainText('14:00 – 18:00');
  await expect(row).toContainText('ghế đôi hướng ra mặt tiền');
  await expect(page.getByRole('heading', { name: 'Đã giữ' })).toHaveText('Đã giữ1');
  await expect(seatOf(page, 10)).toHaveAccessibleName(/Đã giữ 14:00–18:00, Minh An$/);
  await expect(seatOf(page, 10)).toHaveAttribute('aria-pressed', 'true');

  // Chỗ không có lượt giữ không được ghi là trống (BR-14).
  await seatOf(page, 13).click();
  await expect(page.getByText('Chỗ 13: Không có lượt giữ.')).toBeVisible();
  await expect(seatOf(page, 10)).toHaveAttribute('aria-pressed', 'false');
  await seatOf(page, 11).click();
  await expect(row.getByRole('button', { pressed: true })).toBeVisible();
  await expect(page.getByRole('main')).not.toContainText(/trống/i);

  const search = page.getByPlaceholder('Tên khách hoặc số chỗ');
  for (const [text, count] of [
    ['minh an', 1],
    ['khách khác', 0],
    ['11', 1],
    ['1', 0],
    ['Chỗ 10', 1],
    ['12', 0],
  ] as const) {
    await search.fill(text);
    await expect(row).toHaveCount(count);
  }
  await expect(page.getByText('Không tìm thấy lượt giữ phù hợp.')).toBeVisible();

  // Dán lại đúng tin đó: cảnh báo trùng và gợi ý chỗ khác (BR-8).
  await paste(page, messageOf({ date: DAY.MESSAGE, name: 'minh  an' }));
  await expect(page.getByText('minh an đã có lượt giữ chỗ lúc 14:00.')).toBeVisible();
  await expect(picked(page)).toContainText('Chỗ 12, 13');
  await page.getByRole('button', { name: 'Hủy', exact: true }).click();
  await confirm(page, 'Bỏ thay đổi');
  await expect(row).toBeVisible();
});

test('tin thiếu hoặc không rõ: để trống đúng ô đó, chỉ ra dòng cần kiểm tra, không lưu được', async ({
  as,
}) => {
  const page = await as(ACCOUNT.OWNER);
  await open(page, DAY.UNSURE);
  await add(page);
  // Chưa nhập gì đã thấy mẫu và sao chép được.
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const message = page.getByLabel('Tin xác nhận');
  const sample = (await message.getAttribute('placeholder'))!.replace(/^Ví dụ:\n/, '');
  await page.getByRole('button', { name: 'Sao chép tin mẫu' }).click();
  await expect(page.getByText('Đã sao chép tin mẫu')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(sample);

  await message.fill('Chào shop, mai còn chỗ không ạ');
  await expect(page.getByText('Nội dung chưa đúng mẫu tin xác nhận.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lưu giữ chỗ' })).toBeDisabled();

  // Câu báo kèm mẫu để đối chiếu. Nhập đúng mẫu đó thì đọc được.
  await expect(page.getByText('Shop xác nhận giữ bàn cho bạn như sau:')).toBeVisible();
  await message.fill(sample);
  await expect(page.getByText('Đã nhập đủ thông tin từ tin nhắn.')).toBeVisible();

  // Giờ viết thừa số: gợi ý ngay tại chỗ, chỉ sửa khi người dùng nhấn.
  const typo = sample.replace('14h', '14h030');
  await message.fill(typo);
  await expect(page.getByText('Chưa xác định được giờ bắt đầu.')).toBeVisible();
  await expect(message).toHaveValue(typo);
  await page.getByRole('button', { name: 'Sửa theo gợi ý' }).click();
  await expect(message).toHaveValue(sample.replace('14h', '14h30'));
  await expect(message).toBeFocused();
  await expect(page.getByText('Đã nhập đủ thông tin từ tin nhắn.')).toBeVisible();
  await expect(page.getByLabel('Giờ bắt đầu')).toHaveText(/14:30/);

  await message.fill(`${messageOf({ date: DAY.UNSURE })}\n${messageOf({ date: DAY.UNSURE, name: 'Hà My' })}`);
  await expect(page.getByText('Nội dung có nhiều hơn một lượt giữ chỗ.')).toBeVisible();

  await message.fill(messageOf({ date: DAY.UNSURE, money: 'Tổng tiền: 50k - Cọc: 50' }));
  await expect(page.getByText('Chưa xác định được tiền cọc.')).toBeVisible();
  // Gợi ý chỉ là gợi ý: bỏ qua và tự nhập số khác vẫn được.
  await expect(page.getByText('Tổng tiền: 50k - Cọc: 50k')).toBeVisible();
  await expect(page.getByLabel('Tiền cọc')).toHaveValue('');
  await save(page);
  await expect(page.getByText('Vui lòng nhập thông tin này')).toBeVisible();
  await page.getByLabel('Tiền cọc').fill('60000');
  await expect(page.getByText('Vui lòng nhập thông tin này')).toBeHidden();
  await expect(page.getByText(/Tiền cọc không/)).toBeVisible();
  await page.getByLabel('Tiền cọc').fill('0');
  await save(page);
  await expect(bookingOf(page, 'Minh An')).toContainText('Chưa cọc, tổng 50.000');
});

test('nhập thủ công: combo tự điền giờ và tiền, chọn chỗ trên sơ đồ, sửa, đổi chỗ, hủy rồi hoàn tác', async ({
  as,
}) => {
  const page = await as(ACCOUNT.STAFF);
  await open(page, DAY.MANUAL);
  await add(page);
  await page.getByRole('tab', { name: 'Nhập thủ công' }).click();
  await save(page);
  await expect(page.getByText('Vui lòng nhập thông tin này').first()).toBeVisible();
  await page.getByLabel('Tên khách').fill('Quốc Bảo');
  await page.getByLabel('Số khách').fill('1');
  await choose(page, 'Giờ bắt đầu', '09:00');
  await choose(page, 'Combo', 'Combo 1');
  await expect(page.getByLabel('Giờ kết thúc')).toHaveText('13:00');
  await expect(page.getByLabel('Tổng tiền')).toHaveValue('25.000');
  // Đổi giờ thì giờ kết thúc đi theo. Đã sửa tay tổng tiền thì giữ nguyên số đó.
  await page.getByLabel('Tổng tiền').fill('30000');
  await choose(page, 'Giờ bắt đầu', '10:00');
  await expect(page.getByLabel('Giờ kết thúc')).toHaveText('14:00');
  await expect(page.getByLabel('Tổng tiền')).toHaveValue('30.000');
  await expect(page.getByText('Theo bảng giá là 25.000')).toBeVisible();
  await choose(page, 'Giờ bắt đầu', '09:00');
  await page.getByLabel('Tiền cọc').fill('0');
  await expect(picked(page)).toContainText('Gợi ý');
  await seatOf(page, 20).click();
  await expect(picked(page)).toContainText('Chỗ 20');
  await save(page);
  await expect(bookingOf(page, 'Quốc Bảo')).toContainText('Chỗ 20');

  // Lượt khác chồng giờ: chỗ 20 mờ đi, nhấn vào thì được báo lý do.
  await paste(page, messageOf({ date: DAY.MANUAL, name: 'Hà My', from: '12h', to: '15h' }));
  await seatOf(page, 20).click();
  await expect(page.getByText('Chỗ 20 đã có lượt giữ từ 09:00 đến 13:00.')).toBeVisible();
  await page.getByRole('button', { name: 'Hủy', exact: true }).click();
  await confirm(page, 'Bỏ thay đổi');

  await act(page, 'Quốc Bảo', 'Sửa');
  await page.getByLabel('Số khách').fill('2');
  await expect(picked(page)).toContainText('chỉ đủ cho 1 người');
  await seatOf(page, 21).click();
  await seatOf(page, 20).click();
  await expect(picked(page)).toContainText('Chỗ 20, 21');
  await save(page);
  await expect(bookingOf(page, 'Quốc Bảo')).toContainText('2 khách');

  await act(page, 'Quốc Bảo', 'Đổi chỗ');
  await expect(page.getByRole('heading', { name: 'Đổi chỗ cho Quốc Bảo' })).toBeVisible();
  await seatOf(page, 24).click();
  await seatOf(page, 25).click();
  await save(page);
  await expect(bookingOf(page, 'Quốc Bảo')).toContainText('Chỗ 24, 25');
  await expect(seatOf(page, 20)).toHaveAccessibleName(/Không có lượt giữ$/);

  await act(page, 'Quốc Bảo', 'Hủy giữ chỗ');
  await page.getByLabel(/Lý do hủy/).fill('Khách bận');
  await confirm(page, 'Hủy giữ chỗ');
  await expect(bookingOf(page, 'Quốc Bảo')).toContainText('Lý do hủy: Khách bận');
  await expect(seatOf(page, 24)).toHaveAccessibleName(/Không có lượt giữ$/);
  await bookingOf(page, 'Quốc Bảo').getByRole('button', { name: 'Hoàn tác' }).click();
  await expect(seatOf(page, 24)).toHaveAccessibleName(/Quốc Bảo$/);
});

test('nhấn vào một lượt: xem đủ thông tin, làm được việc ngay trong hộp, mở sơ đồ', async ({ as }) => {
  const page = await as(ACCOUNT.STAFF);
  await open(page, DAY.DETAIL);
  await paste(page, messageOf({ date: DAY.DETAIL, name: 'Gia Hân', money: 'Tổng tiền: 50k - Cọc: 20k' }));
  await save(page);
  const row = bookingOf(page, 'Gia Hân');
  await expect(row).toBeVisible();

  // Nhấn vào chỗ trống trên dòng, không chỉ đúng tên khách.
  await row.click({ position: { x: 20, y: 8 } });
  const detail = page.getByRole('dialog', { name: 'Gia Hân' });
  const valueOf = (label: string) =>
    detail
      .locator('div')
      .filter({ has: page.locator('dt').getByText(label, { exact: true }) })
      .locator('dd')
      .last();
  await expect(detail).toContainText('Đã giữ');
  await expect(valueOf('Thời gian')).toContainText('14:00–18:00');
  await expect(valueOf('Chỗ giữ')).toContainText('Mặt tiền');
  await expect(valueOf('Loại bàn')).toHaveText('Ghế đôi');
  await expect(valueOf('Ghi chú')).toHaveText('ghế đôi hướng ra mặt tiền');
  await expect(valueOf('Còn lại')).toContainText('30.000');
  await expect(valueOf('Giữ chỗ đến')).toHaveText('18:00');
  await expect(valueOf('Lưu lúc')).toContainText(':');

  // Hủy rồi hoàn tác mà không phải rời hộp.
  await detail.getByRole('button', { name: 'Thao tác với lượt của Gia Hân' }).click();
  await page.getByRole('menuitem', { name: 'Hủy giữ chỗ' }).click();
  const cancel = page.getByRole('dialog', { name: 'Hủy giữ chỗ của Gia Hân' });
  await cancel.getByLabel(/^Lý do hủy/).fill('Khách bận');
  await cancel.getByRole('button', { name: 'Hủy giữ chỗ' }).click();
  await expect(valueOf('Lý do hủy')).toHaveText('Khách bận');
  await expect(valueOf('Hủy lúc')).toContainText(':');
  await detail.getByRole('button', { name: 'Hoàn tác' }).click();
  await expect(detail).toContainText('Đã giữ');

  // Đóng hộp: lượt vừa xem vẫn nổi lên ở danh sách và trên sơ đồ.
  await detail.getByRole('button', { name: 'Xem trên sơ đồ' }).click();
  await expect(detail).toHaveCount(0);
  await expect(seatOf(page, 10)).toHaveAttribute('aria-pressed', 'true');

  // Sửa từ hộp chi tiết rồi quay lại danh sách.
  await row.getByRole('button', { name: 'Gia Hân', exact: true }).click();
  await detail.getByRole('button', { name: 'Sửa' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Sửa lượt giữ chỗ' })).toBeVisible();
  await expect(detail).toHaveCount(0);
});

test('khách đến trong ngày: đánh dấu đã đến, hoàn tác được', async ({ as }) => {
  const page = await as(ACCOUNT.STAFF);
  await open(page, today);
  const start = clockOf(Math.max(OPENING_MINUTE, minuteOfDay(today, Date.now())));
  await paste(page, messageOf({ date: today, name: 'Thanh Trúc', from: start, to: '24h' }));
  await save(page);
  const row = bookingOf(page, 'Thanh Trúc');
  const arrive = row.getByRole('button', { name: 'Đánh dấu đã đến' });
  // Hỏi lại trước, bỏ qua thì không có gì thay đổi.
  await arrive.click();
  await expect(page.getByRole('alertdialog')).toContainText(`Lượt giữ ${start}–24:00, Chỗ 10, 11.`);
  await page.getByRole('alertdialog').getByRole('button', { name: 'Hủy' }).click();
  await expect(arrive).toBeVisible();

  // Nhấn nhầm: hoàn tác được ngay ở thông báo, và ở chính lượt đó.
  await arrive.click();
  await confirm(page, 'Đánh dấu đã đến');
  const notice = page.locator('[data-sonner-toast]').filter({ hasText: 'Đã ghi nhận khách đến' });
  await expect(seatOf(page, 10)).toHaveAccessibleName(/Đã đến .*Thanh Trúc/);
  await notice.getByRole('button', { name: 'Hoàn tác' }).click();
  await expect(arrive).toBeVisible();
  await arrive.click();
  await confirm(page, 'Đánh dấu đã đến');
  await row.getByRole('button', { name: 'Hoàn tác' }).click();
  await expect(arrive).toBeVisible();
});

test('nhóm đã xong gập sẵn: nhấn để mở, chọn trên sơ đồ hoặc tìm thì vẫn thấy', async ({ as }) => {
  const page = await as(ACCOUNT.STAFF);
  const note = 'gần ổ cắm';
  await fakeBookings(page, { date: DAY.FOLDED, clock: '10:00' }, [
    { name: 'Minh An', seat: 12, more: { note } },
    { name: 'Hà My', seat: 13, more: { note, arrivedAt: new Date().toISOString() } },
    { name: 'Quốc Bảo', seat: 14, more: { note, closing: BookingClosing.CANCELLED } },
  ]);
  await open(page, DAY.FOLDED);

  // Chưa đến giờ hẹn: mọi nội dung có sẵn trên dòng, việc "Đánh dấu đã đến" nằm trong menu.
  const waiting = bookingOf(page, 'Minh An');
  await expect(waiting).toContainText('gần ổ cắm');
  await expect(waiting).toContainText('Chưa cọc, tổng 25.000');
  await expect(waiting.getByRole('button', { name: 'Đánh dấu đã đến' })).toHaveCount(0);

  const arrived = bookingOf(page, 'Hà My');
  const heading = page.getByRole('heading', { name: 'Đã đến' }).getByRole('button');
  await expect(heading).toHaveText('Đã đến1');
  await expect(arrived).toHaveCount(0);
  await heading.click();
  await expect(arrived).toBeVisible();
  await heading.click();
  await expect(arrived).toHaveCount(0);
  await seatOf(page, 13).click();
  await expect(arrived).toBeVisible();
  await page.getByPlaceholder('Tên khách hoặc số chỗ').fill('quoc');
  await expect(bookingOf(page, 'Quốc Bảo')).toBeVisible();
});

test('mất mạng lúc lưu: báo chưa lưu, giữ nguyên nội dung, lưu lại chỉ có một lượt', async ({ as }) => {
  const page = await as(ACCOUNT.STAFF);
  await open(page, DAY.OFFLINE);
  await paste(page, messageOf({ date: DAY.OFFLINE }));
  await expect(picked(page)).toContainText('Chỗ 10, 11');
  // Máy chủ đã nhận, chỉ câu trả lời bị mất.
  const url = `**${apiUrl(API_ROUTES.BOOKINGS)}`;
  await page.route(url, async (route) => {
    await route.fetch();
    await route.abort();
  });
  await save(page);
  await expect(page.getByText('Chưa lưu được lượt giữ chỗ.')).toBeVisible();
  await expect(page.getByLabel('Tên khách')).toHaveValue('Minh An');
  await page.unroute(url);
  await save(page);
  await expect(page.getByText('Đã lưu giữ chỗ')).toBeVisible();
  await expect(bookingOf(page, 'Minh An')).toHaveCount(1);
});

test('hai máy giữ cùng chỗ cùng giờ: máy sau được báo đúng số chỗ, chọn chỗ khác thì lưu được', async ({
  as,
}) => {
  const pages = [await as(ACCOUNT.STAFF), await as(ACCOUNT.OWNER)] as const;
  const [first, second] = pages;
  for (const [page, name] of [
    [first, 'Minh An'],
    [second, 'Hà My'],
  ] as const) {
    await open(page, DAY.CONTESTED);
    await paste(page, messageOf({ date: DAY.CONTESTED, name }));
    await expect(picked(page)).toContainText('Chỗ 10, 11');
    // Chốt chỗ bằng tay để hệ thống không tự đổi gợi ý.
    await seatOf(page, 15).click();
    await seatOf(page, 16).click();
  }
  await save(first);
  await expect(bookingOf(first, 'Minh An')).toContainText('Chỗ 15, 16');
  await save(second);
  const taken = second.getByText('Chỗ 15 đã có lượt giữ từ 14:00 đến 18:00.');
  await expect(taken.first()).toBeVisible();
  await expect(picked(second).getByText('Chỗ 15 đã có lượt giữ')).toBeVisible();
  await expect(second.getByLabel('Tên khách')).toHaveValue('Hà My');
  await second.getByRole('button', { name: 'Dùng chỗ gợi ý' }).click();
  await save(second);
  await expect(bookingOf(second, 'Hà My')).toContainText('Chỗ 10, 11');
  await expect(bookingOf(second, 'Minh An')).toContainText('Chỗ 15, 16');
});

test('hai người cùng sửa một lượt: người lưu sau phải tải bản mới', async ({ as }) => {
  const [first, second] = [await as(ACCOUNT.STAFF), await as(ACCOUNT.OWNER)];
  await open(first, DAY.STALE);
  await paste(first, messageOf({ date: DAY.STALE }));
  await save(first);
  await expect(bookingOf(first, 'Minh An')).toBeVisible();
  await open(second, DAY.STALE);
  for (const page of [first, second]) await act(page, 'Minh An', 'Sửa');
  await first.getByLabel('Ghi chú').fill('Cần ổ cắm');
  await save(first);
  await expect(bookingOf(first, 'Minh An')).toContainText('Cần ổ cắm');
  await second.getByLabel('Ghi chú').fill('Gần cửa');
  await save(second);
  await second.getByRole('button', { name: /Tải bản mới|Tải lại/ }).click();
  await expect(second.getByLabel('Ghi chú')).toHaveValue('Cần ổ cắm');
  await second.getByLabel('Ghi chú').fill('Cần ổ cắm, gần cửa');
  await save(second);
  await expect(bookingOf(second, 'Minh An')).toContainText('Cần ổ cắm, gần cửa');
});

test('ngày quá xa và ngày đã qua không giữ được chỗ', async ({ as }) => {
  const page = await as(ACCOUNT.OWNER);
  await open(page, today);
  await paste(page, messageOf({ date: DAY.UNSURE, name: 'Ngọc Lan' }));
  for (const date of [addDays(today, -1), addDays(today, BOOKING_DAYS_AHEAD + 1)]) {
    await page.getByLabel('Ngày', { exact: true }).fill(date);
    await expect(picked(page)).toContainText('Gợi ý');
    await save(page);
    await expect(page.locator('[data-field=startTime], [data-field=date]').getByRole('alert')).toBeVisible();
  }
});

test('cập nhật mỗi phút khi có người dùng, để trang đó thì ngừng, dùng lại thì cập nhật ngay', async ({
  as,
}) => {
  const page = await as(ACCOUNT.STAFF);
  await page.clock.install();
  let asked = 0;
  let answered = 0;
  const isBookings = (request: Request) => request.url().includes(apiUrl(API_ROUTES.BOOKINGS));
  page.on('request', (request) => void (isBookings(request) && asked++));
  page.on('requestfinished', (request) => void (isBookings(request) && answered++));
  /** Tua đồng hồ rồi chờ câu trả lời: lượt trước còn đang chờ thì trang dùng chung lượt đó, không hỏi thêm. */
  const pass = async (time: string) => {
    await page.clock.runFor(time);
    await expect.poll(() => asked - answered).toBe(0);
  };
  // Dùng phím, không cuộn chuột: Playwright không chờ trang nhận xong cú cuộn.
  const use = () => page.keyboard.press('Shift');
  await open(page, today);
  await expect(seatOf(page, 1)).toBeVisible();
  await use();
  const first = asked;
  await pass('01:30');
  expect(asked).toBeGreaterThan(first);
  await pass('05:00');
  const idle = asked;
  await pass('10:00');
  expect(asked).toBe(idle);
  await use();
  await expect.poll(() => asked).toBe(idle + 1);
});

test.describe('máy tính bảng', () => {
  test.use({ viewport: { width: 1000, height: 800 } });

  test('đủ rộng thì mỗi lượt là một hàng, nút nằm cùng hàng với tên khách', async ({ as }) => {
    const page = await as(ACCOUNT.STAFF);
    await open(page, DAY.TABLET);
    await paste(page, messageOf({ date: DAY.TABLET }));
    await save(page);
    const row = bookingOf(page, 'Minh An');
    const arrive = row.getByRole('button', { name: 'Đánh dấu đã đến' });
    // Chưa đến ngày hẹn nên chưa đánh dấu được, các cột vẫn thẳng hàng.
    await expect(arrive).toHaveCount(0);
    const top = async (text: string) => (await row.getByText(text, { exact: true }).boundingBox())!.y;
    expect(Math.abs((await top('14:00')) - (await top('Chỗ 10, 11')))).toBeLessThan(12);
    expect((await row.boundingBox())!.height).toBeLessThan(90);
  });
});

test.describe('điện thoại', () => {
  test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });

  test('danh sách và sơ đồ ở hai thẻ, sơ đồ có tất cả khu và cuộn đến chỗ cần xem', async ({ as }) => {
    const page = await as(ACCOUNT.STAFF);
    await open(page, DAY.PHONE);
    await paste(page, messageOf({ date: DAY.PHONE }));
    await save(page);
    // Mở thẳng thẻ sơ đồ: có tất cả khu, nhấn chú thích thì cuộn đến lượt ở khu phía ngoài màn hình.
    await open(page, DAY.PHONE);
    await page.getByRole('tab', { name: 'Sơ đồ' }).click();
    await expect(page.getByRole('main').getByText('Tất cả khu')).toBeVisible();
    await expect(seatOf(page, 10)).not.toBeInViewport();
    await page.getByRole('button', { name: /^Đã giữ/ }).click();
    await expect(seatOf(page, 10)).toBeInViewport();
    await page.getByRole('tab', { name: 'Danh sách' }).click();
    // Nhấn số chỗ thì sang thẻ sơ đồ.
    await bookingOf(page, 'Minh An').getByRole('button', { name: 'Chỗ 10, 11' }).click();
    await expect(page.getByRole('tab', { name: 'Sơ đồ' })).toHaveAttribute('aria-selected', 'true');
    await expect(seatOf(page, 10)).toBeInViewport();
    await expect(bookingOf(page, 'Minh An')).toContainText('Chỗ 10, 11');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
