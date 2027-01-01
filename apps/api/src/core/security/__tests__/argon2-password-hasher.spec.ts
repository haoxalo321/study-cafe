import argon2 from 'argon2';
import { Argon2PasswordHasher } from '../argon2-password-hasher.js';

const PLAIN = 'Cafe@12345';

describe('Argon2PasswordHasher', () => {
  const hasher = new Argon2PasswordHasher({ PASSWORD_HASH_CONCURRENCY: 2 });

  it('băm theo cấu hình quy định, từng cái một hay hàng loạt', async () => {
    const hashes = [await hasher.hash(PLAIN), ...(await hasher.hashMany([PLAIN, PLAIN, PLAIN]))];
    expect(new Set(hashes).size).toBe(4);
    for (const hash of hashes) {
      expect(hash).toMatch(/^\$argon2id\$v=19\$m=19456,(t=2,p=1|p=1,t=2)\$/);
      expect(hasher.isOutdated(hash)).toBe(false);
      await expect(hasher.verify(hash, PLAIN)).resolves.toBe(true);
    }
  });

  it.each<[string, argon2.HashOptions]>([
    ['mặc định của thư viện (seed cũ)', {}],
    ['khác loại argon2', { type: argon2.argon2i, memoryCost: 19_456, timeCost: 2, parallelism: 1 }],
  ])('hash %s: vẫn đăng nhập được nhưng cần băm lại', async (_, options) => {
    const hash = await argon2.hash(PLAIN, options);
    await expect(hasher.verify(hash, PLAIN)).resolves.toBe(true);
    await expect(hasher.verify(hash, 'sai')).resolves.toBe(false);
    expect(hasher.isOutdated(hash)).toBe(true);
  });

  it('hash hỏng → coi như sai mật khẩu', async () => {
    await expect(hasher.verify('không phải hash', PLAIN)).resolves.toBe(false);
  });
});
