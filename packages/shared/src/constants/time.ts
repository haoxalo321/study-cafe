/** Múi giờ nghiệp vụ: xác định "hôm nay" (api) và hiển thị ngày giờ (web). */
export const BUSINESS_TIME_ZONE = 'Asia/Ho_Chi_Minh';
/** Độ lệch UTC của múi giờ nghiệp vụ (Việt Nam không đổi giờ mùa hè): ghép ngày + giờ nhập thành thời điểm ISO. */
export const BUSINESS_UTC_OFFSET = '+07:00';

export const HOUR_MINUTES = 60;
export const MINUTE_MS = 60_000;
export const HOUR_MS = HOUR_MINUTES * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;
const BUSINESS_OFFSET_MS = 7 * HOUR_MS;

/** Thời điểm từ database (`Date`) hoặc từ API (chuỗi ISO). */
export type Instant = Date | string;
export const millisOf = (value: Instant): number => new Date(value).getTime();

/** Ngày lịch Việt Nam `YYYY-MM-DD` của một thời điểm. */
export const businessDateOf = (at: number): string =>
  new Date(at + BUSINESS_OFFSET_MS).toISOString().slice(0, 10);

/** Số phút từ 0 giờ Việt Nam của ngày `date` đến một thời điểm. Đúng nửa đêm cuối ngày là 24:00 = 1440. */
export const minuteOfDay = (date: string, at: number): number =>
  (at - instantAt(date, 0).getTime()) / MINUTE_MS;

/** Ngày lịch Việt Nam + số phút từ 0 giờ → thời điểm. 1440 là 0 giờ ngày hôm sau. */
export const instantAt = (date: string, minute: number): Date =>
  new Date(Date.parse(`${date}T00:00:00${BUSINESS_UTC_OFFSET}`) + minute * MINUTE_MS);

/** Ngày lịch cách `date` một số ngày. */
export const addDays = (date: string, days: number): string =>
  new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);

/** Số phút từ 0 giờ → `HH:mm`, giờ đóng cửa là `24:00`. Bỏ phần lẻ của phút. */
export const clockOf = (minute: number): string =>
  [Math.floor(minute / HOUR_MINUTES), Math.floor(minute % HOUR_MINUTES)]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
/** `HH:mm` → số phút từ 0 giờ. */
export const minuteOfClock = (clock: string): number => {
  const [hour, minute] = clock.split(':').map(Number);
  return hour! * HOUR_MINUTES + minute!;
};
