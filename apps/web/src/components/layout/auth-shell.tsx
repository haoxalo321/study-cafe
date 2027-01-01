import { useTranslations } from 'next-intl';
import Image from 'next/image';
import type { ReactNode } from 'react';
import { PageTitle } from '@/components/common/page-title';
import { cn } from '@/lib/utils';
import { BrandMark, CopyrightNote } from './brand';
import { LocaleSwitch } from './locale-switch';
import workspaceScene from './scene/workspace.svg';
import { StripeBar } from './stripe-bar';

/** Tranh không gian quán, phủ kín khung chứa. Chỉ để trang trí; chuyển động tự tắt khi người dùng bật giảm chuyển động. */
function WorkspaceScene({ className }: { className: string }) {
  return <Image src={workspaceScene} alt="" fill priority className={cn('object-cover', className)} />;
}

/** Bố cục trang trước đăng nhập: cột giới thiệu (màn rộng) hoặc dải tranh (màn hẹp) + khung form. */
export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  const t = useTranslations('auth-shell');
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="bg-sidebar text-sidebar-foreground relative hidden overflow-hidden lg:block">
        {/* Bám theo màn hình: form dài phải cuộn thì tranh vẫn đủ bố cục. */}
        <div className="sticky top-0 flex h-screen flex-col justify-between p-10 xl:p-12">
          <WorkspaceScene className="object-bottom" />
          <div className="relative">
            <BrandMark />
            <h2 className="font-display text-sidebar-strong mt-10 text-4xl leading-tight xl:text-5xl">
              <span className="block">{t('headline.pause')}</span>
              <span className="text-sidebar-heading block">{t('headline.go')}</span>
            </h2>
            <p className="mt-4 max-w-sm text-base leading-relaxed text-balance">{t('intro')}</p>
          </div>
          <CopyrightNote onDark className="relative" />
        </div>
      </aside>
      <main className="bg-canvas relative flex flex-col">
        <div className="absolute top-4 right-4 z-10 lg:top-6 lg:right-6">
          <LocaleSwitch />
        </div>
        <div className="bg-sidebar relative h-44 shrink-0 overflow-hidden lg:hidden">
          <WorkspaceScene className="object-[50%_78%]" />
        </div>
        <div className="mx-auto w-full max-w-sm px-6 py-6 sm:px-0 lg:my-auto">
          <div className="mb-6 lg:hidden">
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
