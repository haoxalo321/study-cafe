import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Chỉ hiển thị link với http(s) — không render `javascript:` hay giao thức lạ thành href. */
const SAFE_URL = /^https?:\/\//i;

/** Link ra ngoài mở tab mới; URL không an toàn → hiện text thuần. */
export function ExternalLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children?: ReactNode;
}) {
  if (!SAFE_URL.test(href)) return <span className="break-all">{children ?? href}</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn('text-primary break-all hover:underline', className)}
    >
      {children ?? href}
    </a>
  );
}
