import type { Page } from '@playwright/test';
import {
  API_ROUTES,
  apiUrl,
  type BookingDay,
  type BookingItem,
  type FloorPlanData,
  instantAt,
  minuteOfClock,
} from '@cafe/shared';

/**
 * Dựng sẵn các lượt giữ của một ngày ở phía trình duyệt, cho các trạng thái phụ thuộc giờ trong ngày. `clock`: giờ máy chủ.
 * Trả về dữ liệu đang dùng: bài test đổi nội dung thì lần hỏi sau của trang nhận nội dung mới.
 */
export async function fakeBookings(
  page: Page,
  { date, clock }: { date: string; clock: string },
  bookings: readonly {
    name: string;
    seat: number;
    from?: string;
    to?: string;
    more?: Partial<BookingItem>;
  }[],
): Promise<BookingDay> {
  const response = await page.request.get(apiUrl(API_ROUTES.FLOOR_PLAN));
  const plan = ((await response.json()) as { data: FloorPlanData }).data;
  const at = (time: string) => instantAt(date, minuteOfClock(time)).toISOString();
  const day: BookingDay = {
    serverTime: at(clock),
    items: bookings.map(({ name, seat, from = '14:00', to = '18:00', more }, index) => ({
      id: `00000000-0000-7000-8000-${String(index).padStart(12, '0')}`,
      guestName: name,
      guestCount: 1,
      seatRequest: null,
      note: null,
      startsAt: at(from),
      endsAt: at(to),
      ticketTypeId: null,
      ticketName: null,
      total: 25_000,
      deposit: 0,
      arrivedAt: null,
      closing: null,
      cancelReason: null,
      closedAt: null,
      createdAt: at('08:00'),
      version: at('08:00'),
      seats: [{ id: plan.seats.find(({ number }) => number === seat)!.id, number: seat }],
      ...more,
    })),
  };
  await page.route(`**${apiUrl(API_ROUTES.BOOKINGS)}?*`, (route) => route.fulfill({ json: { data: day } }));
  return day;
}
