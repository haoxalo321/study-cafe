export const BYTES_PER_MB = 1024 * 1024;

/** Loại tệp hệ thống nhận. Nhận biết bằng nội dung tệp, không theo đuôi tệp người dùng đặt. */
export const FILE_TYPE = {
  JPEG: { extension: 'jpg', mime: 'image/jpeg' },
  PNG: { extension: 'png', mime: 'image/png' },
  WEBP: { extension: 'webp', mime: 'image/webp' },
} as const;
export type FileType = (typeof FILE_TYPE)[keyof typeof FILE_TYPE];
export const IMAGE_TYPES: readonly FileType[] = [FILE_TYPE.JPEG, FILE_TYPE.PNG, FILE_TYPE.WEBP];

/** Vercel từ chối yêu cầu lớn hơn 4,5 MB, nên giới hạn phải thấp hơn mức đó. */
export const IMAGE_MAX_BYTES = 4 * BYTES_PER_MB;
