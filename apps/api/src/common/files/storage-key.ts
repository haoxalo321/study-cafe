import { randomUUID } from 'node:crypto';

const SAFE_SEGMENT = /^[a-z0-9-]+$/;
const SAFE_KEY = /^[a-z0-9-]+\/[a-z0-9-]+\.[a-z0-9]+$/;

/** Khóa mới `<thư mục>/<uuid>.<đuôi>`, chung cho mọi nơi lưu. Không dùng tên tệp người dùng đặt. */
export function newStorageKey(folder: string, extension: string): string {
  if (!SAFE_SEGMENT.test(folder) || !SAFE_SEGMENT.test(extension))
    throw new Error('Thư mục hoặc đuôi tệp không hợp lệ');
  return `${folder}/${randomUUID()}.${extension}`;
}

/** Khóa do hệ thống sinh, vẫn kiểm trước khi đọc, ghi, xóa. */
export function assertStorageKey(key: string): void {
  if (!SAFE_KEY.test(key)) throw new Error('Khóa tệp không hợp lệ');
}
