import { DEFAULT_LOCALE, type Locale } from '@cafe/shared';
import type label from '@cafe/shared/messages/vi/label.json';
import type validation from '@cafe/shared/messages/vi/validation.json';
import type app from '../../../messages/vi/app.json';
import type common from '../../../messages/vi/common.json';
import type nav from '../../../messages/vi/nav.json';
import type auth from '../../../messages/vi/auth.json';
import type authShell from '../../../messages/vi/auth-shell.json';
import type home from '../../../messages/vi/home.json';
import type bookings from '../../../messages/vi/bookings.json';
import type accounts from '../../../messages/vi/accounts.json';
import type floorPlan from '../../../messages/vi/floor-plan.json';
import type priceList from '../../../messages/vi/price-list.json';
import type auditLog from '../../../messages/vi/audit-log.json';
import type securityLog from '../../../messages/vi/security-log.json';
import type emailLog from '../../../messages/vi/email-log.json';

/** Một nhóm câu = một tệp trong `messages/<ngôn ngữ>/`, đặt theo thư mục `features/`. Tiếng Việt là bản gốc. */
export interface Messages {
  /** Tên hệ thống, trang lỗi: có ở mọi trang, kể cả khi layout gốc hỏng. */
  app: typeof app;
  common: typeof common;
  /** Menu và khung trang. */
  nav: typeof nav;
  auth: typeof auth;
  /** Chỉ dựng ở server, không gửi xuống trình duyệt. */
  'auth-shell': typeof authShell;
  home: typeof home;
  bookings: typeof bookings;
  accounts: typeof accounts;
  'floor-plan': typeof floorPlan;
  'price-list': typeof priceList;
  'audit-log': typeof auditLog;
  'security-log': typeof securityLog;
  'email-log': typeof emailLog;
  /** Nhãn của các giá trị enum. Trình duyệt chỉ nhận nhóm con khai báo ở `MessagesProvider`. */
  label: typeof label;
  /** Câu kiểm tra ô nhập, dùng chung với API. */
  validation: typeof validation;
}
export type Namespace = keyof Messages;
const NAMESPACES: Record<Namespace, true> = {
  app: true,
  common: true,
  nav: true,
  auth: true,
  'auth-shell': true,
  home: true,
  bookings: true,
  accounts: true,
  'floor-plan': true,
  'price-list': true,
  'audit-log': true,
  'security-log': true,
  'email-log': true,
  label: true,
  validation: true,
};

declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: Messages;
  }
}

/** Nhóm câu dùng chung với API, nằm ở `packages/shared`. */
const SHARED_NAMESPACES: ReadonlySet<string> = new Set<Namespace>(['label', 'validation']);

type MessageTree = { [key: string]: string | MessageTree };

async function readFile(locale: Locale, namespace: string): Promise<MessageTree> {
  const file = SHARED_NAMESPACES.has(namespace)
    ? await import(`@cafe/shared/messages/${locale}/${namespace}.json`)
    : await import(`../../../messages/${locale}/${namespace}.json`);
  return file.default as MessageTree;
}

/** Câu thiếu bản dịch thì dùng bản gốc, không hiện mã câu. */
function withFallback(base: MessageTree, translated: MessageTree): MessageTree {
  return Object.fromEntries(
    Object.entries(base).map(([key, original]) => {
      const value = translated[key];
      if (typeof original === 'string') return [key, typeof value === 'string' ? value : original];
      return [key, withFallback(original, typeof value === 'object' ? value : {})];
    }),
  );
}

async function loadNamespace(locale: Locale, namespace: string): Promise<MessageTree> {
  if (locale === DEFAULT_LOCALE) return readFile(locale, namespace);
  const [base, translated] = await Promise.all([
    readFile(DEFAULT_LOCALE, namespace),
    readFile(locale, namespace),
  ]);
  return withFallback(base, translated);
}

async function loadAll(locale: Locale): Promise<Messages> {
  const entries = Object.keys(NAMESPACES).map(
    async (namespace) => [namespace, await loadNamespace(locale, namespace)] as const,
  );
  return Object.fromEntries(await Promise.all(entries)) as unknown as Messages;
}

const loaded = new Map<Locale, Promise<Messages>>();

/**
 * Mọi nhóm câu của một ngôn ngữ, chỉ dùng ở server. Trình duyệt nhận từng nhóm qua `MessagesProvider`. Câu không đổi
 * trong lúc chạy nên chỉ ghép một lần cho mỗi ngôn ngữ (máy dev nạp lại khi sửa tệp).
 */
export function loadMessages(locale: Locale): Promise<Messages> {
  let messages = loaded.get(locale);
  if (!messages) loaded.set(locale, (messages = loadAll(locale)));
  return messages;
}
