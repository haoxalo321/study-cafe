// Chặn migration nguy hiểm trước khi áp lên Neon (ADR-005), chạy trong `pnpm lint`.
// Trong lúc Vercel đưa bản mới lên, API CŨ vẫn chạy trên schema MỚI → chỉ được THÊM; đổi tên / xóa
// làm 2 lần (expand → contract). Câu SQL nguy hiểm → đỏ, trừ khi dòng ngay trên có `-- check-allow <luật>: <lý do>`.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const MIGRATIONS = 'apps/api/prisma/migrations';
const MIN_REASON = 10;

const SAFE_2_STEP =
  'làm 2 lần: (1) thêm cái mới + code dùng cái mới, deploy; (2) lần sau mới xóa / đổi cái cũ (kèm check-allow).';
/** Luật chặn: `test(stmt, clauses)` → true nếu vi phạm. Thông điệp: vì sao nguy hiểm — cách làm an toàn. */
const BLOCK_RULES = [
  {
    name: 'drop-table',
    test: (s) => /\bDROP\s+TABLE\b/i.test(s),
    message: `Xóa bảng → mất dữ liệu, API cũ còn dùng — ${SAFE_2_STEP}`,
  },
  {
    name: 'drop-column',
    test: (s) => /\bDROP\s+COLUMN\b/i.test(s),
    message: `Xóa cột → mất dữ liệu, API cũ còn đọc / ghi cột — ${SAFE_2_STEP}`,
  },
  {
    name: 'rename',
    test: (s) => /^\s*ALTER\s+TABLE\b/i.test(s) && /\bRENAME\s+(TO|COLUMN|CONSTRAINT)\b/i.test(s),
    message: `Đổi tên bảng / cột → API cũ dùng tên cũ sẽ lỗi — ${SAFE_2_STEP}`,
  },
  {
    name: 'change-type',
    test: (s) => /\bALTER\s+COLUMN\s+"?\w+"?\s+(SET\s+DATA\s+)?TYPE\b/i.test(s),
    message:
      'Đổi kiểu cột → có thể hỏng / mất dữ liệu, khóa bảng — thêm cột kiểu mới, chuyển dữ liệu, đổi code, lần sau xóa cột cũ.',
  },
  {
    name: 'enum-remove',
    test: (s) =>
      /\bDROP\s+TYPE\b/i.test(s) ||
      (/^\s*ALTER\s+TYPE\b/i.test(s) && /\b(RENAME\s+VALUE|DROP\s+VALUE|RENAME\s+TO)\b/i.test(s)) ||
      /\bCREATE\s+TYPE\s+"?\w+_new"?/i.test(s),
    message:
      'Xóa / đổi tên giá trị enum → API cũ ghi giá trị cũ sẽ lỗi — chỉ ADD VALUE; bỏ giá trị cũ ở lần deploy sau.',
  },
  {
    name: 'not-null-existing',
    test: (s, clauses) =>
      /\bSET\s+NOT\s+NULL\b/i.test(s) ||
      clauses.some(
        (c) => /\bADD\s+COLUMN\b/i.test(c) && /\bNOT\s+NULL\b/i.test(c) && !/\bDEFAULT\b/i.test(c),
      ),
    message:
      'NOT NULL trên bảng có sẵn → API cũ insert thiếu cột lỗi; dòng cũ NULL làm migrate lỗi — thêm cột có DEFAULT / cho phép null, điền dữ liệu, lần sau mới SET NOT NULL.',
  },
  {
    name: 'delete-data',
    test: (s) => /\bTRUNCATE\b/i.test(s) || /\bDELETE\s+FROM\b/i.test(s),
    message:
      'Xóa dữ liệu hàng loạt, tự chạy trên Neon — ghi rõ phạm vi + lý do, hoặc làm bằng tay có kiểm tra.',
  },
  {
    name: 'drop-constraint',
    test: (s) => /\bDROP\s+(CONSTRAINT|INDEX)\b/i.test(s),
    message:
      'Gỡ ràng buộc / index → mất toàn vẹn dữ liệu (khóa chính, unique, FK) — ghi lý do nếu thay bằng cái mới.',
  },
  {
    name: 'update-data',
    test: (s) => /^\s*UPDATE\b/i.test(s),
    message:
      'Sửa dữ liệu thật hàng loạt, tự chạy mỗi lần deploy — ghi rõ điền / chuyển gì (vd backfill trước SET NOT NULL).',
  },
];
/** Cảnh báo (không chặn): xanh trên DB trống của e2e nhưng có thể lỗi với dữ liệu thật trên Neon. */
const WARN_RULES = [
  {
    name: 'unique-on-existing',
    test: (s) =>
      /\bCREATE\s+UNIQUE\s+INDEX\b/i.test(s) ||
      /\bADD\s+CONSTRAINT\b[\s\S]*\b(UNIQUE|CHECK|FOREIGN\s+KEY)\b/i.test(s),
    message:
      'Ràng buộc mới trên bảng có sẵn — dữ liệu Neon đang có dòng vi phạm thì migrate lỗi (deploy dừng). Kiểm dữ liệu trước.',
  },
];

