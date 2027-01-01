import { minutesToWait } from '../domain/login-limit.js';

const NOW = new Date('2027-01-01T10:00:00Z');
const minutesAgo = (...minutes: number[]) => minutes.map((m) => new Date(NOW.getTime() - m * 60_000));

describe('minutesToWait (spec 01 BR-9)', () => {
  it('chưa đủ 5 lần sai → được thử', () => {
    expect(minutesToWait([], NOW)).toBe(0);
    expect(minutesToWait(minutesAgo(0, 1, 2, 3), NOW)).toBe(0);
  });

  it('5 lần trong 15 phút → chờ 15 phút kể từ lần cuối', () => {
    expect(minutesToWait(minutesAgo(0, 1, 2, 3, 4), NOW)).toBe(15);
    expect(minutesToWait(minutesAgo(10, 11, 12, 13, 25), NOW)).toBe(5);
    expect(minutesToWait(minutesAgo(15, 16, 17, 18, 19), NOW)).toBe(0);
  });

  it('5 lần rải quá 15 phút → được thử', () => {
    expect(minutesToWait(minutesAgo(0, 1, 2, 3, 16), NOW)).toBe(0);
  });
});
