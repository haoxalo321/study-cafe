import {
  API_ROUTES,
  type ApiRoute,
  apiUrl,
  type BookingDay,
  type BookingDayTotals,
  type BookingItem,
  type BookingTotalsQuery,
  type CancelBookingInput,
  type SaveBookingInput,
} from '@cafe/shared';
import { apiCreate, apiRequest, withQuery } from '@/lib/api/http-client';

export const bookingKeys = {
  all: ['bookings'] as const,
  day: (date: string) => [...bookingKeys.all, date] as const,
  dailyTotals: (query: BookingTotalsQuery) => [...bookingKeys.all, 'dailyTotals', query] as const,
};

type Version = Pick<BookingItem, 'id' | 'version'>;
const act =
  (route: ApiRoute) =>
  ({ id, version }: Version) =>
    apiRequest<void>(apiUrl(route, { id }), { method: 'POST', version });

export const bookingsApi = {
  day: (date: string) => apiRequest<BookingDay>(withQuery(apiUrl(API_ROUTES.BOOKINGS), { date })),
  dailyTotals: (query: BookingTotalsQuery) =>
    apiRequest<BookingDayTotals[]>(withQuery(apiUrl(API_ROUTES.BOOKING_DAILY_TOTALS), query)),
  create: (body: SaveBookingInput) => apiCreate<{ id: string }>(apiUrl(API_ROUTES.BOOKINGS), body),
  update: ({ id, version }: Version, body: SaveBookingInput) =>
    apiRequest<void>(apiUrl(API_ROUTES.BOOKING, { id }), { method: 'PATCH', body, version }),
  arrive: act(API_ROUTES.BOOKING_ARRIVE),
  markNoShow: act(API_ROUTES.BOOKING_NO_SHOW),
  reopen: act(API_ROUTES.BOOKING_REOPEN),
  cancel: ({ id, version }: Version, body: CancelBookingInput) =>
    apiRequest<void>(apiUrl(API_ROUTES.BOOKING_CANCEL, { id }), { method: 'POST', body, version }),
};
