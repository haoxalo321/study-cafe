'use client';

import * as React from 'react';
import { cn } from 'cn';
import { Dialog as DialogPrimitive } from 'radix-ui';

import { Button } from '@/components/ui/button';
import { useReturnFocus } from '@/lib/hooks/use-return-focus';
import { XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';

function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        'fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0',
        className,
      )}
      {...props}
    />
  );
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean;
}) {
  const t = useTranslations('common');
  const returnFocus = useReturnFocus();
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        {...returnFocus}
        className={cn(
          // < 640px gần full màn hình, nội dung dài cuộn trong hộp. Đầu và chân hộp đứng yên
          // khi cuộn: xếp bằng flex vì ô của grid giữ `sticky` trong hàng của nó; `scroll-p*` để ô đang nhập không bị che.
          'fixed top-1/2 left-1/2 z-50 flex flex-col scroll-pt-14 scroll-pb-20 *:shrink-0 max-h-[calc(100dvh-1rem)] w-full max-w-[calc(100%-1rem)] -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto overscroll-contain *:min-w-0 rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 outline-none sm:max-h-[calc(100dvh-4rem)] sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          // Đứng cuối trong DOM để con trỏ vào ô nhập trước, hiển thị ở góc trên và không cuộn theo nội dung.
          <div className="sticky top-0 z-20 order-first -mb-4 h-0 self-end">
            <DialogPrimitive.Close data-slot="dialog-close" asChild>
              <Button
                variant="ghost"
                className="bg-popover absolute -top-2 -right-2 max-sm:size-10"
                size="icon-sm"
              >
                <XIcon />
                <span className="sr-only">{t('close')}</span>
              </Button>
            </DialogPrimitive.Close>
          </div>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        'sticky -top-4 z-10 -mx-4 -mt-4 -mb-3 flex flex-col gap-2 rounded-t-xl bg-popover pt-4 pr-12 pb-3 pl-4',
        className,
      )}
      {...props}
    />
  );
}

/** Chân hộp thoại: luôn nằm trong tầm mắt khi nội dung dài, có sẵn nút Hủy đứng trước nút chính. */
function DialogFooter({
  className,
  showCancelButton = true,
  children,
  ...props
}: React.ComponentProps<'div'> & {
  /** `false` khi hộp chỉ báo kết quả và đã có nút Đóng riêng. */
  showCancelButton?: boolean;
}) {
  const t = useTranslations('common');
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        // Nền mờ phủ lên nền đặc: nội dung cuộn bên dưới không lộ qua chân hộp.
        'sticky -bottom-4 z-10 -mx-4 -mb-4 flex flex-wrap items-center gap-2 rounded-b-xl border-t bg-popover bg-linear-to-r from-muted/50 to-muted/50 p-4 *:grow sm:justify-end sm:*:grow-0',
        className,
      )}
      {...props}
    >
      {showCancelButton && (
        <DialogPrimitive.Close asChild>
          <Button type="button" variant="outline">
            {t('cancel')}
          </Button>
        </DialogPrimitive.Close>
      )}
      {children}
    </div>
  );
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn('font-heading text-base leading-none font-medium', className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        'text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground',
        className,
      )}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
