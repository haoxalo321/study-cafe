/** Chỉ dùng phía server (proxy, server component, next.config). Không có tiền tố NEXT_PUBLIC_ nên không lộ ra client. */
export const API_URL = process.env.API_URL ?? 'http://localhost:4100';
/** Commit đang chạy, cần lúc build. Vercel tự đặt tên riêng của họ; nơi khác đặt `APP_COMMIT`. Máy dev trống thì không gắn header. */
export const APP_COMMIT = process.env.APP_COMMIT ?? process.env.VERCEL_GIT_COMMIT_SHA;
