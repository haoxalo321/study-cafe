import { z } from 'zod';
import { validationText } from '../../i18n/message-ref.js';

/**
 * Câu mặc định cho mọi schema chưa ghi `error` riêng. Trả mã câu nên không phụ thuộc ngôn ngữ:
 * cấu hình này chung cả tiến trình, không đổi theo request được.
 * Chạy 1 lần khi nạp. Mỗi tệp dùng zod phải import `primitives.ts` hoặc thẳng tệp này (luật `zod-locale`), và hai tệp
 * đó phải có trong `sideEffects` của `package.json`: thiếu thì bản build của web bỏ mất câu này.
 */
const isText = (origin: string) => origin === 'string';
const isList = (origin: string) => origin === 'array' || origin === 'set';

function defaultText(issue: z.core.$ZodRawIssue): string {
  switch (issue.code) {
    case 'invalid_type':
      return issue.input === undefined ? validationText('missing') : validationText('invalid');
    case 'too_small': {
      const min = Number(issue.minimum);
      if (isText(issue.origin)) return validationText('minLength', { min });
      return isList(issue.origin) ? validationText('minItems', { min }) : validationText('min', { min });
    }
    case 'too_big': {
      const max = Number(issue.maximum);
      if (isText(issue.origin)) return validationText('maxLength', { max });
      return isList(issue.origin) ? validationText('maxItems', { max }) : validationText('max', { max });
    }
    case 'invalid_format':
      return issue.format === 'email' ? validationText('email') : validationText('invalid');
    default:
      return validationText('invalid');
  }
}

z.config({ customError: defaultText });
