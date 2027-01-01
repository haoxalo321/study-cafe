// Kiểm câu chữ (ADR-009), chạy trong `pnpm lint` ở thư mục gốc:
//   - i18n-keys    : mọi ngôn ngữ có cùng tệp, cùng khóa, cùng biến và thẻ; câu viết đúng cú pháp ICU
//   - i18n-unused  : khóa không còn ai dùng
//   - i18n-optional: ghi "(không bắt buộc)", "(bắt buộc)", "*" trong nhãn thay vì dùng `optional` của ô nhập
//   - i18n-text    : chữ hiển thị viết thẳng trong code thay vì ở tệp câu, gồm cả hằng số `*_LABEL` của shared
//   - i18n-format  : định dạng ngày, số ngoài `apps/web/src/lib/format.ts`
// Ngoại lệ có lý do: `// check-allow i18n-text: <lý do>` ở cùng dòng hoặc dòng ngay trên.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const WEB = 'apps/web';
const MESSAGES = `${WEB}/messages`;
const API_MESSAGES = 'apps/api/src/messages';
/** Câu của màn hình ở web, câu dùng chung web và API ở shared, câu của API (lỗi, email). */
const MESSAGE_ROOTS = [MESSAGES, 'packages/shared/src/messages', API_MESSAGES];
/** Web và API có thể có nhóm trùng tên (`common`), nên khóa của API mang tiền tố riêng khi đối chiếu. */
const idPrefix = (root) => (root === API_MESSAGES ? 'api:' : '');
const BASE_LOCALE = 'vi';
const FORMAT_LAYER = `${WEB}/src/lib/format.ts`;
const SOURCE_DIRS = ['apps/api/src', `${WEB}/src`, 'packages/shared/src'];
const SKIP_DIRS = new Set(['node_modules', 'generated', 'dist', '.next', '__tests__']);
const requireWeb = createRequire(join(ROOT, WEB, 'package.json'));
const ts = requireWeb('typescript');
// Bộ đọc cú pháp ICU mà next-intl đang dùng, không cài thêm.
const requireIntl = createRequire(createRequire(requireWeb.resolve('next-intl')).resolve('use-intl'));
const { IntlMessageFormat } = requireIntl('intl-messageformat');

const violations = [];
const report = (rule, where, message) => violations.push(`${where}  [${rule}] ${message}`);
const read = (path) => readFileSync(join(ROOT, path), 'utf8');

// --- Tệp câu

function flatten(tree, prefix = '') {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [[prefix + key, value]] : flatten(value, `${prefix}${key}.`),
  );
}

/** Tên biến và thẻ có trong câu, gồm cả phần nằm trong nhánh plural / select. */
function placeholders(nodes, found = new Set()) {
  for (const node of nodes) {
    // Kiểu nút của bộ đọc ICU: 0 = chữ, 7 = dấu #, 8 = thẻ, còn lại = biến.
    if (node.type === 0 || node.type === 7) continue;
    found.add(node.type === 8 ? `<${node.value}>` : `{${node.value}}`);
    if (node.children) placeholders(node.children, found);
    for (const option of Object.values(node.options ?? {})) placeholders(option.value, found);
  }
  return found;
}

function placeholdersOf(path, key, text) {
  try {
    return [...placeholders(IntlMessageFormat.__parse(text))].sort().join(' ');
  } catch (error) {
    report('i18n-keys', path, `"${key}" sai cú pháp: ${error.message}`);
    return null;
  }
}

const localeSource = read('packages/shared/src/constants/locale.ts');
const locales = [.../LOCALE = \{([^}]*)\}/.exec(localeSource)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
const baseKeys = new Map();
const OPTIONAL_IN_LABEL = /\([^)]*(bắt buộc|optional|required)[^)]*\)$| \*$/i;

function checkOptional(path, id, text) {
  if (OPTIONAL_IN_LABEL.test(text.trim()))
    report(
      'i18n-optional',
      path,
      `"${id}": bỏ phần trong ngoặc hoặc dấu *. Ô bỏ trống được thì thêm \`optional\` vào ô nhập hoặc dùng <OptionalMark />.`,
    );
}

