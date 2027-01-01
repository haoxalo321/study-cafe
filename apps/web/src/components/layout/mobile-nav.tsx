'use client';

import { Menu } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type MouseEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { BrandMark, SidebarFooter } from './brand';
import { NavLinks } from './nav-links';

/** Menu dạng ngăn kéo cho màn < 1024px. Chọn 1 mục → tự đóng. */
export function MobileNav() {
  const t = useTranslations('nav');
  const tApp = useTranslations('app');
  const [open, setOpen] = useState(false);

  // Bấm vào bất kỳ link nào trong menu → đóng ngăn kéo (không sửa NavLinks).
  const closeOnLink = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('a')) setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="size-11 lg:hidden" aria-label={t('open')}>
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent className="bg-sidebar text-sidebar-foreground">
        <SheetTitle className="sr-only">{t('menu')}</SheetTitle>
        <SheetDescription className="sr-only">{tApp('tagline')}</SheetDescription>
        {/* Chừa bên phải cho nút đóng của ngăn kéo. */}
        <div className="border-sidebar-border flex min-h-16 shrink-0 items-center border-b py-2 pr-12 pl-4">
          <BrandMark />
        </div>
        {/* Vùng bấm ≥ 44px trên cảm ứng. */}
        <div className="flex-1 overflow-y-auto px-3 py-5 [&_a]:min-h-11" onClick={closeOnLink}>
          <NavLinks />
        </div>
        <SidebarFooter />
      </SheetContent>
    </Sheet>
  );
}
