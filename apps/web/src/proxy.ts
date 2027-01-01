import { LOCALE_COOKIE, SESSION_COOKIE } from '@cafe/shared';
import { type NextRequest, NextResponse } from 'next/server';
import { loginUrl, QUERY_PARAM, ROUTES, SUB_PAGE } from '@/config/routes';
import { enabledLocale } from '@/lib/i18n/enabled-locales';

const PUBLIC_PATHS: readonly string[] = [ROUTES.LOGIN, ROUTES.FORGOT_PASSWORD, ROUTES.SET_PASSWORD];
/** Tham số của trang Giữ chỗ khi trang đó còn ở địa chỉ `/` (spec 10 BR-2). */
const BOOKINGS_PARAMS: readonly string[] = [QUERY_PARAM.DATE, ...Object.values(SUB_PAGE)];
/** Có đuôi tệp (`/robots.txt`): không phải trang, để Next trả 404 thay vì mời đăng nhập. */
const FILE_LIKE = /\.[^/]+$/;

/**
 * Kiểm tra lạc quan: không có cookie phiên thì về trang đăng nhập. Đây KHÔNG phải nơi phân quyền. Cookie còn nhưng phiên
 * đã hết hạn hoặc tài khoản bị khóa thì `SessionGate` đưa về trang đăng nhập; quyền thật kiểm ở mọi endpoint của API.
 */
export function proxy(request: NextRequest): NextResponse {
  const { pathname, search, searchParams } = request.nextUrl;
  if (pathname === ROUTES.HOME && BOOKINGS_PARAMS.some((name) => searchParams.has(name)))
    return NextResponse.redirect(new URL(ROUTES.BOOKINGS + search, request.url));
  const open = PUBLIC_PATHS.includes(pathname) || FILE_LIKE.test(pathname);
  if (!open && !request.cookies.has(SESSION_COOKIE))
    return NextResponse.redirect(new URL(loginUrl(pathname + search), request.url));
  return renderPage(request);
}

/** Địa chỉ người dùng thấy giữ nguyên, đoạn `[locale]` chỉ có ở đường dẫn bên trong (ADR-009). */
function renderPage(request: NextRequest): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = `/${enabledLocale(request.cookies.get(LOCALE_COOKIE)?.value)}${url.pathname}`;
  return NextResponse.rewrite(url, { request: { headers: request.headers } });
}

export const config = {
  // Bỏ qua tệp tĩnh và API (đi qua rewrite của next.config.ts).
  matcher: ['/((?!api/|_next/|[^/]+\\.(?:ico|svg|png)$).*)'],
};
