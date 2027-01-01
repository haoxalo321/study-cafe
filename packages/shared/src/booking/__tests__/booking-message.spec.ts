import { describe, expect, it } from 'vitest';
import {
  type BookingMessage,
  type BookingMessageField,
  MessageProblem,
  readBookingMessage,
  readMoney,
  sampleBookingMessage,
  writeBookingMessage,
} from '../booking-message.js';
import { addDays, clockOf } from '../../constants/time.js';

const TODAY = '2026-12-10';
const read = (message: string, today = TODAY) => readBookingMessage(message, today);

const SHOP_MESSAGE = `Minh An
Shop xác nhận giữ bàn cho bạn như sau:
📅 Ngày: 14h 18/12 - 18h 18/12
👥 Số khách: 2 người
🏡 Loại bàn: Ghế đôi
💰 Tổng tiền: 50k - Cọc: 50k
( Combo 1 )
Note : ghế đôi hướng ra mặt tiền`;

const EXPECTED: BookingMessage = {
  guestName: 'Minh An',
  date: '2026-12-18',
  startTime: '14:00',
  endTime: '18:00',
  guestCount: 2,
  seatRequest: 'Ghế đôi',
  total: 50_000,
  deposit: 50_000,
  ticketName: 'Combo 1',
  note: 'ghế đôi hướng ra mặt tiền',
};
/** Thay một dòng của tin mẫu, tìm theo chữ có trong dòng. */
const withLine = (contains: string, line: string | null) =>
  SHOP_MESSAGE.split('\n')
    .flatMap((old) => (old.includes(contains) ? (line === null ? [] : [line]) : [old]))
    .join('\n');
const missing = (message: string, today?: string): BookingMessageField[] =>
  read(message, today).missing.map(({ field }) => field);