/** Bỏ chú thích và nội dung chuỗi (giữ số dòng) để regex không bắt nhầm. */
function stripSql(sql) {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/--[^\n]*/g, '')
    .replace(/'(?:[^']|'')*'/g, (m) => `'${m.replace(/[^\n]/g, '')}'`);
}

/** Câu SQL (cắt ở `;`) kèm dòng bắt đầu (1-based). */
function statements(sql) {
  const clean = stripSql(sql);
  const out = [];
  let start = 0;
  for (let i = 0; i <= clean.length; i++) {
    if (i === clean.length || clean[i] === ';') {
      const text = clean.slice(start, i);
      if (text.trim()) {
        const lead = text.length - text.trimStart().length;
        out.push({ text: text.trim(), line: clean.slice(0, start + lead).split('\n').length });
      }
      start = i + 1;
    }
  }
  return out;
}

/** Bảng mà câu SQL tác động (tên trong nháy kép). */
function targetTable(stmt) {
  const m =
    /^\s*ALTER\s+TABLE\s+(?:ONLY\s+)?"([^"]+)"/i.exec(stmt) ??
    /^\s*UPDATE\s+"([^"]+)"/i.exec(stmt) ??
    /\bDELETE\s+FROM\s+"([^"]+)"/i.exec(stmt) ??
    /\bTRUNCATE\s+(?:TABLE\s+)?"([^"]+)"/i.exec(stmt) ??
    /\bDROP\s+TABLE\s+(?:IF\s+EXISTS\s+)?"([^"]+)"/i.exec(stmt) ??
    /\bINDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?"[^"]+"\s+ON\s+"([^"]+)"/i.exec(stmt);
  return m?.[1];
}

/** Lý do ngoại lệ: các dòng chú thích liền ngay trên câu SQL có `-- check-allow <luật>: <lý do>`. */
function allowedRules(lines, statementLine) {
  const rules = new Set();
  for (let i = statementLine - 2; i >= 0 && /^\s*--/.test(lines[i]); i--) {
    const m = /--\s*check-allow\s+([a-z-]+):\s*(.+)$/.exec(lines[i]);
    if (m && m[2].trim().length >= MIN_REASON) rules.add(m[1]);
  }
  return rules;
}

/** Kiểm 1 file migration → { errors, warnings } dạng chuỗi. */
export function checkMigration(relPath, sql) {
  const lines = sql.split('\n');
  const stmts = statements(sql);
  const createdTables = new Set(
    stmts
      .map((s) => /^\s*CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?"([^"]+)"/i.exec(s.text)?.[1])
      .filter(Boolean),
  );
  const createdIndexes = new Set(
    stmts
      .map((s) => /\bCREATE\s+(?:UNIQUE\s+)?INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?"([^"]+)"/i.exec(s.text)?.[1])
      .filter(Boolean),
  );
  // Cột thêm trong migration này, cho phép null, không DEFAULT → dòng cũ đều NULL: unique / FK trên chúng không thể lỗi.
  const newNullableColumns = new Map();
  for (const { text } of stmts) {
    const table = /^\s*ALTER\s+TABLE\s+(?:ONLY\s+)?"([^"]+)"/i.exec(text)?.[1];
    if (!table) continue;
    for (const clause of text.split(/,\s*(?=(?:ADD|ALTER|DROP)\b)/i)) {
      const column = /\bADD\s+COLUMN\s+(?:IF\s+NOT\s+EXISTS\s+)?"([^"]+)"/i.exec(clause)?.[1];
      if (column && !/\bNOT\s+NULL\b|\bDEFAULT\b/i.test(clause)) {
        newNullableColumns.set(table, (newNullableColumns.get(table) ?? new Set()).add(column));
      }
    }
  }
  /** Ràng buộc chỉ trên cột mới cho phép null (FK / unique) → bỏ cảnh báo. CHECK luôn cảnh báo (xét cả cột cũ). */
  const onlyNewNullable = (stmt, table) => {
    if (/\bCHECK\b/i.test(stmt)) return false;
    const list = /(?:FOREIGN\s+KEY|UNIQUE|ON\s+"[^"]+")\s*\(([^)]*)\)/i.exec(stmt)?.[1];
    const columns = list ? [...list.matchAll(/"([^"]+)"/g)].map((m) => m[1]) : [];
    return columns.length > 0 && columns.every((c) => newNullableColumns.get(table)?.has(c));
  };
  const errors = [];
  const warnings = [];
  for (const { text, line } of stmts) {
    // Cấp, thu hồi quyền: `DELETE` ở đây là tên quyền, không xóa dữ liệu.
    if (/^(GRANT|REVOKE)\b/i.test(text)) continue;
    const table = targetTable(text);
    // Bảng / index tạo trong cùng migration: chưa có dữ liệu, API cũ chưa dùng → không chặn, không cảnh báo.
    if (table && createdTables.has(table)) continue;
    const droppedIndex = /\bDROP\s+INDEX\s+(?:IF\s+EXISTS\s+)?"([^"]+)"/i.exec(text)?.[1];
    if (droppedIndex && createdIndexes.has(droppedIndex)) continue;
    const clauses = text.split(/,\s*(?=(?:ADD|ALTER|DROP)\b)/i);
    const allowed = allowedRules(lines, line);
    for (const rule of BLOCK_RULES) {
      if (rule.test(text, clauses) && !allowed.has(rule.name)) {
        errors.push(`${relPath}:${line}  [${rule.name}] ${rule.message}`);
      }
    }
    for (const rule of WARN_RULES) {
      if (rule.test(text, clauses) && !allowed.has(rule.name) && !onlyNewNullable(text, table)) {
        warnings.push(`${relPath}:${line}  [${rule.name}] ${rule.message}`);
      }
    }
  }
  return { errors, warnings };
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const dirs = readdirSync(join(ROOT, MIGRATIONS), { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^\d{14}_/.test(d.name))
    .map((d) => d.name)
    .sort();
  const errors = [];
  const warnings = [];
  for (const dir of dirs) {
    const rel = `${MIGRATIONS}/${dir}/migration.sql`;
    const result = checkMigration(rel, readFileSync(join(ROOT, rel), 'utf8'));
    errors.push(...result.errors);
    warnings.push(...result.warnings);
  }
  if (warnings.length)
    console.warn(`${warnings.join('\n')}\n⚠ ${warnings.length} cảnh báo migration (không chặn)`);
  if (errors.length) {
    console.error(errors.join('\n'));
    console.error(
      `\n✗ ${errors.length} câu SQL nguy hiểm (scripts/check-migrations.mjs). Cố ý thì thêm ngay trên câu đó:\n` +
        `  -- check-allow <luật>: <lý do ≥ ${MIN_REASON} ký tự>`,
    );
    process.exit(1);
  }
  console.log(`✓ check-migrations: ${dirs.length} migration, không câu SQL nguy hiểm`);
}
