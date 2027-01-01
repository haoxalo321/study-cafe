import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const MAILTO = 'mailto:';

/** Email bấm được để mở trình gửi thư (trang chi tiết tài khoản). */
export function EmailLink({
  email,
  className,
  children,
}: {
  email: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <a href={`${MAILTO}${email}`} className={cn('text-primary hover:underline', className)}>
      {children ?? email}
    </a>
  );
}
