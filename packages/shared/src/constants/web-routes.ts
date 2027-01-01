/** Trang của web mà API đưa vào email. Các trang còn lại chỉ web biết (`apps/web/src/config/routes.ts`). */
export const WEB_ROUTES = {
  LOGIN: '/login',
  FORGOT_PASSWORD: '/forgot-password',
  /** Mã nằm sau `#`: trình duyệt không gửi phần này lên máy chủ nên mã không lọt vào log. */
  SET_PASSWORD: '/set-password',
} as const;
