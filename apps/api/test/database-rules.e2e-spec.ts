import pg from 'pg';
import { testDatabaseUrl } from './support/test-database.js';

/**
 * Quy tắc thiết kế bảng (`.claude/rules/database.md`), kiểm trên database thật sau khi chạy hết migration: bắt được cả phần
 * viết SQL tay mà schema.prisma không thể hiện. Không có danh sách "bảng cũ được bỏ qua".
 */

/** Mã của hệ thống khác, mã nhóm hoặc tham chiếu tới nhiều loại bảng: không trỏ tới một bảng nên không có khóa ngoại. */
const NOT_REFERENCES: string[] = [
  // Trỏ tới nhiều loại bảng, kể cả bản ghi đã xóa.
  'audit_logs.record_id',
  // Mã của một request, để tìm trong log.
  'audit_logs.request_id',
  'security_events.request_id',
];

/** Trùng tên cột với bảng cha nhưng mang nghĩa khác, không phải bản chép. */
const DIFFERENT_MEANING: string[] = [];

describe('Quy tắc thiết kế database', () => {
  let client: pg.Client;
  const list = async (sql: string, values: unknown[] = []): Promise<string[]> =>
    (await client.query<{ item: string }>(sql, values)).rows.map((row) => row.item);

  beforeAll(async () => {
    client = new pg.Client({ connectionString: testDatabaseUrl() });
    await client.connect();
  });
  afterAll(() => client.end());

  it('DB-2: cột *_id nào cũng có khóa ngoại', async () => {
    const missing = await list(
      `SELECT c.relname || '.' || a.attname AS item
         FROM pg_class c JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
        WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r' AND a.attname LIKE '%\\_id'
          AND NOT EXISTS (SELECT 1 FROM pg_constraint k WHERE k.contype = 'f' AND k.conrelid = c.oid AND a.attnum = ANY (k.conkey))
        ORDER BY 1`,
    );
    expect(missing.filter((item) => !NOT_REFERENCES.includes(item))).toEqual([]);
  });

  it('DB-3: mốc thời gian có múi giờ, không dùng float, money, char, json', async () => {
    const wrong = await list(
      `SELECT table_name || '.' || column_name || ': ' || data_type AS item
         FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name <> '_prisma_migrations'
          AND data_type IN ('timestamp without time zone', 'time without time zone', 'real', 'double precision', 'money', 'character', 'json')
        ORDER BY 1`,
    );
    expect(wrong).toEqual([]);
    // `UTC` và `Etc/UTC` là một múi giờ, tên nào tùy bản cài PostgreSQL.
    const [zone] = await list(`SELECT current_setting('TimeZone') AS item`);
    expect(zone).toMatch(/^(Etc\/)?UTC$/);
  });

  it('DB-4: bảng nào cũng có khóa chính và created_at', async () => {
    const wrong = await list(
      `SELECT c.relname AS item FROM pg_class c
        WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r' AND c.relname <> '_prisma_migrations'
          AND (NOT EXISTS (SELECT 1 FROM pg_constraint k WHERE k.conrelid = c.oid AND k.contype = 'p')
            OR NOT EXISTS (SELECT 1 FROM pg_attribute a WHERE a.attrelid = c.oid AND a.attname = 'created_at' AND a.attnotnull))
        ORDER BY 1`,
    );
    expect(wrong).toEqual([]);
  });

  it('DB-5: khóa ngoại nào cũng có index bắt đầu bằng cột đó', async () => {
    const missing = await list(
      `WITH lookups AS (
         SELECT conrelid AS rel, conkey[1] AS col FROM pg_constraint WHERE contype = 'f' AND connamespace = 'public'::regnamespace)
       SELECT l.rel::regclass || '.' || a.attname AS item
         FROM lookups l JOIN pg_attribute a ON a.attrelid = l.rel AND a.attnum = l.col
        WHERE NOT EXISTS (SELECT 1 FROM pg_index i
                           WHERE i.indrelid = l.rel AND i.indisvalid AND i.indpred IS NULL AND i.indkey[0] = l.col)
        ORDER BY 1`,
    );
    expect(missing).toEqual([]);
  });

  it('DB-6: không có index thừa (đã là phần đầu của index khác)', async () => {
    const redundant = await list(
      `SELECT a.indexrelid::regclass || ' ⊂ ' || b.indexrelid::regclass AS item
         FROM pg_index a JOIN pg_index b ON a.indrelid = b.indrelid AND a.indexrelid <> b.indexrelid
         JOIN pg_class t ON t.oid = a.indrelid AND t.relnamespace = 'public'::regnamespace
        WHERE NOT a.indisunique AND a.indpred IS NULL AND b.indpred IS NULL AND a.indexprs IS NULL AND b.indexprs IS NULL
          AND (b.indkey::text || ' ') LIKE (a.indkey::text || ' %')
          AND (a.indkey::text <> b.indkey::text OR b.indisunique OR a.indexrelid > b.indexrelid)
        ORDER BY 1`,
    );
    expect(redundant).toEqual([]);
  });

  it('DB-7: cột chép từ bảng cha được khóa ngoại nhiều cột giữ khớp', async () => {
    // Dòng cùng bảng không xét: mỗi dòng tự giữ giá trị của mình.
    const copies = await list(
      `SELECT DISTINCT f.conrelid::regclass || '.' || c.attname || ' -> ' || f.confrelid::regclass AS item
         FROM pg_constraint f
         JOIN pg_attribute c ON c.attrelid = f.conrelid AND c.attnum > 0 AND NOT c.attisdropped AND NOT c.attnum = ANY (f.conkey)
         JOIN pg_attribute p ON p.attrelid = f.confrelid AND p.attname = c.attname AND NOT p.attisdropped
        WHERE f.contype = 'f' AND f.connamespace = 'public'::regnamespace
          AND f.confrelid <> f.conrelid
          AND c.attname LIKE '%\\_id' AND c.attname !~ '_by_id$'
          AND NOT EXISTS (SELECT 1 FROM pg_constraint k
                           WHERE k.contype = 'f' AND k.conrelid = f.conrelid AND k.confrelid = f.confrelid
                             AND k.conkey[1] = f.conkey[1] AND c.attnum = ANY (k.conkey))
        ORDER BY 1`,
    );
    expect(copies.filter((item) => !DIFFERENT_MEANING.includes(item))).toEqual([]);
  });
});
