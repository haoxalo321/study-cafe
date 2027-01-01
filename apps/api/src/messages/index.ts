import { type Locale, SHARED_MESSAGES } from '@cafe/shared';
import accountsEn from './en/accounts.json' with { type: 'json' };
import authEn from './en/auth.json' with { type: 'json' };
import commonEn from './en/common.json' with { type: 'json' };
import emailsEn from './en/emails.json' with { type: 'json' };
import priceListEn from './en/price-list.json' with { type: 'json' };
import accountsVi from './vi/accounts.json' with { type: 'json' };
import authVi from './vi/auth.json' with { type: 'json' };
import commonVi from './vi/common.json' with { type: 'json' };
import emailsVi from './vi/emails.json' with { type: 'json' };
import priceListVi from './vi/price-list.json' with { type: 'json' };

/** Câu của API: lỗi, email. Một tệp cho mỗi module. */
const vi = {
  accounts: accountsVi,
  auth: authVi,
  common: commonVi,
  emails: emailsVi,
  'price-list': priceListVi,
};
const en = {
  accounts: accountsEn,
  auth: authEn,
  common: commonEn,
  emails: emailsEn,
  'price-list': priceListEn,
} satisfies typeof vi;

export const MESSAGES = {
  vi: { ...SHARED_MESSAGES.vi, ...vi },
  en: { ...SHARED_MESSAGES.en, ...en },
} satisfies Record<Locale, unknown>;

type Leaves<T> = { [K in keyof T & string]: T[K] extends string ? K : `${K}.${Leaves<T[K]>}` }[keyof T &
  string];
/** Mã của một câu, vd `common.http.busy`. Gõ sai thì không biên dịch được. */
export type ApiMessageKey = Leaves<typeof vi>;
