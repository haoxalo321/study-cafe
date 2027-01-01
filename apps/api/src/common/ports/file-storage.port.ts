import type { Readable } from 'node:stream';

export const FILE_STORAGE = Symbol('FILE_STORAGE');

/** Nơi lưu tệp, chọn bằng `FILE_STORAGE_DRIVER` (ADR-012). Đổi nơi lưu = đổi biến môi trường, khóa trong database giữ nguyên. */
export const FileStorageDriver = {
  /** Mặc định: chưa có nơi lưu, tải tệp lên sẽ lỗi. */
  DISABLED: 'disabled',
  /** Máy dev: ổ đĩa. Vercel không giữ tệp giữa các request nên không dùng được ở đó. */
  LOCAL: 'local',
  /** Kho S3 hoặc tương thích S3 (Cloudflare R2, MinIO…). */
  S3: 's3',
} as const;
export type FileStorageDriver = (typeof FileStorageDriver)[keyof typeof FileStorageDriver];

/** Kho riêng tư: không có địa chỉ công khai, mọi tệp tải qua API có kiểm quyền. */
export interface FileStoragePort {
  /** Lưu nội dung, trả khóa để ghi vào database. Loại tệp phải kiểm trước (`acceptedFileType`). */
  put(folder: string, extension: string, content: Buffer): Promise<string>;
  /** Tệp không còn → `StoredFileNotFoundError`. */
  read(key: string): Promise<Readable>;
  /** Không ném lỗi, chỉ ghi log: dùng được để dọn tệp vừa tải lên khi ghi database thất bại. */
  delete(key: string): Promise<void>;
}
