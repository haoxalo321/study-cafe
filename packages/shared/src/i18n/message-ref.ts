import type labels from '../messages/vi/label.json';
import type validation from '../messages/vi/validation.json';

/**
 * Câu lỗi được ném ra ở nơi không biết người đọc dùng ngôn ngữ nào (schema, domain, application) nên chỉ mang **mã câu
 * và biến**, dạng chuỗi `@@<mã>|<biến JSON>`. Nơi hiển thị dịch bằng `readMessage`: web ở ô nhập, API ở
 * `AllExceptionsFilter`.
 */
const PREFIX = '@@';
const SEPARATOR = '|';

/**
 * Biến là chữ người dùng nhập thì giữ nguyên. Biến là câu khác (vd tên quyền, câu lỗi của một ô) thì bọc `ref`: mã câu
 * hoặc cả chuỗi `messageRef`; nhiều câu thì nối bằng dấu phẩy.
 */
export type MessageValue = string | number | { ref: string | string[] };
export type MessageValues = Record<string, MessageValue>;

export function messageRef(key: string, values?: MessageValues): string {
  return values ? `${PREFIX}${key}${SEPARATOR}${JSON.stringify(values)}` : `${PREFIX}${key}`;
}

/** Câu kiểm tra dữ liệu, ở `messages/<ngôn ngữ>/validation.json`. */
export const validationText = (key: keyof typeof validation, values?: MessageValues): string =>
  messageRef(`validation.${key}`, values);

/** Nhãn enum làm biến của một câu. */
export const labelRef = <G extends keyof typeof labels>(
  group: G,
  value: keyof (typeof labels)[G] & string,
) => ({
  ref: `label.${group}.${value}`,
});

/** Không có câu ứng với mã thì trả null. */
export type Translate = (key: string, values?: Record<string, string | number>) => string | null;

/**
 * Chuỗi mang mã câu → câu đã dịch. Chuỗi thường (câu API đã dịch, chữ người dùng nhập) giữ nguyên, kể cả khi người dùng
 * cố ý nhập chữ bắt đầu bằng `@@`.
 */
export function readMessage(text: string, translate: Translate): string {
  if (!text.startsWith(PREFIX)) return text;
  const end = text.indexOf(SEPARATOR);
  if (end < 0) return translate(text.slice(PREFIX.length)) ?? text;
  const values = parseValues(text.slice(end + SEPARATOR.length));
  if (!values) return text;
  const shown = Object.entries(values).map(([name, value]) => [name, shownValue(value, translate)] as const);
  return translate(text.slice(PREFIX.length, end), Object.fromEntries(shown)) ?? text;
}

function parseValues(json: string): MessageValues | null {
  try {
    const values: unknown = JSON.parse(json);
    return values && typeof values === 'object' ? (values as MessageValues) : null;
  } catch {
    return null;
  }
}

function shownValue(value: MessageValue, translate: Translate): string | number {
  if (typeof value !== 'object') return value;
  return [value.ref]
    .flat()
    .map((key) => (key.startsWith(PREFIX) ? readMessage(key, translate) : (translate(key) ?? key)))
    .join(', ');
}
