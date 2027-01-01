import { createHash, randomBytes } from 'node:crypto';

/** 256 bit ngẫu nhiên: không đoán được, nên bản băm không cần muối. */
const TOKEN_BYTES = 32;

/** Mã phiên, mã trong liên kết đặt mật khẩu. */
export const newSecretToken = (): string => randomBytes(TOKEN_BYTES).toString('base64url');

/** Database chỉ lưu bản băm: lộ database thì không dùng được phiên hay liên kết của ai (ADR-004, ADR-007). */
export const hashSecretToken = (token: string): string => createHash('sha256').update(token).digest('hex');