describe('Đọc tin xác nhận giữ chỗ (spec 07 §5)', () => {
  it('BR-15 tin đúng mẫu: đủ mọi ô', () => {
    expect(read(SHOP_MESSAGE)).toEqual({ problem: null, values: EXPECTED, missing: [], unread: [] });
  });

  describe('BR-16 viết khác mẫu vẫn đọc đúng', () => {
    it.each([
      ['không biểu tượng', SHOP_MESSAGE.replace(/[📅👥🏡💰]/gu, '')],
      [
        'chữ hoa',
        SHOP_MESSAGE.replace('Ngày', 'NGÀY').replace('Số khách', 'SỐ KHÁCH').replace('Note', 'NOTE'),
      ],
      ['dòng trống và khoảng trắng thừa', SHOP_MESSAGE.replace(/\n/g, '  \n\n   ')],
      ['xuống dòng kiểu Windows', SHOP_MESSAGE.replace(/\n/g, '\r\n')],
      ['chữ tổ hợp dấu (máy Mac, iPhone)', SHOP_MESSAGE.normalize('NFD')],
      ['không có dấu hai chấm', SHOP_MESSAGE.replace(/ ?:/g, '')],
      ['cọc ở dòng riêng', SHOP_MESSAGE.replace(' - Cọc: 50k', '\nCọc: 50k')],
      ['"Đã cọc"', SHOP_MESSAGE.replace('- Cọc:', '- Đã cọc')],
      ['combo không có ngoặc', SHOP_MESSAGE.replace('( Combo 1 )', 'Combo 1')],
      ['tên đứng chung dòng với câu mở đầu', SHOP_MESSAGE.replace('Minh An\n', 'Minh An ')],
      ['không có câu mở đầu', withLine('xác nhận', null)],
    ])('%s', (_, message) => {
      const { values, missing: left } = read(message);
      expect(left).toEqual([]);
      expect({ ...values, note: values.note?.normalize('NFC') }).toEqual(EXPECTED);
    });

    it('sai thứ tự dòng', () => {
      const [name, header, ...rest] = SHOP_MESSAGE.split('\n');
      expect(read([...rest.reverse(), name, header].join('\n')).values).toEqual(EXPECTED);
    });

    it('không dấu', () => {
      const plain =
        'Minh An\nShop xac nhan giu ban cho ban nhu sau\nNgay: 14h 18/12 - 18h 18/12\nSo khach: 2 nguoi\nLoai ban: Ghe doi\nTong tien: 50k - Coc: 50k\n(Combo 1)\nGhi chu: gan cua so';
      expect(read(plain)).toMatchObject({
        missing: [],
        values: { ...EXPECTED, seatRequest: 'Ghe doi', note: 'gan cua so' },
      });
    });

    it('ghi chú nhiều dòng nối thành một', () => {
      expect(read(`${SHOP_MESSAGE}\ngần ổ cắm`).values.note).toBe('ghế đôi hướng ra mặt tiền gần ổ cắm');
    });

    it('khách tên giống một nhãn', () => {
      expect(read(SHOP_MESSAGE.replace('Minh An', 'Ngày Mai')).values.guestName).toBe('Ngày Mai');
    });
  });

  describe('BR-17 cách viết giờ', () => {
    it.each([
      ['14h30 18/12 - 18h 18/12', '14:30', '18:00'],
      ['14:30 18/12 - 18:45 18/12', '14:30', '18:45'],
      ['14h - 18h 18/12', '14:00', '18:00'],
      ['14h-18h ngày 18/12/2026', '14:00', '18:00'],
      ['18/12 14h đến 18h', '14:00', '18:00'],
      ['18/12/26, 14 giờ 30 - 18 giờ', '14:30', '18:00'],
      ['14g 18/12 - 18g 18/12', '14:00', '18:00'],
      ['14h00 18.12 - 18h00 18.12', '14:00', '18:00'],
      ['20h 18/12 - 24h 18/12', '20:00', '24:00'],
      ['20h 18/12 - 0h 19/12', '20:00', '24:00'],
      ['20h - 0h 18/12', '20:00', '24:00'],
      ['7h30 18/12 - 11h30 18/12', '07:30', '11:30'],
      ['thứ 6 18/12, 14h - 18h cho 2 người', '14:00', '18:00'],
      ['14h 30-18h 18/12', '14:30', '18:00'],
      ['8h tối - 11h30 tối 18/12', '20:00', '23:30'],
      ['8h TỐI - 11h TỐI 18/12', '20:00', '23:00'],
      ['8h sáng tới 11h trưa 18/12', '08:00', '11:00'],
      ['8h tới 11h 18/12', '08:00', '11:00'],
      ['14h toi 18h 18/12', '14:00', '18:00'],
      ['1h trưa - 6 giờ chiều 18/12', '13:00', '18:00'],
      ['12h trưa - 2h30 chieu 18/12', '12:00', '14:30'],
      ['8h tối - 12h đêm 18/12', '20:00', '24:00'],
    ])('%s', (period, startTime, endTime) => {
      const result = read(withLine('Ngày', `📅 Ngày: ${period}`));
      expect(result.values).toMatchObject({ date: '2026-12-18', startTime, endTime });
      expect(result.missing).toEqual([]);
    });
  });

  it.each([
    ['50k', 50_000],
    ['50K', 50_000],
    ['50 nghìn', 50_000],
    ['50 ngàn', 50_000],
    ['50.000', 50_000],
    ['50,000đ', 50_000],
    ['50000đ', 50_000],
    ['50.000 VNĐ', 50_000],
    ['1tr', 1_000_000],
    ['1tr2', 1_200_000],
    ['1tr25', 1_250_000],
    ['1tr250', 1_250_000],
    ['1,2 triệu', 1_200_000],
    ['1.200k', 1_200_000],
    ['1.200.000', 1_200_000],
    ['0', 0],
    // Không chắc thì không đoán (BR-19).
    ['50', null],
    ['50đ', null],
    ['50k/người', null],
    ['50k x 2', null],
    ['5.0000', null],
    ['năm mươi', null],
    ['', null],
  ])('BR-17 tiền "%s" → %s', (text, amount) => {
    expect(readMoney(text)).toBe(amount);
  });

  describe('BR-18 năm không ghi', () => {
    const on = (date: string, today: string) =>
      read(withLine('Ngày', `Ngày: 14h ${date} - 18h ${date}`), today);

    it.each([
      ['hôm nay', '18/12', '2026-12-18', '2026-12-18'],
      ['sang năm', '05/01', '2026-12-28', '2027-01-05'],
      ['đúng 60 ngày', '08/02', '2026-12-10', '2027-02-08'],
      ['29/2 năm nhuận', '29/2', '2028-02-01', '2028-02-29'],
    ])('%s', (_, date, today, expected) => {
      expect(on(date, today).values.date).toBe(expected);
    });

    it.each([
      ['hôm qua', '17/12', '2026-12-18'],
      ['quá 60 ngày', '09/02', '2026-12-10'],
      ['29/2 năm thường', '29/2', '2027-02-01'],
      ['ngày không có thật', '31/02', '2027-01-20'],
      ['tháng 13', '18/13', '2026-12-10'],
    ])('%s: không đoán, chỉ rõ dòng', (_, date, today) => {
      const result = on(date, today);
      expect(result.values.date).toBeUndefined();
      expect(result.missing).toContainEqual({ field: 'date', line: `Ngày: 14h ${date} - 18h ${date}` });
    });
  });

  describe('BR-19 không chắc thì để trống', () => {
    it.each<[string, string, string | null, BookingMessageField[]]>([
      ['cọc 50 không rõ đơn vị', 'Tổng tiền', 'Tổng tiền: 50k - Cọc: 50', ['deposit']],
      ['không nói đến cọc', 'Tổng tiền', 'Tổng tiền: 50k', ['deposit']],
      ['hai số khách', 'Số khách', 'Số khách: 2-3 người', ['guestCount']],
      ['0 khách', 'Số khách', 'Số khách: 0', ['guestCount']],
      ['thiếu dòng số khách', 'Số khách', null, ['guestCount']],
      ['thiếu dòng ngày', 'Ngày', null, ['date', 'startTime', 'endTime']],
      ['thiếu dòng tiền', 'Tổng tiền', null, ['total', 'deposit']],
      ['thiếu giờ kết thúc', 'Ngày', 'Ngày: 14h 18/12', ['endTime']],
      ['kết thúc trước bắt đầu', 'Ngày', 'Ngày: 18h 18/12 - 14h 18/12', ['endTime']],
      ['qua ngày khác', 'Ngày', 'Ngày: 20h 18/12 - 2h 19/12', ['endTime']],
      ['giờ không có thật', 'Ngày', 'Ngày: 25h 18/12 - 18h 18/12', ['startTime']],
      ['phút không có thật', 'Ngày', 'Ngày: 14h75 18/12 - 18h 18/12', ['startTime']],
      ['thừa số ở giờ bắt đầu', 'Ngày', 'Ngày: 14h030 18/12 - 18h 18/12', ['startTime']],
      ['thừa số ở giờ kết thúc', 'Ngày', 'Ngày: 14h 18/12 - 18h030 18/12', ['endTime']],
      ['thừa số trước giờ', 'Ngày', 'Ngày: 114h 18/12 - 18h 18/12', ['startTime']],
      ['tối hay tới, không dấu', 'Ngày', 'Ngay: 8h toi - 11h 18/12', ['startTime']],
      ['chữ l thay số 1', 'Ngày', 'Ngày: l4h 18/12 - 18h 18/12', ['startTime']],
      ['ngày viết sai sau giờ', 'Ngày', 'Ngày: 14h 18/122 - 18h 18/122', ['date', 'endTime']],
      ['thiếu chữ h', 'Ngày', 'Ngày: 14 18/12 - 18h 18/12', ['startTime', 'endTime']],
      ['ba mốc giờ', 'Ngày', 'Ngày: 14h 16h 18h 18/12', ['startTime', 'endTime']],
    ])('%s', (_, contains, line, fields) => {
      const result = read(withLine(contains, line));
      expect(result.missing.map(({ field }) => field)).toEqual(fields);
      for (const { field } of result.missing) expect(result.values[field]).toBeUndefined();
      if (line) expect(result.missing[0]!.line).toBe(line);
    });

    it.each(['chưa cọc', 'Cọc: 0', 'không cọc', 'Cọc: chưa', 'Cọc: không'])('"%s" là chưa cọc', (text) => {
      const { values } = read(withLine('Tổng tiền', `Tổng tiền: 50k - ${text}`));
      expect(values).toMatchObject({ total: 50_000, deposit: 0 });
    });

    it('không có loại bàn, combo, ghi chú: không tính là thiếu', () => {
      const message = SHOP_MESSAGE.split('\n')
        .filter((line) => !/Loại bàn|Combo|Note/.test(line))
        .join('\n');
      expect(missing(message)).toEqual([]);
    });

    it('dòng không hiểu được thì chỉ ra', () => {
      const message = SHOP_MESSAGE.replace('👥', 'Gửi xe miễn phí\n👥');
      expect(read(message)).toMatchObject({ values: EXPECTED, unread: ['Gửi xe miễn phí'] });
    });

    it('tên nằm giữa tin, không có câu mở đầu: không đoán', () => {
      const [name, , ...rest] = SHOP_MESSAGE.split('\n');
      expect(missing([rest[0], name, ...rest.slice(1)].join('\n'))).toEqual(['guestName']);
    });
  });

  it.each([
    ['hai tin liền nhau', `${SHOP_MESSAGE}\n${SHOP_MESSAGE}`],
    ['hai tin có dòng trống', `${SHOP_MESSAGE}\n\n${SHOP_MESSAGE.replace('Minh An', 'Gia Hân')}`],
    ['hai tin không có câu mở đầu', `${withLine('xác nhận', null)}\n${withLine('xác nhận', null)}`],
  ])('BR-21 %s: từ chối', (_, message) => {
    expect(read(message)).toEqual({
      problem: MessageProblem.MORE_THAN_ONE,
      values: {},
      missing: [],
      unread: [],
    });
  });

  it.each(['', '   ', 'Quán còn bàn không ạ?', 'Ngày mai quán mở cửa mấy giờ vậy', 'Combo 1 bao nhiêu tiền'])(
    'không phải tin xác nhận: "%s"',
    (message) => expect(read(message).problem).toBe(MessageProblem.NOT_A_BOOKING),
  );

  describe('BR-22 sao chép tin xác nhận', () => {
    it('đúng mẫu quán đang gửi', () => {
      expect(writeBookingMessage(EXPECTED)).toBe(SHOP_MESSAGE);
    });

    it('tin mẫu đọc được trọn vẹn, có hoặc không có combo', () => {
      for (const ticket of [{ name: 'Combo 1', price: 25_000 }, undefined])
        expect(readBookingMessage(sampleBookingMessage('2026-12-31', ticket), '2026-12-31')).toMatchObject({
          problem: null,
          missing: [],
          unread: [],
          values: { guestName: 'Minh An', date: '2027-01-01', total: 50_000 },
        });
    });

    it('5.000 lượt ngẫu nhiên: dán lại ra đúng nội dung ban đầu', () => {
      // Bộ sinh số cố định: bài test hỏng thì chạy lại vẫn hỏng đúng chỗ.
      let seed = 7;
      const random = (max: number) => {
        seed = (seed * 48_271) % 2_147_483_647;
        return seed % max;
      };
      const one = <T>(values: readonly T[]): T => values[random(values.length)]!;
      for (let i = 0; i < 5_000; i++) {
        const start = 450 + random(980);
        const total = one([0, 1_000, 25_000, 52_500, 999_999, 1_200_000, 10_000_000]);
        const today = addDays('2026-01-01', random(1_500));
        const booking: BookingMessage = {
          guestName: one(['Minh An', 'Ngày Mai', 'Lê Thị Tổng', 'Mr. 2 Cọc', 'An (nhóm 3)', 'Gia Hân 0h']),
          date: addDays(today, random(61)),
          startTime: clockOf(start),
          endTime: clockOf(start + 1 + random(1_440 - start)),
          guestCount: 1 + random(20),
          seatRequest: one(['', 'Ghế đôi', 'Bàn bệt', 'bàn 4 - gần cửa']),
          total,
          deposit: one([0, total]),
          ticketName: one(['', 'Combo 1', 'Vé ngày (4 giờ)']),
          note: one(['', 'gần ổ cắm', 'sinh nhật 18/12, cọc 50k rồi', 'Số khách: có thể thêm 1']),
        };
        const { guestName, seatRequest, ticketName, note, ...facts } = booking;
        const optional = { seatRequest, ticketName, note };
        expect(read(writeBookingMessage(booking), today)).toEqual({
          problem: null,
          missing: [],
          unread: [],
          values: {
            guestName,
            ...facts,
            ...Object.fromEntries(Object.entries(optional).filter(([, value]) => value !== '')),
          },
        });
      }
    });
  });
});
