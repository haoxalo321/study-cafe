import { BUSINESS_TIME_ZONE, BUSINESS_UTC_OFFSET } from '@cafe/shared';

/** Hiển thị khi không có giá trị. */
export const EMPTY_VALUE = '—';

/**
 * Ngày lịch `YYYY-MM-DD` từ API → `dd/MM/yyyy`.
 * Tách chuỗi thay vì `new Date()` để không bị lệch ngày do múi giờ (ngày lịch không có giờ).
 */
export function formatDate(value: string | null | undefined): string {
  if (!value) return EMPTY_VALUE;
  const [y, m, d] = value.slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : value;
}

/** Chữ viết tắt cho avatar: chữ đầu của họ + tên gọi — "Nguyễn Văn An" → "NA"; 1 từ → 2 ký tự đầu. */
export function initialsOf(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const last = words[words.length - 1] ?? '';
  return (words.length > 1 ? `${words[0]?.[0] ?? ''}${last[0] ?? ''}` : last.slice(0, 2)).toUpperCase();
}

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
/** Quá số ngày này → hiện ngày giờ đầy đủ thay cho thời gian tương đối. */
const RELATIVE_MAX_DAYS = 7;
/** Ngày lịch theo giờ Việt Nam dạng `YYYY-MM-DD` (locale en-CA cho đúng thứ tự) — để tính "hôm qua" theo lịch, không theo 24 giờ. */
const DAY_KEY = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const calendarDay = (ms: number) => Date.parse(DAY_KEY.format(ms)) / DAY_MS;

/**
 * Số ngày lịch (giờ Việt Nam) từ hôm nay tới ngày `YYYY-MM-DD`: 0 = hôm nay, âm = đã qua.
 */
export function daysUntil(dateOnly: string, now: number = Date.now()): number {
  return Math.round(Date.parse(dateOnly.slice(0, 10)) / DAY_MS - calendarDay(now));
}

/** "Hôm nay" theo giờ Việt Nam, dạng `YYYY-MM-DD` — giá trị mặc định cho ô ngày. */
export function todayDateOnly(): string {
  return DAY_KEY.format(new Date());
}

/** Ngày (giờ Việt Nam, `YYYY-MM-DD`) của 1 thời điểm ISO — nhóm danh sách theo ngày. */
export function dateOnlyOf(value: string | number): string {
  return DAY_KEY.format(new Date(value));
}

const TIME_OF_DAY = new Intl.DateTimeFormat('en-GB', {
  timeZone: BUSINESS_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Giờ trong ngày (giờ Việt Nam, `HH:mm`) của 1 thời điểm ISO — giá trị mặc định ô giờ. */
export function timeOfDay(value: string | number): string {
  return TIME_OF_DAY.format(new Date(value));
}

/** Ngày `YYYY-MM-DD` + giờ `HH:mm` nhập theo giờ Việt Nam → thời điểm ISO 8601 có múi giờ gửi API. */
export function businessInstant(dateOnly: string, time: string): string {
  return `${dateOnly}T${time}:00${BUSINESS_UTC_OFFSET}`;
}

export interface FormatWords {
  /** Dưới một phút trước, đứng giữa dòng. */
  justNow: string;
}

/** Cách viết phụ thuộc ngôn ngữ, lấy qua `useFormat()`. `locale`: quy ước viết, vd `vi-VN`. */
export function createFormat(locale: string, { justNow }: FormatWords) {
  const weekday = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'long' });
  const longDate = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const dateTime = new Intl.DateTimeFormat(locale, {
    timeZone: BUSINESS_TIME_ZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const integer = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'VND' });
  const oneDecimal = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });

  /** Thời điểm ISO từ API → ngày giờ Việt Nam, năm đủ 4 chữ số như formatDate. */
  const formatDateTime = (value: string | null | undefined): string =>
    value ? dateTime.format(new Date(value)) : EMPTY_VALUE;

  return {
    formatDateTime,
    /** Ngày lịch `YYYY-MM-DD` → "Thứ Tư, 16/12" (bỏ năm — nơi dùng đã rõ tháng). */
    formatWeekdayDate: (value: string): string =>
      `${weekday.format(new Date(value))}, ${formatDate(value).slice(0, 5)}`,
    /** Hôm nay theo giờ của máy đang dùng, có thứ và năm. */
    formatToday: (): string => longDate.format(new Date()),
    /**
     * Thời điểm ISO → thời gian tương đối: "vừa xong", "5 phút trước", "2 giờ trước", "hôm qua", "3 ngày trước"; quá 7
     * ngày (hoặc ở tương lai quá 1 phút) → `formatDateTime`. `now` truyền vào để component tự làm mới theo phút.
     */
    formatRelativeTime(value: string | null | undefined, now: number = Date.now()): string {
      if (!value) return EMPTY_VALUE;
      const at = new Date(value).getTime();
      const elapsed = now - at;
      if (Number.isNaN(at) || elapsed < -MINUTE_MS) return formatDateTime(value);
      if (elapsed < MINUTE_MS) return justNow;
      if (elapsed < HOUR_MS) return relative.format(-Math.floor(elapsed / MINUTE_MS), 'minute');
      if (elapsed < DAY_MS) return relative.format(-Math.floor(elapsed / HOUR_MS), 'hour');
      const days = calendarDay(now) - calendarDay(at);
      if (days > RELATIVE_MAX_DAYS) return formatDateTime(value);
      // `numeric: 'auto'` cho "Hôm qua"/"Hôm kia" viết hoa đầu câu — hạ chữ thường để đứng giữa dòng ("· hôm qua").
      return relative.format(-days, 'day').toLocaleLowerCase(locale);
    },
    /** Số nguyên có dấu ngăn hàng nghìn. */
    formatInteger: (value: number): string => integer.format(value),
    /** Tiền đồng: "25.000 ₫". */
    formatMoney: (value: number): string => money.format(value),
    /** Tối đa 1 chữ số lẻ. */
    formatDecimal: (value: number): string => oneDecimal.format(value),
    /** Tỷ lệ 0–1 → "67 %". Không có → "—". */
    formatPercent: (ratio: number | null | undefined): string =>
      ratio === null || ratio === undefined ? EMPTY_VALUE : percent.format(ratio),
  };
}
export type Format = ReturnType<typeof createFormat>;
