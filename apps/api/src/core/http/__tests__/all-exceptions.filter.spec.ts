import { type ArgumentsHost, HttpStatus, Logger } from '@nestjs/common';
import { ErrorCode, LOCALE_COOKIE, REQUEST_ID_META, validationText } from '@cafe/shared';
import { msg } from '../../../common/i18n/msg.js';
import { ValidationError } from '../../../common/errors/domain-error.js';
import { ServiceBusyError } from '../../../common/errors/service-busy.error.js';
import { IcuTranslator } from '../../i18n/icu-translator.js';
import { AllExceptionsFilter } from '../all-exceptions.filter.js';

function answerTo(exception: unknown, cookies: Record<string, string> = {}) {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const http = {
    getRequest: () => ({ requestId: 'ab12cd34ef56', cookies }),
    getResponse: () => ({ status }),
  };
  new AllExceptionsFilter(new IcuTranslator()).catch(exception, {
    switchToHttp: () => http,
  } as unknown as ArgumentsHost);
  return { status: status.mock.calls[0]![0] as number, body: json.mock.calls[0]![0] as unknown };
}

describe('AllExceptionsFilter', () => {
  beforeEach(() => void vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined));
  afterEach(() => vi.restoreAllMocks());

  it('máy chủ quá tải → 503 thử lại được, kèm mã tra log, không lộ chi tiết', () => {
    const { status, body } = answerTo(new ServiceBusyError('chờ băm mật khẩu quá lâu'));
    expect(status).toBe(HttpStatus.SERVICE_UNAVAILABLE);
    expect(body).toMatchObject({
      error: { code: ErrorCode.SERVICE_BUSY, meta: { [REQUEST_ID_META]: 'ab12cd34ef56' } },
    });
    expect(JSON.stringify(body)).not.toContain('băm mật khẩu');
  });

  it('lỗi không lường trước → 500, không lộ chi tiết', () => {
    const { status, body } = answerTo(new Error('bảng staff_users không có cột x'));
    expect(status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(body).toMatchObject({ error: { code: ErrorCode.INTERNAL_ERROR } });
    expect(JSON.stringify(body)).not.toContain('staff_users');
  });

  it('câu lỗi và lỗi từng ô được dịch, ngôn ngữ lạ thì dùng tiếng Việt', () => {
    const error = new ValidationError(ErrorCode.VALIDATION_FAILED, msg('common.http.invalid'), [
      { field: 'email', message: validationText('email') },
    ]);
    const shown = (locale?: string) =>
      (answerTo(error, locale ? { [LOCALE_COOKIE]: locale } : {}).body as { error: { message: string } })
        .error;
    expect(shown().message).toBe('Dữ liệu gửi lên không hợp lệ');
    expect(shown('xx').message).toBe('Dữ liệu gửi lên không hợp lệ');
    expect(JSON.stringify(shown())).not.toContain('@@');
    expect(shown()).toMatchObject({ details: [{ field: 'email', message: 'Email không hợp lệ' }] });
  });

  it('chữ người dùng nhập không bị hiểu là mã câu', () => {
    for (const text of ['@@', '@@khong.co', '@@common.http.busy|{hỏng', '@@common|1'])
      expect(answerTo(new ValidationError(ErrorCode.VALIDATION_FAILED, text)).body).toMatchObject({
        error: { message: text },
      });
  });
});
