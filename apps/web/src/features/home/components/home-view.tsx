'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { IconTile } from '@/components/common/icon-tile';
import { PageHeader } from '@/components/common/page-header';
import { visibleSections } from '@/config/navigation';
import { useCurrentUser } from '@/lib/auth/current-user-context';

/** Trang chủ: lời chào và lối vào các mục người này dùng được. */
export function HomeView() {
  const t = useTranslations('home');
  const label = useTranslations('label');
  const nav = useTranslations('nav');
  const { fullName, role, permissions } = useCurrentUser();
  const items = visibleSections(permissions)
    .flatMap((section) => section.items)
    .filter((item) => !item.exact);

  return (
    <>
      <PageHeader eyebrow={label(`role.${role}`)} title={t('greeting', { name: fullName })} />
      {items.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ href, label: name, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="bg-card hover-lift focus-visible:ring-ring/50 flex h-full items-center gap-4 rounded-xl border p-5 outline-none focus-visible:ring-3"
              >
                <IconTile className="bg-accent text-primary size-11 rounded-lg">
                  <Icon className="size-5" aria-hidden />
                </IconTile>
                <span className="flex-1 font-semibold">{nav(`item.${name}`)}</span>
                <ChevronRight className="text-muted-foreground size-5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="bg-card text-muted-foreground rounded-xl border p-5 text-sm">{t('empty')}</div>
      )}
    </>
  );
}
