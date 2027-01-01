// Kiểm tài liệu khớp với code thật, chạy trong `pnpm lint`:
//   - doc-model       : mọi bảng, cột, enum của schema.prisma có trong docs/04-DATA-MODEL.md
//   - doc-env         : mọi biến môi trường của API có trong apps/api/.env.example
//   - doc-path        : tệp mà tài liệu đang dùng nhắc tới còn tồn tại
//   - guide-text      : tên nút, menu in đậm trong docs/guide có thật trên màn hình
//   - guide-menu      : mục menu nào cũng có trong hướng dẫn
//   - release-note    : mẩu ghi chú phát hành đúng mẫu, tính năng mới có hướng dẫn
//   - release-missing : nhánh đổi phần người dùng thấy thì phải kèm mẩu ghi chú
// Các luật khác về tài liệu (README, spec, nhật ký, ADR) nằm ở check-structure.mjs.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { GUIDE, NEXT, nextFiles, noteProblems, parseNote, RELEASES } from './release-notes.mjs';
import { normalize, uiTexts } from './ui-texts.mjs';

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
  const DOCS = ['apps/api/.env.example', 'docs/06-DEPLOY.md'];
  const doc = DOCS.map(read).join('\n');
  const names = new Set([...read(SOURCE).matchAll(/^ {2,6}([A-Z][A-Z0-9_]{3,}):/gm)].map(([, name]) => name));
  for (const name of names)
    if (!mentions(doc, name)) report('doc-env', SOURCE, `${name} chưa có trong ${DOCS.join(', ')}.`);
}

// ---------------------------------------------------------------- Đường dẫn trong tài liệu đang dùng
{
  // Nhật ký, ADR, spec và khảo sát ghi lại lúc viết nên không sửa theo code.
  const HISTORY = /^docs\/(progress|decisions|features|research|test-cases|releases|01-ROADMAP)/;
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

// ---------------------------------------------------------------- Hướng dẫn sử dụng
{
  const NAVIGATION = 'apps/web/messages/vi/nav.json';
  const shown = uiTexts(ROOT);
  const named = new Set();
  for (const file of readdirSync(join(ROOT, GUIDE)).filter(
    (name) => name.endsWith('.md') && name !== 'README.md',
  )) {
    const path = `${GUIDE}/${file}`;
    read(path)
      .split('\n')
      .forEach((line, i) => {
        for (const [, bold] of line.matchAll(/\*\*(.+?)\*\*/g)) {
          named.add(normalize(bold.replace(/:$/, '')));
          // Chữ đậm kết thúc bằng dấu hai chấm là ý mở đầu của gạch đầu dòng, không phải tên nút.
          if (!bold.endsWith(':') && !shown.has(normalize(bold)))
            report(
              'guide-text',
              `${path}:${i + 1}`,
              `Màn hình không có chữ "${bold}". Sửa theo tên đang hiển thị.`,
            );
        }
      });
  }
  const labels = Object.values(JSON.parse(read(NAVIGATION)).item);
  if (labels.length === 0) report('guide-menu', NAVIGATION, 'Không đọc được mục menu.');
  for (const label of new Set(labels))
    if (!named.has(label))
      report('guide-menu', GUIDE, `Mục menu "${label}" chưa có trong hướng dẫn (in đậm tên mục).`);
}

// ---------------------------------------------------------------- Ghi chú phát hành
for (const name of nextFiles(ROOT)) {
  const note = parseNote(ROOT, name);
  for (const problem of noteProblems(ROOT, note)) report('release-note', note.path, problem);
}

{
  // Phần người dùng thấy hoặc gọi được. Test và chữ ngôn ngữ khác đi cùng các tệp này.
  const VISIBLE = /^(apps\/web\/(src|messages)|apps\/api\/src\/modules|packages\/shared\/src)\//;
  const TEST = /__tests__|\.spec\.tsx?$/;
  // CI chỉ tải commit gộp thử: cha thứ nhất của nó là nhánh đích.
  const isMerge = (git('rev-list', '--parents', '-1', 'HEAD') ?? '').split(' ').length === 3;
  const base =
    git('merge-base', 'origin/dev', 'HEAD') ??
    git('merge-base', 'origin/main', 'HEAD') ??
    (isMerge ? git('rev-parse', 'HEAD^1') : null);
  const lines = (text) => (text ? text.split('\n') : []);
  const changed = base
    ? [...lines(git('diff', '--name-only', base)), ...lines(git('ls-files', '-o', '--exclude-standard'))]
    : [];
  const visible = changed.filter((path) => VISIBLE.test(path) && !TEST.test(path));
  if (visible.length > 0 && !changed.some((path) => path.startsWith(`${RELEASES}/`)))
    report(
      'release-missing',
      NEXT,
      `Nhánh đổi ${visible.length} tệp người dùng thấy (vd ${visible[0]}): thêm một mẩu ghi chú, mẫu ở ${RELEASES}/README.md.`,
    );
}

if (violations.length > 0) {
  console.error(violations.join('\n'));
  console.error(`✗ ${violations.length} chỗ tài liệu lệch code (scripts/check-docs.mjs)`);
  process.exitCode = 1;
} else console.log('✓ check-docs: tài liệu khớp code, ghi chú phát hành đủ');
