'use client';

import { type Locale, LOCALE_NAME, LOCALES } from '@cafe/shared';
import { Check, ChevronDown, Languages } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { askDiscard } from '@/lib/ask-discard';
import { useChangeLocale } from '@/lib/i18n/use-change-locale';

/** Ô trình duyệt hay tự điền: không tính là đang gõ dở. */
const AUTOFILLED = ['username', 'current-password'];

/** Ô chọn, ô bật tắt không phải chữ gõ vào; ô tìm kiếm đã nằm trong địa chỉ trang nên không mất. */
const TYPED_FIELDS = 'main input:not([type=checkbox], [type=radio], [type=search]), main textarea';

/** Đổi ngôn ngữ dựng lại cả trang nên ô đang gõ dở sẽ trống. */
const hasTypedText = () =>
  [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(TYPED_FIELDS)].some(
    (field) => field.checkVisibility() && !AUTOFILLED.includes(field.autocomplete) && field.value !== '',
  );

/** Đổi ngôn ngữ, hỏi lại khi trang đang có chữ gõ dở. */
export function useChooseLocale({ signedIn }: { signedIn: boolean }) {
  const current = useLocale();
  const t = useTranslations('common.language');
  const { change, pending } = useChangeLocale({ signedIn });

  async function choose(locale: Locale) {
    if (locale === current) return;
    if (!hasTypedText() || (await askDiscard(t('losesText')))) change(locale);
  }
  return { choose, pending };
}

/** Chọn ngôn ngữ ở trang chưa đăng nhập và trang tài khoản. Tên ngôn ngữ viết bằng chính ngôn ngữ đó, không dùng cờ. */
export function LocaleSwitch({ signedIn = false }: { signedIn?: boolean }) {
  const current = useLocale();
  const t = useTranslations('common.language');
  const { choose, pending } = useChooseLocale({ signedIn });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          aria-label={t('label', { name: LOCALE_NAME[current] })}
        >
          <Languages aria-hidden />
          {LOCALE_NAME[current]}
          <ChevronDown aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {LOCALES.map((locale) => (
          <DropdownMenuItem key={locale} lang={locale} onSelect={() => void choose(locale)}>
            {LOCALE_NAME[locale]}
            {locale === current && <Check className="ml-auto size-4" aria-hidden />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
