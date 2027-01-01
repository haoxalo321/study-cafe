import { FILE_TYPE, type FileType } from '@cafe/shared';

const startsWith = (content: Buffer, bytes: number[], at = 0) =>
  bytes.every((byte, i) => content[at + i] === byte);
const ascii = (text: string) => [...Buffer.from(text, 'latin1')];

/** Nhận biết bằng nội dung đầu tệp, không tin đuôi tệp hay kiểu tệp trình duyệt gửi. */
export function detectFile(content: Buffer): FileType | null {
  if (startsWith(content, [0xff, 0xd8, 0xff])) return FILE_TYPE.JPEG;
  if (startsWith(content, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return FILE_TYPE.PNG;
  // WebP: "RIFF", 4 byte độ dài, "WEBP".
  if (startsWith(content, ascii('RIFF')) && startsWith(content, ascii('WEBP'), 8)) return FILE_TYPE.WEBP;
  return null;
}

/** Loại tệp thật nếu được nhận và không quá `maxBytes`, ngược lại null. */
export function acceptedFileType(
  content: Buffer,
  allowed: readonly FileType[],
  maxBytes: number,
): FileType | null {
  const detected = detectFile(content);
  return detected && allowed.includes(detected) && content.length <= maxBytes ? detected : null;
}

/** Kiểu tệp theo đuôi của khóa do hệ thống sinh. */
export const mimeOfKey = (key: string): string =>
  Object.values(FILE_TYPE).find((type) => key.endsWith(`.${type.extension}`))?.mime ??
  'application/octet-stream';
