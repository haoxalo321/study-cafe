import { messageRef, type MessageValues } from '@cafe/shared';
import type { ApiMessageKey } from '../../messages/index.js';

/**
 * Câu của API (lỗi, email, Excel): chỉ mang mã câu và biến, `AllExceptionsFilter` hoặc `TranslatorPort` dịch theo ngôn
 * ngữ người đọc. Vd `msg('internships.error.notFound')`, `msg('internships.error.closed', { max: 3 })`.
 */
export const msg = (key: ApiMessageKey, values?: MessageValues): string => messageRef(key, values);
