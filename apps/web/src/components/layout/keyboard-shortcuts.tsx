'use client';

import { useTranslations } from 'next-intl';
import { Fragment, useEffect, useState } from 'react';
import { RECORD_KEY } from '@/components/common/record-pager';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { Messages } from '@/lib/i18n/messages';
import { isPlainShortcut } from '@/lib/keyboard';

/** `?` mở bảng phím tắt (quy ước của GitHub, Gmail, Linear). */
const HELP_KEY = '?';
/** Mở từ nơi khác (menu tài khoản) mà không cần chia sẻ state. */
const OPEN_EVENT = 'cafe:open-shortcuts';

export function openKeyboardShortcuts() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

type Keys = Messages['nav']['keys'];

interface ShortcutGroup {
  title: keyof Keys['group'];
  items: { keys: string[][]; label: keyof Keys['item'] }[];
}

const GROUPS: ShortcutGroup[] = [
  {
    title: 'detail',
    items: [
      { keys: [[RECORD_KEY.NEXT.toUpperCase()]], label: 'next' },
      { keys: [[RECORD_KEY.PREV.toUpperCase()]], label: 'previous' },
    ],
  },
  {
    title: 'general',
    items: [
      { keys: [['Tab']], label: 'skip' },
      { keys: [['Esc']], label: 'close' },
      { keys: [[HELP_KEY]], label: 'help' },
    ],
  },
];

/** Bảng phím tắt: bấm `?` ở bất kỳ đâu (trừ khi đang gõ) hoặc chọn "Phím tắt" trong menu tài khoản. */
export function KeyboardShortcuts() {
  const t = useTranslations('nav');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // `?` cần Shift — isPlainShortcut không xét Shift nên dùng được.
      if (event.key !== HELP_KEY || !isPlainShortcut(event)) return;
      event.preventDefault();
      setOpen(true);
    };
    const onOpen = () => setOpen(true);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('user.keys')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-5">
          {GROUPS.map((group) => (
            <section key={group.title}>
              <h3 className="text-muted-foreground mb-2 text-xs font-semibold uppercase">
                {t(`keys.group.${group.title}`)}
              </h3>
              <dl className="divide-y">
                {group.items.map((item) => (
                  <div key={item.label} className="flex items-center justify-between gap-4 py-2">
                    <dt className="text-sm">{t(`keys.item.${item.label}`)}</dt>
                    <dd className="flex shrink-0 items-center gap-1.5">
                      {item.keys.map((combo, i) => (
                        <Fragment key={combo.join('+')}>
                          {i > 0 && <span className="text-muted-foreground text-xs">{t('keys.or')}</span>}
                          <span className="flex items-center gap-0.5">
                            {combo.map((key) => (
                              <kbd
                                key={key}
                                className="bg-muted min-w-6 rounded border px-1.5 py-0.5 text-center font-mono text-xs"
                              >
                                {key}
                              </kbd>
                            ))}
                          </span>
                        </Fragment>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
