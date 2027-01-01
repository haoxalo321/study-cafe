/** Commit web đang chạy. `next.config.ts` gắn vào mọi trang để smoke test sau khi deploy đọc. */
export const APP_COMMIT_HEADER = 'x-app-commit';

/** Mã request do API tạo: có ở header của mọi response và `error.meta` của lỗi 500, người dùng gửi mã để tra log. */
export const REQUEST_ID_HEADER = 'x-request-id';
export const REQUEST_ID_META = 'requestId';
