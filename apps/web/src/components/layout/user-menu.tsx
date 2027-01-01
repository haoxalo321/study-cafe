'use client';

import { type CurrentUser, LOCALE_NAME, LOCALES } from '@cafe/shared';
import { ChevronDown, CircleUser, Keyboard, LogOut } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ROUTES } from '@/config/routes';
import { useLogout } from '@/features/auth';
import { initialsOf } from '@/lib/format';
import { openKeyboardShortcuts } from './keyboard-shortcuts';
import { useChooseLocale } from './locale-switch';

const LANGUAGE_LABEL_ID = 'user-menu-language';

export function UserMenu({ user }: { user: CurrentUser }) {
  const t = useTranslations('nav.user');
  const label = useTranslations('label');
  const locale = useLocale();
  const { choose, pending: changingLocale } = useChooseLocale({ signedIn: true });
  const { logout, pending } = useLogout();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="hover:bg-muted focus-visible:ring-ring/50 flex min-h-10 shrink-0 items-center gap-3 rounded-lg p-1 text-left outline-none focus-visible:ring-3 sm:py-1.5 sm:pr-2 sm:pl-1.5">
        {/* Tên nút = tên + vai trò (khớp chữ hiển thị — WCAG 2.5.3); màn hẹp chỉ thấy chữ viết tắt, tên vẫn đọc được. */}
        <span
          aria-hidden
          className="bg-primary/10 text-primary grid size-8 place-items-center rounded-full text-xs font-semibold"
        >
          {initialsOf(user.fullName)}
        </span>
        <span className="sr-only md:not-sr-only md:block">
          <span className="block text-sm leading-tight font-medium">{user.fullName}</span>
          <span className="text-muted-foreground block text-xs leading-tight">
            {label(`role.${user.role}`)}
          </span>
        </span>
        <ChevronDown className="text-muted-foreground hidden size-4 sm:block" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 max-w-[calc(100vw-1rem)]">
        <DropdownMenuLabel className="font-normal">
          <div className="text-sm font-medium">{user.fullName}</div>
          <div className="text-muted-foreground text-xs">{label(`role.${user.role}`)}</div>
          <div className="text-muted-foreground truncate text-xs">{user.email}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={ROUTES.ACCOUNT}>
            <CircleUser aria-hidden />
            {t('account')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={openKeyboardShortcuts}>
          <Keyboard aria-hidden />
          {t('keys')}
          <kbd className="bg-muted ml-auto rounded border px-1.5 font-mono text-[11px]">?</kbd>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel id={LANGUAGE_LABEL_ID} className="text-muted-foreground text-xs font-medium">
          {t('language')}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={locale} aria-labelledby={LANGUAGE_LABEL_ID}>
          {LOCALES.map((value) => (
            <DropdownMenuRadioItem
              key={value}
              value={value}
              lang={value}
              disabled={changingLocale}
              onSelect={() => void choose(value)}
            >
              {LOCALE_NAME[value]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled={pending} onSelect={() => void logout()}>
          <LogOut aria-hidden />
          {t(pending ? 'signingOut' : 'signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
