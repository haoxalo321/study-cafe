import { HOUR_MINUTES } from './time.js';

/** Giờ mở cửa, tính bằng phút từ 0 giờ (spec 07 BR-1). Giờ đóng cửa là 24:00 của cùng ngày. */
export const OPENING_MINUTE = 7.5 * HOUR_MINUTES;
export const CLOSING_MINUTE = 24 * HOUR_MINUTES;
/** Giữ trước tối đa bao nhiêu ngày. */
export const BOOKING_DAYS_AHEAD = 60;
/** Hỏi số lượt của tối đa bao nhiêu ngày trong một lần. */
export const BOOKING_TOTALS_DAYS_MAX = 31;
/** Còn từng này phút trở xuống là "Sắp đến". */
export const BOOKING_SOON_MINUTES = 30;
/** Hạn chờ khách chưa cọc (BR-2). */
export const BOOKING_HOLD_MINUTES = 15;

export const BOOKING_GUEST_NAME_MAX = 100;
export const BOOKING_GUESTS_MAX = 100;
export const BOOKING_SEATS_MAX = 60;
export const BOOKING_SEAT_REQUEST_MAX = 100;
export const BOOKING_NOTE_MAX = 500;
export const BOOKING_CANCEL_REASON_MAX = 200;
/** Khoản tiền nhỏ nhất khác 0. Nhờ vậy "50" không bao giờ là 50 đồng (BR-19). */
export const BOOKING_MONEY_MIN = 1_000;
