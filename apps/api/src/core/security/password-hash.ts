import argon2 from 'argon2';

/**
 * Argon2id m=19 MiB, t=2, p=1 — cấu hình tối thiểu OWASP khuyến nghị. Nơi duy nhất gọi `argon2.hash`: API và
 * seed dùng chung, vì đăng nhập băm lại theo tham số nằm trong hash — hash nặng hơn quy định làm API quá tải.
 */
export const PASSWORD_HASH_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const;
export type PasswordHashOptions = Record<keyof typeof PASSWORD_HASH_OPTIONS, number> & {
  type: typeof argon2.argon2id;
};

const ARGON2ID_PREFIX = '$argon2id$';

export const hashPassword = (
  plain: string,
  options: PasswordHashOptions = PASSWORD_HASH_OPTIONS,
): Promise<string> => argon2.hash(plain, options);

export const isOutdatedHash = (hash: string, options: PasswordHashOptions = PASSWORD_HASH_OPTIONS): boolean =>
  !hash.startsWith(ARGON2ID_PREFIX) || argon2.needsRehash(hash, options);
