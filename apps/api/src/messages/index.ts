import { type Locale, SHARED_MESSAGES } from '@cafe/shared';
import accountsEn from './en/accounts.json' with { type: 'json' };
import authEn from './en/auth.json' with { type: 'json' };
import bookingsEn from './en/bookings.json' with { type: 'json' };
import commonEn from './en/common.json' with { type: 'json' };
import emailsEn from './en/emails.json' with { type: 'json' };
import floorPlanEn from './en/floor-plan.json' with { type: 'json' };
import priceListEn from './en/price-list.json' with { type: 'json' };
import accountsVi from './vi/accounts.json' with { type: 'json' };
import authVi from './vi/auth.json' with { type: 'json' };
import bookingsVi from './vi/bookings.json' with { type: 'json' };
import commonVi from './vi/common.json' with { type: 'json' };
import emailsVi from './vi/emails.json' with { type: 'json' };
import floorPlanVi from './vi/floor-plan.json' with { type: 'json' };
import priceListVi from './vi/price-list.json' with { type: 'json' };

/** Câu của API: lỗi, email. Một tệp cho mỗi module. */
const vi = {
  accounts: accountsVi,
  auth: authVi,
  bookings: bookingsVi,
  common: commonVi,
  emails: emailsVi,
  'floor-plan': floorPlanVi,
  'price-list': priceListVi,
};
const en = {
  accounts: accountsEn,
  auth: authEn,
  bookings: bookingsEn,
  common: commonEn,
  emails: emailsEn,
  'floor-plan': floorPlanEn,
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
