import { cn } from '@/lib/utils';

/** Sọc chéo đất nung và kem. Chỉ dùng ở trang đăng nhập (docs/design/theme.md §4). */
export function StripeBar({ className }: { className?: string }) {
  return <div aria-hidden className={cn('stripe-bar', className)} />;
}
