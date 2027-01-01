import { Prisma } from '../../generated/prisma/client.js';

/** Vi phạm UNIQUE constraint — adapter dịch thành ConflictError của domain. */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

/** Lỗi trùng do ràng buộc trên cột này (tên cột trong DB). */
export function isUniqueViolationOn(error: unknown, column: string): boolean {
  return (
    isUniqueViolation(error) && JSON.stringify((error as { meta?: unknown }).meta ?? '').includes(column)
  );
}

/** Chạy thao tác ghi; trùng UNIQUE → ném lỗi domain tương ứng (dựa DB, không check-rồi-insert). */
export async function translateUnique<T>(
  op: () => Promise<T>,
  toError: (error: unknown) => Error,
): Promise<T> {
  try {
    return await op();
  } catch (error) {
    if (isUniqueViolation(error)) throw toError(error);
    throw error;
  }
}