function checkMessages(root) {
  const namespaces = readdirSync(join(ROOT, root, BASE_LOCALE)).filter((file) => file.endsWith('.json'));
  for (const file of namespaces) {
    const path = `${root}/${BASE_LOCALE}/${file}`;
    for (const [key, text] of flatten(JSON.parse(read(path)))) {
      const id = `${idPrefix(root)}${file.replace('.json', '')}.${key}`;
      if (baseKeys.has(id)) report('i18n-keys', path, `"${id}" đã có ở ${baseKeys.get(id).path}.`);
      checkOptional(path, id, text);
      baseKeys.set(id, { path, key, used: placeholdersOf(path, key, text) });
    }
  }

  for (const locale of readdirSync(join(ROOT, root)))
    if (!locale.endsWith('.ts') && !locales.includes(locale))
      report('i18n-keys', `${root}/${locale}`, 'Ngôn ngữ chưa khai báo trong `LOCALE` (packages/shared).');

  for (const locale of locales.filter((l) => l !== BASE_LOCALE)) {
    const dir = `${root}/${locale}`;
    const files = existsSync(join(ROOT, dir)) ? readdirSync(join(ROOT, dir)) : [];
    for (const file of files.filter((f) => !namespaces.includes(f)))
      report('i18n-keys', `${dir}/${file}`, `Bản gốc (${BASE_LOCALE}) không có tệp này.`);
    for (const file of namespaces) {
      const path = `${dir}/${file}`;
      if (!files.includes(file)) {
        report('i18n-keys', path, 'Thiếu tệp dịch.');
        continue;
      }
      const translated = new Map(flatten(JSON.parse(read(path))));
      const base = `${root}/${BASE_LOCALE}/${file}`;
      for (const { path: from, key, used } of baseKeys.values()) {
        if (from !== base) continue;
        const text = translated.get(key);
        translated.delete(key);
        if (!text?.trim()) {
          report('i18n-keys', path, `Thiếu câu "${key}".`);
          continue;
        }
        checkOptional(path, `${idPrefix(root)}${file.replace('.json', '')}.${key}`, text);
        const found = placeholdersOf(path, key, text);
        if (used !== null && found !== null && used !== found)
          report('i18n-keys', path, `"${key}" dùng [${found}], bản gốc dùng [${used}].`);
      }
      for (const key of translated.keys()) report('i18n-keys', path, `Bản gốc không có câu "${key}".`);
    }
  }
}
MESSAGE_ROOTS.forEach(checkMessages);

// --- Mã nguồn

function* walk(dir) {
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) yield* walk(path);
    else if (/\.tsx?$/.test(entry.name)) yield path;
  }
}

const VIETNAMESE = /[à-ỹđ]/i;
const WORD = /\p{L}{2,}/u;
const TRANSLATORS = new Set(['useTranslations', 'getTranslations']);
const INTL_METHODS = new Set(['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString']);
/** Câu mang mã, dịch ở nơi hiển thị: `msg('common.http.busy')`, `validationText('email')`, `labelRef('role', role)`. */
const MESSAGE_CALLS = {
  msg: (key) => `api:${key}`,
  messageRef: (key) => key,
  validationText: (key) => `validation\\.${key}`,
  labelRef: (key) => `label\\.${key}\\..+`,
  labelOf: (key) => `label\\.${key}\\..+`,
  labelLookup: (key) => `label\\.${key}\\..+`,
};
/** Tệp chỉ có chữ cho người vận hành: log, cấu hình máy chủ, chữ có dấu để bỏ dấu trong SQL. */
const NOT_FOR_READERS = new Set(
  [
    'config/env',
    'core/database/database-busy',
    'core/database/fold-sql',
    'core/security/password-hash-queue',
    'main',
  ].map((file) => `apps/api/src/${file}.ts`),
);
/** Chữ chỉ lập trình viên thấy: log, `new Error()`, mô tả số đo. */
const isDeveloperText = (node, source) => {
  if (NOT_FOR_READERS.has(source.fileName)) return true;
  if (ts.isPropertyAssignment(node.parent) && node.parent.name.getText(source) === 'help') return true;
  for (let parent = node.parent; parent && !ts.isStatement(parent); parent = parent.parent) {
    if (ts.isCallExpression(parent) && /(^|\.)logger\.\w+$/i.test(parent.expression.getText(source)))
      return true;
    if (ts.isNewExpression(parent) && parent.expression.getText(source) === 'Error') return true;
  }
  return false;
};

/** `useTranslations('auth')` → tên biến nhận kết quả. */
function translatorOf(node, source) {
  if (!ts.isVariableDeclaration(node) || !node.initializer) return null;
  const call = ts.isAwaitExpression(node.initializer) ? node.initializer.expression : node.initializer;
  if (!ts.isCallExpression(call) || !TRANSLATORS.has(call.expression.getText(source))) return null;
  const [namespace] = call.arguments;
  return { name: node.name.getText(source), namespace: namespace ? namespace.text : '' };
}

