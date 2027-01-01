'use client';

import { CircleQuestionMark } from 'lucide-react';
import { type PointerEvent, type ReactNode, useRef, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

/** Đủ để đưa chuột từ icon sang khung giải thích mà khung không đóng. */
const CLOSE_DELAY_MS = 120;

/**
 * Giải thích ẩn sau icon "?": rê chuột, chạm, hoặc Enter / Space đều mở; Esc đóng. Dùng thay cho câu mô tả luôn hiện.
 * KHÔNG dùng cho hậu quả của thao tác khó hoàn tác, lỗi, hay điều kiện bắt buộc — những thứ đó phải thấy ngay.
 */
export function HelpTip({
  label,
  text,
  className,
  children,
}: {
  /** Tên cho máy đọc, vd "Giải thích: Ngưỡng gợi ý". */
  label: string;
  /** Chữ bấm được đứng trước icon (vd "Quên mật khẩu?"). */
  text?: string;
  /** Đổi màu icon khi nền khác nền trang (vd menu bên trái). */
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hover = {
    onPointerEnter: (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(closing.current);
      setOpen(true);
    },
    onPointerLeave: (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      closing.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
    },
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        data-help-tip
        aria-label={text ? undefined : label}
        className={cn(
          'text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 inline-flex shrink-0 items-center gap-1 rounded-full text-sm outline-none focus-visible:ring-3',
          // Vùng chạm rộng hơn icon, không đẩy chữ xung quanh.
          'relative after:absolute after:-inset-2',
          className,
        )}
        // Chuột đã mở bằng rê → bấm không đóng lại ngay.
        onClick={(e) => {
          if (open) e.preventDefault();
        }}
        {...hover}
      >
        {text}
        <CircleQuestionMark className="size-4" aria-hidden />
      </PopoverTrigger>
      <PopoverContent
        align="center"
        sideOffset={6}
        collisionPadding={12}
        aria-label={label}
        className="max-w-72 px-3.5 py-2.5 text-sm leading-relaxed"
        onOpenAutoFocus={(e) => e.preventDefault()}
        {...hover}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
