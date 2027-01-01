// Kiểm tài liệu khớp với code thật, chạy trong `pnpm lint`:
//   - doc-model       : mọi bảng, cột, enum của schema.prisma có trong docs/04-DATA-MODEL.md
//   - doc-env         : mọi biến môi trường của API có trong apps/api/.env.example
//   - doc-path        : tệp mà tài liệu đang dùng nhắc tới còn tồn tại
// Các luật khác về tài liệu (README, spec, nhật ký, ADR) nằm ở check-structure.mjs.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const violations = [];
const report = (rule, where, message) => violations.push(`${where}  [${rule}] ${message}`);
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const git = (...args) => {
  try {
    return execFileSync('git', args, {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
};
const mentions = (doc, word) => new RegExp(`(?<![A-Za-z0-9_])${word}(?![A-Za-z0-9_])`).test(doc);

// ---------------------------------------------------------------- Mô hình dữ liệu
{
  const DOC = 'docs/04-DATA-MODEL.md';
  const schema = read('apps/api/prisma/schema.prisma');
  const doc = read(DOC);
  const blocks = (kind) => [...schema.matchAll(new RegExp(`^${kind} (\\w+) \\{([\\s\\S]*?)^\\}`, 'gm'))];
  const models = blocks('model');
  const relations = new Set(models.map(([, name]) => name));
  for (const [, model, body] of models) {
    if (!mentions(doc, model)) report('doc-model', DOC, `Thiếu bảng ${model}.`);
    for (const [, column, type] of body.matchAll(/^\s+(\w+)\s+(\w+)/gm))
      if (!relations.has(type) && !mentions(doc, column))
        report('doc-model', DOC, `Thiếu cột ${model}.${column}.`);
  }
  for (const [, name] of blocks('enum'))
    if (!mentions(doc, name)) report('doc-model', DOC, `Thiếu enum ${name}.`);
}

// ---------------------------------------------------------------- Biến môi trường
{
  const SOURCE = 'apps/api/src/config/env.ts';
  const DOCS = ['apps/api/.env.example'];
  const doc = DOCS.map(read).join('\n');
  const names = new Set([...read(SOURCE).matchAll(/^ {2,6}([A-Z][A-Z0-9_]{3,}):/gm)].map(([, name]) => name));
  for (const name of names)
    if (!mentions(doc, name)) report('doc-env', SOURCE, `${name} chưa có trong ${DOCS.join(', ')}.`);
}

// ---------------------------------------------------------------- Đường dẫn trong tài liệu đang dùng
{
  // Nhật ký, ADR, spec và khảo sát ghi lại lúc viết nên không sửa theo code.
  const HISTORY = /^docs\/(progress|decisions|features|research|test-cases|01-ROADMAP)/;
  const LOCAL_FILE = /(^|\/)(\.env[\w.]*|coverage|var|test-results|dist)(\/|$)/;
  const docs = (
    git('ls-files', '-co', '--exclude-standard', 'docs', '.claude', 'CLAUDE.md', 'AGENTS.md') ?? ''
  )
    .split('\n')
    .filter((path) => path.endsWith('.md') && !HISTORY.test(path) && existsSync(join(ROOT, path)));
  for (const file of docs)
    for (const [, path] of read(file).matchAll(
      /`((?:apps|packages|docs|scripts|\.claude|\.github)\/[\w./@[\]()-]+)`/g,
    ))
      if (!path.includes('...') && !LOCAL_FILE.test(path) && !existsSync(join(ROOT, path)))
        report('doc-path', file, `\`${path}\` không còn tồn tại.`);
}

if (violations.length > 0) {
  console.error(violations.join('\n'));
  console.error(`✗ ${violations.length} chỗ tài liệu lệch code (scripts/check-docs.mjs)`);
  process.exitCode = 1;
} else console.log('✓ check-docs: tài liệu khớp code');
