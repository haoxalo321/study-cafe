import { BOOKING_DAYS_AHEAD, BOOKING_MONEY_MIN, CLOSING_MINUTE } from '../constants/booking.js';
import { foldText } from '../constants/text.js';
import { addDays, clockOf, HOUR_MINUTES, minuteOfClock } from '../constants/time.js';

/** Nội dung của một tin xác nhận giữ chỗ. Giờ là giờ Việt Nam dạng `HH:mm`, giờ đóng cửa là `24:00`. */
export interface BookingMessage {
  guestName: string;
  /** `YYYY-MM-DD`. */
  date: string;
  startTime: string;
  endTime: string;
  guestCount: number;
  /** Loại bàn, nguyên chữ khách yêu cầu. */
  seatRequest: string;
  total: number;
  deposit: number;
  ticketName: string;
  note: string;
}
export type BookingMessageField = keyof BookingMessage;

/** Phải có trong tin. Loại bàn, combo và ghi chú thì tin không có cũng được. */
const REQUIRED: readonly BookingMessageField[] = [
  'guestName',
  'date',
  'startTime',
  'endTime',
  'guestCount',
  'total',
  'deposit',
];

export const MessageProblem = { NOT_A_BOOKING: 'NOT_A_BOOKING', MORE_THAN_ONE: 'MORE_THAN_ONE' } as const;
export type MessageProblem = (typeof MessageProblem)[keyof typeof MessageProblem];

export interface ReadMessageResult {
  /** Tin không dùng được. Khi đó không có giá trị nào. */
  problem: MessageProblem | null;
  values: Partial<BookingMessage>;
  /** Ô bắt buộc chưa xác định được, kèm nguyên dòng chứa nó nếu có (spec 07 BR-19). */
  missing: { field: BookingMessageField; line: string | null }[];
  /** Dòng không hiểu là gì. */
  unread: string[];
}

const LineKind = {
  HEADER: 'HEADER',
  PERIOD: 'PERIOD',
  GUESTS: 'GUESTS',
  SEAT: 'SEAT',
  MONEY: 'MONEY',
  DEPOSIT: 'DEPOSIT',
  TICKET: 'TICKET',
  NOTE: 'NOTE',
  TEXT: 'TEXT',
} as const;
type LineKind = (typeof LineKind)[keyof typeof LineKind];

/** Nhãn đầu dòng, so trên chữ đã bỏ dấu. Dòng đầu tiên khớp thì dùng. */
const LABELS: [RegExp, LineKind][] = [
  [/^(ngay gio|ngay|thoi gian|gio|tg)\b/, LineKind.PERIOD],
  [/^(so luong khach|so khach|so nguoi|so luong)\b/, LineKind.GUESTS],
  [/^loai (ban|cho|ghe)\b/, LineKind.SEAT],
  [/^tong( tien| cong)?\b/, LineKind.MONEY],
  [/^(tien |da |dat )*coc\b/, LineKind.DEPOSIT],
  [/^(note|ghi chu|luu y)\b/, LineKind.NOTE],
  [/^\(.*\)$|^combo\b/, LineKind.TICKET],
];
/** "Shop xác nhận giữ bàn cho bạn như sau", có thể đứng chung dòng với tên khách. */
const HEADER = /(^|\s)((shop|quan|pitstop)\s+)?(da )?xac nhan (giu|dat) (ban|cho)\b/;
/** Mỗi tin chỉ có một dòng thuộc các loại này. Có hai là hai tin dán liền nhau (BR-21). */
const ONCE: readonly LineKind[] = [LineKind.HEADER, LineKind.PERIOD, LineKind.GUESTS, LineKind.MONEY];

interface Line {
  kind: LineKind;
  text: string;
  /** Phần sau nhãn. Ở câu mở đầu: phần đứng trước, là tên khách nếu có. */
  value: string;
}

