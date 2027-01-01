/** Prisma mở đầu mọi thông báo lỗi bằng "Invalid `prisma.user.create()` invocation". */
const PRISMA_CALL = /Invalid `[^`]*` invocation/;
/** Các dòng "    at … file:dòng:cột" ở cuối stack — đòi vị trí để không nhầm với dữ liệu người dùng nhập. */
const STACK_FRAMES = /(?:\n\s+at .*(?::\d+:\d+\)?|\(<anonymous>\)|\(native\)))+$/;

/**
 * Prisma chép dữ liệu truyền vào câu lệnh (email, họ tên…) ra thông báo lỗi, `errorFormat: 'minimal'` cũng vậy → che
 * trước khi ghi log. Giữ lệnh, lý do lỗi và stack để vẫn tra được; chuỗi khác trả nguyên.
 */
export function hideQueryData(text: string): string {
  const call = PRISMA_CALL.exec(text);
  if (!call) return text;
  const end = call.index + call[0].length;
  const frames = STACK_FRAMES.exec(text.slice(end))?.[0] ?? '';
  // Che từ dấu nháy đầu tới dấu nháy cuối TRƯỚC khi tách dòng: giá trị có thể chứa xuống dòng.
  const reason = text
    .slice(end, text.length - frames.length)
    .replace(/"[\s\S]*"/, '"***"')
    .trim()
    .split('\n')
    .at(-1);
  return `${text.slice(0, end)}: ${reason ?? ''}${frames}`;
}
