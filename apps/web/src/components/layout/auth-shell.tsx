import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { PageTitle } from '@/components/common/page-title';
import { BrandLogo, BrandMark, CopyrightNote } from './brand';
import { LocaleSwitch } from './locale-switch';
import { StripeBar } from './stripe-bar';

/** Bố cục trang trước đăng nhập: cột giới thiệu (màn rộng) + khung form. */
export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  const t = useTranslations('auth-shell');
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="bg-sidebar text-sidebar-foreground dot-grid relative hidden flex-col justify-between overflow-hidden p-12 lg:flex">
        <BrandLogo className="size-40" />
        <h2 className="font-display text-sidebar-strong max-w-md text-4xl leading-tight text-balance">
          {t('headline')}
        </h2>
        <CopyrightNote onDark />
      </aside>
      <main className="bg-canvas flex flex-col items-center p-6">
        <div className="self-end">
          <LocaleSwitch />
        </div>
        <div className="my-auto w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <BrandMark light />
          </div>
          <PageTitle title={title} />
          <h1 className="font-display text-2xl tracking-tight">{title}</h1>
          <div className="bg-card mt-5 overflow-hidden rounded-xl border shadow-sm">
            <StripeBar />
            <div className="p-6">{children}</div>
          </div>
          {/* Màn hẹp không có cột giới thiệu (chứa bản quyền) → hiện dưới form. */}
          <CopyrightNote className="mt-6 text-center lg:hidden" />
        </div>
      </main>
    </div>
  );
}