/** Biểu tượng, gạch đầu dòng. Giữ dấu mở ngoặc vì combo nằm trong ngoặc. */
const LEADING_MARKS = /^[^\p{L}\p{N}(]+/u;

/** Chữ dựng sẵn: mỗi chữ cái có dấu thành đúng một chữ cái khi bỏ dấu, nên vị trí ở hai bản trùng nhau. */
const tidyLine = (raw: string) => raw.normalize('NFC').replace(/\s+/g, ' ').trim();
export const messageLines = (message: string): string[] => message.split(/\r?\n/).map(tidyLine);

function readLine(text: string): Line {
  const body = text.replace(LEADING_MARKS, '');
  const folded = foldText(body);
  for (const [label, kind] of LABELS) {
    const match = label.exec(folded);
    if (!match) continue;
    const value = kind === LineKind.TICKET ? body : body.slice(match[0].length).replace(/^[\s:：.–-]+/, '');
    return { kind, text, value };
  }
  const header = HEADER.exec(folded);
  if (header) return { kind: LineKind.HEADER, text, value: body.slice(0, header.index) };
  return { kind: LineKind.TEXT, text, value: body };
}

const numbersIn = (text: string) => text.match(/\d+/g) ?? [];

/** Chỉ nhận khi dòng có đúng một số: "2-3 người" và "2 người lớn 1 bé" đều không chắc. */
function readGuestCount(text: string): number | null {
  const numbers = numbersIn(text);
  const count = Number(numbers[0]);
  return numbers.length === 1 && count > 0 ? count : null;
}

const NO_DEPOSIT = /^(khong|chua|0)( coc)?$/;
const CURRENCY = /(vnd|dong|d|₫)$/;
const THOUSANDS = /^(\d+|\d{1,3}(?:[.,]\d{3})+)(k|nghin|ngan)$/;
const MILLIONS = /^(\d+)(?:tr|trieu)(\d{0,3})$/;
const DECIMAL_MILLIONS = /^(\d+)[.,](\d{1,3})(?:tr|trieu)$/;
const PLAIN = /^(\d+|\d{1,3}(?:[.,]\d{3})+)$/;

const digits = (text: string) => Number(text.replace(/[.,]/g, ''));
/** "1tr2" là 1.200.000, "1tr25" là 1.250.000. */
const millions = (whole: string, rest: string) =>
  Number(whole) * 1_000_000 + Number(rest.padEnd(3, '0')) * 1_000;

/** `50k`, `50.000`, `50000đ`, `1tr2` → đồng. Không chắc thì trả null. */
export function readMoney(text: string): number | null {
  const compact = foldText(text).replace(/\s/g, '');
  const amount = compact.replace(CURRENCY, '');
  const thousands = THOUSANDS.exec(amount);
  if (thousands) return digits(thousands[1]!) * 1_000;
  const inMillions = MILLIONS.exec(amount) ?? DECIMAL_MILLIONS.exec(amount);
  if (inMillions) return millions(inMillions[1]!, inMillions[2]!);
  if (!PLAIN.test(amount)) return null;
  const value = digits(amount);
  return value === 0 || value >= BOOKING_MONEY_MIN ? value : null;
}

const readDeposit = (text: string) => (NO_DEPOSIT.test(foldText(text)) ? 0 : readMoney(text));

/** "50k - Cọc: 50k" → hai khoản. */
function splitMoney(text: string): { total: string; deposit: string | null } {
  const match = /[\s,;|(–-]*((tien |da |dat )*coc)\b/.exec(foldText(text));
  if (!match) return { total: text, deposit: null };
  // "chưa cọc", "không cọc": chữ phủ định đứng trước.
  const before = text.slice(0, match.index);
  const negative = /[\s,;|(–-]*(khong|chua)$/.exec(foldText(before));
  if (negative) return { total: before.slice(0, negative.index), deposit: '0' };
  return {
    total: before,
    deposit: text.slice(match.index + match[0].length).replace(/^[\s:：.–-]+|\)$/g, ''),
  };
}

const DATE = /(\d{1,2})\s*[/.]\s*(\d{1,2})(?:\s*[/.]\s*(\d{4}|\d{2}))?(?!\d)|(\d{1,2})-(\d{1,2})-(\d{4})/g;
const CLOCK = /^(\d{1,2})\s*(?:(?:gi[ờo]|h|g)\s*(\d{2})?|:\s*(\d{2}))(?:\s*(\p{L}+))?$/u;
/**
 * Mọi số trong dòng, kèm chữ "giờ", phút và buổi nếu có. Viết sai ("14h030") vẫn là một mốc, không được bỏ qua.
 * Hai số mở đầu một ngày ("14h 18/122", "14h 18-12") không phải là phút.
 */
const NUMBER =
  /\p{L}*\d+(?:(?:\s*(?:gi[ờo]|h|g)(?!\p{L})(?:\s*\d+(?!\d|[/.]\d|-\d+(?!\d|\s*(?:gi[ờo]|h|g|:))|\s*(?:gi[ờo]|h|g|:)))?|\s*(?:gi[ờo]|h|g|:)\s*\d+)(?:\s*(?:sáng|sang|trưa|trua|chiều|chieu|tối|toi|đêm|dem)(?!\p{L}))?)?/gu;
const HAS_UNIT = /\d\s*(?:gi[ờo]|h|g|:)/;
const WEEKDAY = /(?<!\p{L})(?:thứ|thu|t)\s*[2-7](?!\d)/gu;
const NOON = 12;
const AFTERNOON = /^(trưa|trua|chiều|chieu|tối)$/;
const NIGHT = /^(đêm|dem)$/;

/** Giờ theo buổi: 8h tối là 20, 12h đêm là 24. "8h toi" có thể là "tối" hoặc "tới" nên trả null. */
function hourOfDay(hour: number, dayPart = ''): number | null {
  if (hour > NOON) return hour;
  if (NIGHT.test(dayPart)) return hour >= 6 ? hour + NOON : hour;
  if (hour === NOON) return hour;
  if (dayPart === 'toi') return null;
  return AFTERNOON.test(dayPart) && !(hour === 11 && dayPart.startsWith('tr')) ? hour + NOON : hour;
}

/** Ngày có thật, dạng `YYYY-MM-DD`. 31/2 thì trả null. */
function realDate(year: number, month: number, day: number): string | null {
  const at = new Date(Date.UTC(year, month - 1, day));
  return at.getUTCMonth() === month - 1 && at.getUTCDate() === day ? at.toISOString().slice(0, 10) : null;
}

/** Không ghi năm: chọn năm để ngày rơi vào hôm nay đến 60 ngày tới, không có năm nào hợp thì null (BR-18). */
function resolveDate(day: string, month: string, year: string | undefined, today: string): string | null {
  if (year) return realDate(Number(year.padStart(4, '20')), Number(month), Number(day));
  const thisYear = Number(today.slice(0, 4));
  const last = addDays(today, BOOKING_DAYS_AHEAD);
  for (const candidate of [thisYear, thisYear + 1]) {
    const date = realDate(candidate, Number(month), Number(day));
    if (date && date >= today && date <= last) return date;
  }
  return null;
}

/** Phút từ 0 giờ. Giờ viết sai hoặc không có thật thì null. */
function readClock(text: string): number | null {
  const match = CLOCK.exec(text);
  if (!match) return null;
  const minute = Number(match[2] ?? match[3] ?? 0);
  const hour = hourOfDay(Number(match[1]), match[4]);
  if (hour === null) return null;
  const at = hour * HOUR_MINUTES + minute;
  return minute < HOUR_MINUTES && at <= CLOSING_MINUTE ? at : null;
}

/** Các mốc giờ theo thứ tự trong dòng, mốc không đọc được là null. Không rõ số nào là giờ thì trả null. */
function readClocks(text: string): (number | null)[] | null {
  const numbers = (text.replace(DATE, ' , ').replace(WEEKDAY, ' ').match(NUMBER) ?? []).map((part) => ({
    isClock: HAS_UNIT.test(part),
    part,
  }));
  const clocks = numbers.filter(({ isClock }) => isClock);
  // "14 - 18h": còn số khác nên 18h chưa chắc là giờ bắt đầu.
  if (clocks.length > 2 || (clocks.length < 2 && numbers.length > clocks.length)) return null;
  return clocks.map(({ part }) => readClock(part));
}

/** "14h 18/12 - 18h 18/12", "14:00 - 18:30 ngày 18/12/2026", "18/12, 20h đến 24h". */
function readPeriod(
  value: string,
  today: string,
): Pick<Partial<BookingMessage>, 'date' | 'startTime' | 'endTime'> {
  // Giữ dấu: "8h tối" khác "8h tới".
  const text = value.toLowerCase();
  const dates = [...text.matchAll(DATE)].map((m) =>
    resolveDate(m[1] ?? m[4]!, m[2] ?? m[5]!, m[3] ?? m[6], today),
  );
  const [date, lastDate = date] = dates;
  if (dates.length > 2) return {};

  const result: ReturnType<typeof readPeriod> = {};
  if (date) result.date = date;
  const [start, end] = readClocks(text) ?? [];
  const startsInDay = typeof start === 'number' && start < CLOSING_MINUTE;
  if (startsInDay) result.startTime = clockOf(start);
  if (typeof end !== 'number' || !date) return result;
  // 0h là giờ đóng cửa khi thuộc ngày hôm sau, hoặc khi tin chỉ ghi một ngày.
  const nextDay = lastDate === addDays(date, 1);
  const closing = end === 0 && (nextDay || dates.length === 1) ? CLOSING_MINUTE : end;
  const afterStart = !startsInDay || closing > start;
  if (afterStart && (lastDate === date || closing === CLOSING_MINUTE)) result.endTime = clockOf(closing);
  return result;
}

/** Dòng ghi tên khách: ngay trên câu "Shop xác nhận giữ bàn", hoặc dòng đầu tiên khi tin không có câu đó. */
function nameLine(lines: Line[]): number {
  const header = lines.findIndex((line) => line.kind === LineKind.HEADER);
  if (header < 0) return lines[0]?.kind === LineKind.TEXT ? 0 : -1;
  if (lines[header]!.value) return header;
  // Đúng mẫu: dòng đầu là tên, kể cả khi tên giống một nhãn.
  if (header === 1 || lines[header - 1]?.kind === LineKind.TEXT) return header - 1;
  // Sai thứ tự. Dòng chữ ngay sau ghi chú có thể là phần tiếp của ghi chú nên không nhận là tên.
  return lines.findIndex(
    (line, index) => line.kind === LineKind.TEXT && lines[index - 1]?.kind !== LineKind.NOTE,
  );
}
const nameIn = ({ kind, text, value }: Line) =>
  kind === LineKind.HEADER ? value : text.replace(LEADING_MARKS, '') || text;

const unwrap = (text: string) => text.replace(/^\(\s*|\s*\)$/g, '').trim();

/**
 * Đọc tin xác nhận giữ chỗ mà quán gửi cho khách (spec 07 §5). Chấp nhận thiếu biểu tượng, sai thứ tự dòng, không dấu.
 * Chỗ nào không chắc thì bỏ trống và chỉ ra, không đoán. `today`: ngày lịch Việt Nam.
 */
export function readBookingMessage(message: string, today: string): ReadMessageResult {
  const lines = messageLines(message).filter(Boolean).map(readLine);
  const fail = (problem: MessageProblem): ReadMessageResult => ({
    problem,
    values: {},
    missing: [],
    unread: [],
  });
  const nameAt = nameLine(lines);
  const count = (kind: LineKind) =>
    lines.filter((line, index) => line.kind === kind && index !== nameAt).length;
  if (ONCE.some((kind) => count(kind) > 1)) return fail(MessageProblem.MORE_THAN_ONE);

  const values: Partial<BookingMessage> = {};
  const sources = new Map<BookingMessageField, string>();
  const unread: string[] = [];
  const put = <F extends BookingMessageField>(field: F, value: BookingMessage[F] | null, line: Line) => {
    sources.set(field, line.text);
    if (value !== null && value !== '') values[field] = value;
  };

  let inNote = false;
  lines.forEach((line, index) => {
    if (index === nameAt) return put('guestName', nameIn(line), line);
    const continuesNote = inNote && line.kind === LineKind.TEXT;
    inNote = line.kind === LineKind.NOTE || continuesNote;
    switch (line.kind) {
      case LineKind.PERIOD: {
        const period = readPeriod(line.value, today);
        put('date', period.date ?? null, line);
        put('startTime', period.startTime ?? null, line);
        return put('endTime', period.endTime ?? null, line);
      }
      case LineKind.GUESTS:
        return put('guestCount', readGuestCount(line.value), line);
      case LineKind.SEAT:
        return put('seatRequest', line.value, line);
      case LineKind.MONEY: {
        const { total, deposit } = splitMoney(line.value);
        put('total', readMoney(total), line);
        if (deposit !== null) return put('deposit', readDeposit(deposit), line);
        // Tin không nhắc đến cọc: chỉ vào dòng tiền, trừ khi cọc ghi ở dòng riêng.
        if (!sources.has('deposit')) sources.set('deposit', line.text);
        return;
      }
      case LineKind.DEPOSIT:
        return put('deposit', readDeposit(line.value), line);
      case LineKind.TICKET:
        return put('ticketName', unwrap(line.value), line);
      case LineKind.NOTE:
        return put('note', line.value, line);
      case LineKind.TEXT:
        if (continuesNote) values.note = [values.note, line.text].filter(Boolean).join(' ');
        else unread.push(line.text);
    }
  });

  const labelled = [LineKind.PERIOD, LineKind.GUESTS, LineKind.SEAT, LineKind.MONEY].filter(count).length;
  if (labelled < 2) return fail(MessageProblem.NOT_A_BOOKING);
  const missing = REQUIRED.filter((field) => values[field] === undefined).map((field) => ({
    field,
    line: sources.get(field) ?? null,
  }));
  return { problem: null, values, missing, unread };
}

const clockText = (clock: string) => {
  const minute = minuteOfClock(clock);
  const rest = minute % HOUR_MINUTES;
  return `${Math.floor(minute / HOUR_MINUTES)}h${rest ? String(rest).padStart(2, '0') : ''}`;
};
const moneyText = (amount: number) =>
  amount % BOOKING_MONEY_MIN === 0 && amount > 0 ? `${amount / BOOKING_MONEY_MIN}k` : String(amount);

/** Tin gửi khách, đúng mẫu quán đang dùng. Dán lại tin này phải ra đúng nội dung ban đầu (BR-22). */
export function writeBookingMessage(booking: BookingMessage): string {
  const [, month, day] = booking.date.split('-');
  const at = (clock: string) => `${clockText(clock)} ${day}/${month}`;
  // Mẫu gửi cho khách của quán, luôn là tiếng Việt dù nhân viên dùng giao diện tiếng nào.
  return [
    booking.guestName,
    // check-allow i18n-text: mẫu tin của quán
    'Shop xác nhận giữ bàn cho bạn như sau:',
    // check-allow i18n-text: mẫu tin của quán
    `📅 Ngày: ${at(booking.startTime)} - ${at(booking.endTime)}`,
    // check-allow i18n-text: mẫu tin của quán
    `👥 Số khách: ${booking.guestCount} người`,
    // check-allow i18n-text: mẫu tin của quán
    booking.seatRequest && `🏡 Loại bàn: ${booking.seatRequest}`,
    // check-allow i18n-text: mẫu tin của quán
    `💰 Tổng tiền: ${moneyText(booking.total)} - Cọc: ${moneyText(booking.deposit)}`,
    booking.ticketName && `( ${booking.ticketName} )`,
    booking.note && `Note : ${booking.note}`,
  ]
    .filter(Boolean)
    .join('\n');
}

const SAMPLE_GUESTS = 2;
/** Tin mẫu cho người nhập xem và sao chép. Viết bằng chính hàm tạo tin nên luôn đọc lại được. */
export const sampleBookingMessage = (
  today: string,
  ticket: { name: string; price: number } | undefined,
): string =>
  writeBookingMessage({
    // check-allow i18n-text: mẫu tin của quán
    guestName: 'Minh An',
    date: addDays(today, 1),
    startTime: '14:00',
    endTime: '18:00',
    guestCount: SAMPLE_GUESTS,
    // check-allow i18n-text: mẫu tin của quán
    seatRequest: 'Ghế đôi',
    total: SAMPLE_GUESTS * (ticket?.price ?? 25_000),
    deposit: SAMPLE_GUESTS * (ticket?.price ?? 25_000),
    ticketName: ticket?.name ?? '',
    // check-allow i18n-text: mẫu tin của quán
    note: 'gần ổ cắm',
  });
