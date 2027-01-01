import { foldText } from '@cafe/shared';
import { Prisma, type PrismaClient } from '../../generated/prisma/client.js';

/** Chữ thường có dấu của tiếng Việt (dạng dựng sẵn — NFC) → chữ không dấu, theo đúng `foldText`. */
const ACCENTED = 'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ'.normalize('NFC');
const PLAIN = Array.from(ACCENTED, (char) => foldText(char)).join('');

/** Biểu thức SQL tương đương `foldText` — tìm không phân biệt dấu / hoa thường mà không cần extension `unaccent`. */
export const foldSql = (column: Prisma.Sql): Prisma.Sql =>
  Prisma.sql`translate(lower(${column}), ${ACCENTED}, ${PLAIN})`;

/** Ký tự có nghĩa riêng trong `LIKE`. */
export const escapeLike = (text: string) => text.replace(/[\\%_]/g, '\\$&');

/** Id của các dòng có một trong các cột chứa từ khóa, không phân biệt dấu và chữ hoa. Chỉ dùng cho bảng ít dòng. */
export async function matchingIds(
  db: Pick<PrismaClient, '$queryRaw'>,
  table: Prisma.Sql,
  columns: Prisma.Sql[],
  search: string,
): Promise<string[]> {
  const pattern = `%${escapeLike(foldText(search))}%`;
  const conditions = columns.map((column) => Prisma.sql`${foldSql(column)} LIKE ${pattern}`);
  const rows = await db.$queryRaw<{ id: string }[]>`
    SELECT id FROM ${table} WHERE ${Prisma.join(conditions, ' OR ')}`;
  return rows.map((row) => row.id);
}
