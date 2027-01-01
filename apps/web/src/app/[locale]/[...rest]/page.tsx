import { notFound } from 'next/navigation';

/** `cacheComponents` cần ít nhất một giá trị để dựng thử lúc build. */
export function generateStaticParams() {
  return [{ rest: ['_'] }];
}

/** Địa chỉ không khớp trang nào: đoạn `[locale]` làm Next không tự tìm `not-found.tsx`. */
export default function UnknownPage(): never {
  notFound();
}
