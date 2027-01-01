import { type BookingMessageField, messageLines, readBookingMessage } from './booking-message.js';

/** Gợi ý sửa một dòng của tin (spec 07 BR-19a). Chỉ để người dùng chọn, không tự áp dụng. */
export interface MessageFix {
  line: string;
  fixed: string;
  /** Cả tin sau khi sửa dòng đó. */
  message: string;
}

/** Ngày và thứ: giữ nguyên khi sửa giờ. */
const DATE = /\d{1,2}\s*[/.]\s*\d{1,2}(?:\s*[/.]\s*(?:\d{4}|\d{2}))?(?!\d)|\d{1,2}-\d{1,2}-\d{4}/;
const DATES = new RegExp(DATE, 'g');
// check-allow i18n-text: cách viết giờ trong tin của khách
const UNIT = 'giờ|gio|h|g|:';
const TIME_PARTS = new RegExp(
  // check-allow i18n-text: cách viết thứ trong tin của khách
  `(${DATE.source}|(?:thứ|thu|t)\\s*[2-7](?!\\d))|(?<!\\d)(\\d{1,2})(${UNIT})(\\d+)|(?<!\\d)(\\d{1,4})(?!\\d|\\s*(?:${UNIT}))`,
  'giu',
);
const CLOCKS = new RegExp(`(?<!\\d)(\\d{1,2})\\s*(?:${UNIT})(\\d{2})?`, 'giu');

/** "030", "300", "3" → "30". */
function repairMinute(minute: string): string {
  if (minute.length === 1) return minute.padEnd(2, '0');
  if (minute.length === 3) return minute.startsWith('0') ? minute.slice(1) : minute.replace(/0$/, '');
  return minute;
}

/** "14.30" → "14h30". Số sau dấu chấm không thể là tháng nên chắc chắn là phút. */
const DOTTED_CLOCK = /(?<![\d/.])(\d{1,2})\.(00|1[3-9]|[2-5]\d)(?![\d/.])/g;
/** "14h030" → "14h30", "1430" → "14h30", "14" → "14h". */
const repairClocks = (line: string) =>
  line
    .replace(DOTTED_CLOCK, '$1h$2')
    .replace(TIME_PARTS, (text, kept?: string, hour?: string, unit?: string, minute?: string) => {
      if (kept) return text;
      if (minute) return `${hour}${unit}${repairMinute(minute)}`;
      return text.length > 2 ? `${text.slice(0, -2)}h${text.slice(-2)}` : `${text}h`;
    });

/** Thay lần lượt từng đoạn khớp `pattern`. */
function replaceEach(line: string, pattern: RegExp, values: readonly string[]): string {
  let index = 0;
  return line.replace(pattern, (text) => values[index++] ?? text);
}

/** "14h - 6h" → "14h - 18h". */
function endInAfternoon(line: string): string {
  const [start, end] = [...line.matchAll(CLOCKS)];
  if (!start || !end) return line;
  const hour = Number(end[1]) + 12;
  return replaceEach(line, CLOCKS, [start[0], end[0].replace(/^\d+/, String(hour))]);
}

const swapTwo = (line: string, pattern: RegExp) =>
  replaceEach(line, pattern, (line.match(pattern) ?? []).slice(0, 2).reverse());
/** Hai ngày khác nhau: dùng chung ngày thứ `index`. */
function sameDate(line: string, index: 0 | 1): string {
  const date = line.match(DATES)?.[index];
  return date ? replaceEach(line, DATES, [date, date]) : line;
}

function periodFixes(line: string): string[] {
  const repaired = repairClocks(line);
  return [
    repaired,
    endInAfternoon(repaired),
    swapTwo(repaired, CLOCKS),
    sameDate(repaired, 0),
    sameDate(repaired, 1),
  ];
}

/** "Cọc: 50" → "Cọc: 50k". */
const moneyFixes = (line: string) => [
  line.replace(
    /(?<![\p{L}\d.,])([1-9]\d{0,2})(?:\s*(?:đồng|dong|vnđ|vnd|đ|d))?(?![\p{L}\d]|[.,]\d|\s*(?:k|nghìn|nghin|ngàn|ngan|tr|triệu|trieu)(?!\p{L}))/giu,
    '$1k',
  ),
];

const FIXES: Partial<Record<BookingMessageField, (line: string) => string[]>> = {
  date: periodFixes,
  startTime: periodFixes,
  endTime: periodFixes,
  total: moneyFixes,
  deposit: moneyFixes,
};

/**
 * Mỗi dòng chưa đọc được có nhiều nhất một gợi ý. Chỉ gợi ý khi đọc lại dòng đã sửa thì đủ thông tin,
 * nên không có gợi ý nào dẫn đến một lỗi khác.
 */
export function suggestMessageFixes(message: string, today: string): MessageFix[] {
  const lines = messageLines(message);
  const { missing } = readBookingMessage(message, today);
  const broken = new Map(missing.flatMap(({ field, line }) => (line ? [[line, field] as const] : [])));
  return [...broken].flatMap(([line, field]) => {
    const at = lines.indexOf(line);
    for (const fixed of FIXES[field]?.(line) ?? []) {
      if (fixed === line) continue;
      const whole = lines.map((old, index) => (index === at ? fixed : old)).join('\n');
      const again = readBookingMessage(whole, today);
      if (!again.problem && !again.missing.some((left) => left.line === fixed))
        return [{ line, fixed, message: whole }];
    }
    return [];
  });
}

/** Tách dòng đã sửa thành phần giữ nguyên, phần thay đổi, phần giữ nguyên. Cắt theo từ để dễ đọc. */
export function changedPart({ line, fixed }: Pick<MessageFix, 'line' | 'fixed'>): [string, string, string] {
  const before = line.split(' ');
  const after = fixed.split(' ');
  const shortest = Math.min(before.length, after.length);
  let head = 0;
  while (head < shortest && before[head] === after[head]) head++;
  let tail = 0;
  while (tail < shortest - head && before.at(-1 - tail) === after.at(-1 - tail)) tail++;
  const end = after.length - tail;
  return [after.slice(0, head).join(' '), after.slice(head, end).join(' '), after.slice(end).join(' ')];
}