/** Mọi khóa có thể nhận được từ một đối số: chuỗi, `a ? 'x' : 'y'`, `` `nhom.${x}` ``. Không đọc được → null. */
function keyPatterns(node) {
  if (ts.isStringLiteralLike(node)) return [node.text.replace(/\./g, '\\.')];
  if (ts.isConditionalExpression(node)) {
    const both = [keyPatterns(node.whenTrue), keyPatterns(node.whenFalse)];
    return both.includes(null) ? null : both.flat();
  }
  if (ts.isTemplateExpression(node)) {
    const parts = [node.head.text, ...node.templateSpans.map((span) => span.literal.text)];
    return [parts.map((part) => part.replace(/\./g, '\\.')).join('[^.]+')];
  }
  return null;
}

const usedKeys = [];
const files = SOURCE_DIRS.flatMap((dir) => [...walk(dir)]);

for (const path of files) {
  const text = read(path);
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const lines = text.split('\n');
  const inWeb = path.startsWith(`${WEB}/`);
  const translators = new Map();
  const at = (node) => source.getLineAndCharacterOfPosition(node.getStart(source)).line;
  const allowed = (rule, line) =>
    [lines[line], lines[line - 1]].some((l) => new RegExp(`check-allow ${rule}: \\S`).test(l ?? ''));
  const displayText = (node) => {
    if (isDeveloperText(node, source) || allowed('i18n-text', at(node))) return;
    const shown = node.getText(source).trim().replace(/\s+/g, ' ').slice(0, 60);
    report('i18n-text', `${path}:${at(node) + 1}`, `${shown}: đặt câu trong ${MESSAGES}/.`);
  };

  const collect = (node) => {
    const found = translatorOf(node, source);
    if (found) translators.set(found.name, [...(translators.get(found.name) ?? []), found.namespace]);
    ts.forEachChild(node, collect);
  };
  if (inWeb) collect(source);

  const visit = (node) => {
    if (ts.isJsxText(node) && WORD.test(node.text) && (inWeb || VIETNAMESE.test(node.text)))
      displayText(node);
    else if (
      (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) &&
      VIETNAMESE.test(node.text)
    )
      displayText(node);
    if (inWeb && path !== FORMAT_LAYER) {
      const formats =
        (ts.isPropertyAccessExpression(node) && node.expression.getText(source) === 'Intl') ||
        (ts.isPropertyAccessExpression(node) && INTL_METHODS.has(node.name.text));
      if (formats && !allowed('i18n-format', at(node)))
        report(
          'i18n-format',
          `${path}:${at(node) + 1}`,
          `Dùng \`useFormat()\` hoặc hàm trong ${FORMAT_LAYER}.`,
        );
    }
    // Hằng số `*_LABEL` dựng từ tệp câu: `LABEL.internshipStatus`.
    if (ts.isPropertyAccessExpression(node) && node.expression.getText(source) === 'LABEL')
      usedKeys.push(new RegExp(`^label\\.${node.name.text}(\\.|$)`));
    const toPattern = ts.isCallExpression(node) && MESSAGE_CALLS[node.expression.getText(source)];
    if (toPattern && node.arguments.length > 0)
      for (const pattern of keyPatterns(node.arguments[0]) ?? [])
        usedKeys.push(new RegExp(`^${toPattern(pattern)}$`));
    // Mã câu của API đặt trong hằng số có kiểu `ApiMessageKey`.
    if (ts.isStringLiteralLike(node) && baseKeys.has(`api:${node.text}`))
      usedKeys.push(new RegExp(`^api:${node.text.replace(/\./g, '\\.')}$`));
    if (ts.isCallExpression(node) && node.arguments.length > 0) {
      const target = ts.isPropertyAccessExpression(node.expression)
        ? node.expression.expression
        : node.expression;
      const spaces = ts.isIdentifier(target) ? translators.get(target.text) : undefined;
      if (spaces) {
        const patterns = keyPatterns(node.arguments[0]);
        if (patterns)
          for (const space of spaces)
            for (const pattern of patterns)
              usedKeys.push(new RegExp(`^${space ? `${space.replace(/\./g, '\\.')}\\.` : ''}${pattern}$`));
        else if (!allowed('i18n-unused', at(node)))
          report(
            'i18n-unused',
            `${path}:${at(node) + 1}`,
            'Khóa câu phải đọc được từ code: viết thẳng, hoặc ghép `nhóm.${biến}`.',
          );
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

for (const [id, { path, key }] of baseKeys)
  if (!usedKeys.some((pattern) => pattern.test(id)))
    report('i18n-unused', path, `Không ai dùng câu "${key}".`);

if (violations.length > 0) {
  console.error(violations.join('\n'));
  console.error(`✗ ${violations.length} vi phạm luật câu chữ (scripts/check-i18n.mjs)`);
  process.exitCode = 1;
} else console.log(`✓ check-i18n: ${baseKeys.size} câu, không câu thừa, không chữ viết thẳng trong code`);
