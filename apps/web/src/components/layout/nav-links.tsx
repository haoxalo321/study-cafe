'use client';

import { ChevronDown, Pin, PinOff } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef } from 'react';
import { activeNavItem, type NavItem, type NavSection, visibleSections } from '@/config/navigation';
import { useCurrentUser } from '@/lib/auth/current-user-context';
import { useNavPreferences } from '@/lib/nav-preferences';
import { cn } from '@/lib/utils';

/** Menu ngắn thấy hết trong một màn: không cần gập nhóm hay ghim. */
const LONG_MENU_ITEMS = 8;

const HEADING =
  'text-sidebar-heading flex min-h-7 items-center gap-2 rounded-md px-3 text-[11px] font-semibold tracking-wider uppercase';
const FOCUS = 'focus-visible:ring-sidebar-ring outline-none focus-visible:ring-2';

/** Menu bên trái. Menu dài: nhóm gập được và vẫn hiện mục đang mở; mục đã ghim chuyển lên nhóm đầu. */
export function NavLinks() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const baseId = useId();
  const { id: userId, permissions } = useCurrentUser();
  const { pinned, open, togglePin, setOpen } = useNavPreferences(userId);
  const sections = visibleSections(permissions);
  const active = activeNavItem(sections, pathname)?.href;
  const items = sections.flatMap((s) => s.items);
  const long = items.length >= LONG_MENU_ITEMS;
  // Trang chủ luôn đứng đầu nên không ghim.
  const canPin = (item: NavItem) => long && !item.exact;
  const isPinned = (item: NavItem) => canPin(item) && pinned.includes(item.href);
  const pinnedItems = pinned.flatMap((href) => items.filter((item) => item.href === href && canPin(item)));

  // Màn thấp, menu dài phải cuộn: luôn để lộ mục đang mở.
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const row = (item: NavItem) => {
    const { href, label, icon: Icon } = item;
    const name = t(`item.${label}`);
    const pinnedNow = isPinned(item);
    const PinIcon = pinnedNow ? PinOff : Pin;
    return (
      <li key={href} className="group/row relative flex items-center">
        <Link
          href={href}
          aria-current={href === active ? 'page' : undefined}
          className={cn(
            'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-1.5 text-sm transition-colors',
            FOCUS,
            canPin(item) && 'pr-9 pointer-coarse:pr-11',
            href === active &&
              'bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary font-medium shadow-[inset_3px_0_0_var(--sidebar-heading)]',
          )}
        >
          <Icon className="size-4 shrink-0" aria-hidden />
          <span className="flex-1">{name}</span>
        </Link>
        {/* Nút đứng cạnh link, không lồng trong link. */}
        {canPin(item) && (
          <button
            type="button"
            aria-label={t(pinnedNow ? 'unpin' : 'pin', { item: name })}
            title={t(pinnedNow ? 'unpinHint' : 'pinHint')}
            onClick={() => togglePin(href)}
            className={cn(
              'text-sidebar-foreground/70 hover:text-sidebar-accent-foreground hover:bg-sidebar-accent absolute right-1.5 grid size-6 place-items-center rounded-md transition-opacity pointer-coarse:right-0 pointer-coarse:size-10',
              'opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100',
              FOCUS,
            )}
          >
            <PinIcon className="size-3.5" aria-hidden />
          </button>
        )}
      </li>
    );
  };

  const group = ({ title, startsClosed }: NavSection, all: NavItem[]) => {
    const rest = all.filter((item) => !isPinned(item));
    if (rest.length === 0) return null;
    // Nhóm chỉ có một mục thì tiêu đề nhóm không nói thêm điều gì.
    if (!title || all.length === 1)
      return (
        <ul key={title ?? 'top'} className="flex flex-col gap-0.5">
          {rest.map(row)}
        </ul>
      );
    const headingId = `${baseId}-${title}`;
    const listId = `${headingId}-list`;
    const isOpen = !long || (open[title] ?? !startsClosed);
    const shown = isOpen ? rest : rest.filter((item) => item.href === active);
    const heading = t(`section.${title}`);
    return (
      <div key={title} role="group" aria-labelledby={headingId} className="flex flex-col gap-0.5">
        {long ? (
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={listId}
            onClick={() => setOpen(title, !isOpen)}
            className={cn(
              HEADING,
              FOCUS,
              'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground w-full text-left transition-colors',
            )}
          >
            <span id={headingId} className="flex-1">
              {heading}
            </span>
            <ChevronDown
              className={cn('size-3.5 shrink-0 transition-transform', !isOpen && '-rotate-90')}
              aria-hidden
            />
          </button>
        ) : (
          <div id={headingId} className={HEADING}>
            {heading}
          </div>
        )}
        <ul id={listId} className="flex flex-col gap-0.5" hidden={shown.length === 0}>
          {shown.map(row)}
        </ul>
      </div>
    );
  };

  const [top, ...others] = sections;
  return (
    <nav ref={navRef} aria-label={t('label')} className="flex flex-col gap-3">
      {top && group(top, top.items)}
      {pinnedItems.length > 0 && (
        <div role="group" aria-labelledby={`${baseId}-pinned`} className="flex flex-col gap-0.5">
          <div id={`${baseId}-pinned`} className={HEADING}>
            {t('section.pinned')}
          </div>
          <ul className="flex flex-col gap-0.5">{pinnedItems.map(row)}</ul>
        </div>
      )}
      {others.map((section) => group(section, section.items))}
    </nav>
  );
}
