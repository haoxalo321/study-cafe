import { describe, expect, it } from 'vitest';
import { readBookingMessage } from '../booking-message.js';
import { changedPart, suggestMessageFixes } from '../message-fix.js';

const TODAY = '2026-12-10';
const messageWith = ({ period = '14h 18/12 - 18h 18/12', money = 'Tổng tiền: 50k - Cọc: 50k' } = {}) =>
  `Minh An\nShop xác nhận giữ bàn cho bạn như sau:\n📅 Ngày: ${period}\nSố khách: 2 người\n${money}`;
const fixedLines = (message: string) => suggestMessageFixes(message, TODAY).map(({ fixed }) => fixed);

describe('BR-19a gợi ý sửa dòng chưa đọc được', () => {
  it.each([
    ['14h030 18/12 - 18h 18/12', '14h30 18/12 - 18h 18/12'],
    ['14h 18/12 - 18h300 18/12', '14h 18/12 - 18h30 18/12'],
    ['14h3 18/12 - 18h 18/12', '14h30 18/12 - 18h 18/12'],
    ['14:030 18/12 - 18:000 18/12', '14:30 18/12 - 18:00 18/12'],
    ['1430 18/12 - 1800 18/12', '14h30 18/12 - 18h00 18/12'],
    ['14.30 - 18.00 18/12', '14h30 - 18h00 18/12'],
    ['14 - 18h 18/12', '14h - 18h 18/12'],
    ['thứ 6 14 - 18 18/12', 'thứ 6 14h - 18h 18/12'],
    ['14h 18/12 - 6h 18/12', '14h 18/12 - 18h 18/12'],
    ['18h 18/12 - 14h 18/12', '14h 18/12 - 18h 18/12'],
    ['14h 18/12 - 18h 19/12', '14h 18/12 - 18h 18/12'],
    ['14h 32/12 - 18h 18/12', '14h 18/12 - 18h 18/12'],
  ])('giờ "%s" → "%s"', (period, fixed) => {
    expect(fixedLines(messageWith({ period }))).toEqual([`📅 Ngày: ${fixed}`]);
  });

  it.each([
    ['Tổng tiền: 50k - Cọc: 50', 'Tổng tiền: 50k - Cọc: 50k'],
    ['Tổng tiền: 50 - Cọc: 50đ', 'Tổng tiền: 50k - Cọc: 50k'],
    ['Tổng tiền: 50 - Cọc: 0', 'Tổng tiền: 50k - Cọc: 0'],
  ])('tiền "%s" → "%s"', (money, fixed) => {
    expect(fixedLines(messageWith({ money }))).toEqual([fixed]);
  });

  it.each([
    ['tin đã đủ', messageWith()],
    ['giờ không có thật', messageWith({ period: '25h 18/12 - 18h 18/12' })],
    ['phút không có thật', messageWith({ period: '14h75 18/12 - 18h 18/12' })],
    ['qua đêm', messageWith({ period: '20h 18/12 - 2h 19/12' })],
    ['thiếu giờ kết thúc', messageWith({ period: '14h 18/12' })],
    ['ngày đã qua', messageWith({ period: '14h 01/12 - 18h 01/12' })],
    ['không nhắc đến cọc', messageWith({ money: 'Tổng tiền: 50k' })],
    ['giá theo đầu người', messageWith({ money: 'Tổng tiền: 50k x 2 - Cọc: 50k' })],
    ['hai số khách', messageWith().replace('2 người', '2-3 người')],
    ['không phải tin xác nhận', 'Quán còn bàn không ạ?'],
  ])('không chắc thì không gợi ý: %s', (_, message) => {
    expect(fixedLines(message)).toEqual([]);
  });

  it('hai dòng sai: gợi ý từng dòng, áp dụng lần lượt thì tin đủ thông tin', () => {
    let message = messageWith({ period: '14h030 18/12 - 18h 18/12', money: 'Tổng tiền: 50k - Cọc: 50' });
    expect(suggestMessageFixes(message, TODAY)).toHaveLength(2);
    message = suggestMessageFixes(message, TODAY)[0]!.message;
    message = suggestMessageFixes(message, TODAY)[0]!.message;
    expect(readBookingMessage(message, TODAY)).toMatchObject({
      missing: [],
      values: { guestName: 'Minh An', startTime: '14:30', endTime: '18:00', deposit: 50_000 },
    });
  });

  it('chỉ ra phần thay đổi theo từng từ', () => {
    expect(changedPart({ line: 'Ngày: 14h030 18/12 - 18h', fixed: 'Ngày: 14h30 18/12 - 18h' })).toEqual([
      'Ngày:',
      '14h30',
      '18/12 - 18h',
    ]);
  });
});
