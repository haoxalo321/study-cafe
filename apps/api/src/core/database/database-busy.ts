import { Prisma } from '../../generated/prisma/client.js';

/** Mã SQLSTATE của Postgres nghĩa là "DB đang bận / vừa ngắt", không phải câu lệnh sai. */
const BUSY_SQLSTATE: ReadonlySet<string> = new Set([
  '57014', // quá statement_timeout
  '55P03', // quá lock_timeout
  '25P03', // transaction mở quá lâu mà không làm gì
  '53300', // hết kết nối ở DB
  '57P01', // DB đang tắt / kết nối bị ngắt
  '57P03', // DB đang khởi động
]);

/** Mã của Prisma cùng nghĩa: không nối được, hết giờ, kết nối bị đóng, transaction quá giờ. */
const BUSY_PRISMA_CODE: ReadonlySet<string> = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024', 'P2028']);

/** `pg` ném `Error` thường, chỉ phân biệt được bằng câu chữ. */
const BUSY_DRIVER_MESSAGE = [
  'timeout exceeded when trying to connect',
  // Kèm: hết giờ lúc nối, DB ngắt đột ngột, hoặc tự đóng vì quá giờ (`bounded-client.ts`).
  'Connection terminated',
  // Ghi vào kết nối DB vừa đóng.
  'write EPIPE',
  'Client has encountered a connection error and is not queryable',
  'Client was closed and is not queryable',
];

/** Nơi gọi tự kết luận DB không dùng được (vd `/health/ready` chờ quá lâu). */
export class DatabaseBusyError extends Error {
  constructor(reason: unknown) {
    super(`DB chưa sẵn sàng: ${reason instanceof Error ? reason.message : String(reason)}`, {
      cause: reason,
    });
    this.name = DatabaseBusyError.name;
  }
}

/** SQLSTATE nằm trong lỗi của driver mà Prisma gói lại. */
function sqlStateOf(error: Prisma.PrismaClientKnownRequestError): string | undefined {
  const driverError = error.meta?.['driverAdapterError'] as { cause?: { originalCode?: string } } | undefined;
  return driverError?.cause?.originalCode;
}

/** true → trả 503 "đang bận, thử lại"; false → lỗi lập trình / nghiệp vụ, xử lý như cũ. */
export function isDatabaseBusy(error: unknown): boolean {
  if (error instanceof DatabaseBusyError) return true;
  if (error instanceof Prisma.PrismaClientKnownRequestError)
    return BUSY_PRISMA_CODE.has(error.code) || BUSY_SQLSTATE.has(sqlStateOf(error) ?? '');
  return error instanceof Error && BUSY_DRIVER_MESSAGE.some((message) => error.message.includes(message));
}
