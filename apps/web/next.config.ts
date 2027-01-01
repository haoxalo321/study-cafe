import { API_PREFIX, APP_COMMIT_HEADER } from '@cafe/shared';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { API_URL, APP_COMMIT } from './src/config/env';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Chưa đặt CSP script-src: Next chèn script inline; chỉ khóa nhúng iframe bằng frame-ancestors.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
          ...(APP_COMMIT ? [{ key: APP_COMMIT_HEADER, value: APP_COMMIT }] : []),
        ],
      },
    ];
  },
  // Trình duyệt gọi /api/v1/* cùng origin với web: cookie HttpOnly hoạt động, không cần CORS (ADR-006).
  async rewrites() {
    return [{ source: `/${API_PREFIX}/:path*`, destination: `${API_URL}/${API_PREFIX}/:path*` }];
  },
};

export default createNextIntlPlugin('./src/lib/i18n/request.ts')(nextConfig);
