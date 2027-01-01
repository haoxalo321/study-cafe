const DAY_MS = 24 * 60 * 60_000;
/** Phiên có hạn 7 ngày kể từ lúc đăng nhập (spec 01 BR-11). */
const SESSION_TTL_MS = 7 * DAY_MS;

export const sessionExpiry = (now: Date): Date => new Date(now.getTime() + SESSION_TTL_MS);
