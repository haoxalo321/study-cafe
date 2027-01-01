import { hideQueryData } from '../hide-query-data.js';

describe('hideQueryData', () => {
  it('giữ lệnh, lý do, stack; bỏ dữ liệu', () => {
    const text = [
      'PrismaClientValidationError: ',
      'Invalid `prisma.user.create()` invocation:',
      '',
      '{',
      '  data: {',
      '    email: "a@b.vn",',
      '+   passwordHash: String',
      '  }',
      '}',
      '',
      'Argument `passwordHash` is missing.',
      '    at Repo.create (/app/repo.js:1:2)',
    ].join('\n');
    const hidden = hideQueryData(text);
    expect(hidden).not.toContain('a@b.vn');
    expect(hidden).toContain(
      'Invalid `prisma.user.create()` invocation: Argument `passwordHash` is missing.',
    );
    expect(hidden).toContain('at Repo.create (/app/repo.js:1:2)');
  });

  it('che giá trị nằm trong lý do lỗi của DB', () => {
    expect(
      hideQueryData(
        'Invalid `prisma.$queryRaw()` invocation:\n\ninvalid input syntax for type uuid: "a@b.vn"',
      ),
    ).toBe('Invalid `prisma.$queryRaw()` invocation: invalid input syntax for type uuid: "***"');
  });

  it('không phải lỗi Prisma → giữ nguyên', () => {
    expect(hideQueryData('Lỗi "abc"\n    at x')).toBe('Lỗi "abc"\n    at x');
  });
});
