// Mỗi trang gửi xuống trình duyệt đúng những nhóm câu mà component bên trong dùng, chạy trong `pnpm lint`:
//   - thiếu nhóm  : component đọc câu không có → trang lỗi lúc chạy
//   - thừa nhóm   : câu không ai dùng vẫn nằm trong HTML của trang
// Lần theo import từ `page.tsx` / `layout.tsx` tới mọi component, đọc `useTranslations('nhóm')` và nhãn `label`.
// `node scripts/check-i18n-pages.mjs --fix` tự điền `namespaces`, `labels` và bọc trang chưa có `MessagesProvider`.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const SRC = join(ROOT, 'apps/web/src');
const APP = join(SRC, 'app');
const ts = createRequire(join(ROOT, 'apps/web/package.json'))('typescript');
const FIX = process.argv.includes('--fix');
/** Đi kèm mọi trang, không cần khai báo (`ALWAYS` ở `lib/i18n/messages-provider.tsx`). */
const ALWAYS = new Set(['app', 'common', 'nav', 'validation']);
const PROVIDER = 'MessagesProvider';
const PROVIDER_IMPORT = `import { ${PROVIDER} } from '@/lib/i18n/messages-provider';\n`;
const violations = [];

const parsed = new Map();
function parse(path) {
  if (!parsed.has(path))
    parsed.set(
      path,
      ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX),
    );
  return parsed.get(path);
}

function resolve(from, specifier) {
  let base;
  if (specifier.startsWith('@/')) base = join(SRC, specifier.slice(2));
  else if (specifier.startsWith('.')) base = join(dirname(from), specifier);
  else return null;
  const found = ['.tsx', '.ts', '/index.ts', '/index.tsx']
    .map((end) => base + end)
    .find((p) => existsSync(p));
  return found ?? (existsSync(base) && statSync(base).isFile() ? base : null);
}

/** Tệp thật chứa một tên được `index.ts` xuất lại, để không kéo theo cả feature. */
function sourceOf(path, name, seen = new Set()) {
  if (!/index\.tsx?$/.test(path) || seen.has(path)) return path;
  seen.add(path);
  for (const node of parse(path).statements) {
    if (!ts.isExportDeclaration(node) || !node.moduleSpecifier) continue;
    const target = resolve(path, node.moduleSpecifier.text);
    if (!target) continue;
    if (!node.exportClause) {
      if (new RegExp(`export (async )?(function|const|class) ${name}\\b`).test(readFileSync(target, 'utf8')))
        return target;
    } else if (ts.isNamedExports(node.exportClause)) {
      const spec = node.exportClause.elements.find((e) => e.name.text === name);
      if (spec) return sourceOf(target, (spec.propertyName ?? spec.name).text, seen);
    }
  }
  return path;
}

/** `useTranslations()` đọc mọi nhóm. */
const WHOLE = '';
const info = new Map();
/** Câu dùng trực tiếp trong một tệp và các tệp nó kéo theo. */
function read(path) {
  if (info.has(path)) return info.get(path);
  const result = { spaces: new Set(), labels: new Set(), imports: new Set(), provides: false, client: false };
  info.set(path, result);
  const source = parse(path);
  const [first] = source.statements;
  result.client =
    !!first &&
    ts.isExpressionStatement(first) &&
    first.expression.getText(source).slice(1, -1) === 'use client';
  const translators = new Map();
  const use = (key) => {
    const [space, group] = key.split('.');
    if (space === 'label') {
      if (group) result.labels.add(group);
    } else if (!ALWAYS.has(space)) result.spaces.add(space);
  };
  const headOf = (node) => {
    if (!node) return [];
    if (ts.isStringLiteralLike(node)) return [node.text];
    if (ts.isTemplateExpression(node)) return [node.head.text];
    if (ts.isConditionalExpression(node)) return [...headOf(node.whenTrue), ...headOf(node.whenFalse)];
    return [];
  };
  const visit = (node) => {
    if (ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly) {
      const target = resolve(path, node.moduleSpecifier.text);
      const named = node.importClause?.namedBindings;
      if (target && named && ts.isNamedImports(named)) {
        for (const e of named.elements)
          if (!e.isTypeOnly) result.imports.add(sourceOf(target, (e.propertyName ?? e.name).text));
      } else if (target) result.imports.add(target);
    }
    if (ts.isCallExpression(node)) {
      const callee = node.expression.getText(source);
      if (callee === 'import' && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) {
        const target = resolve(path, node.arguments[0].text);
        if (target) result.imports.add(target);
      }
      if (callee === 'useTranslations') {
        const spaces = node.arguments[0] ? headOf(node.arguments[0]) : [WHOLE];
        for (const space of spaces) {
          if (space !== WHOLE) use(space);
          if (ts.isVariableDeclaration(node.parent)) translators.set(node.parent.name.getText(source), space);
        }
      }
      const name = callee.replace(/\.(rich|markup|raw|has)$/, '');
      const space = translators.get(name);
      if (space === 'label') for (const head of headOf(node.arguments[0])) use(`label.${head}`);
      // `useTranslations()` không có nhóm: nhóm nằm ở đầu khóa.
      if (space === WHOLE) for (const head of headOf(node.arguments[0])) if (head.includes('.')) use(head);
    }
    if (ts.isJsxOpeningLikeElement(node) && node.tagName.getText(source) === PROVIDER) result.provides = true;
    ts.forEachChild(node, visit);
  };
  visit(source);
  return result;
}

/**
 * Mọi nhóm câu mà trình duyệt cần từ một tệp trở xuống: chỉ tính từ component `'use client'` đi xuống, phần dựng ở máy
 * chủ đọc thẳng tệp câu. Dừng ở component tự có provider.
 */
function collect(entry) {
  const spaces = new Set();
  const labels = new Set();
  const seen = new Set();
  const walk = (path, inClient) => {
    const client = inClient || read(path).client;
    const visited = `${client} ${path}`;
    if (seen.has(visited) || seen.has(`true ${path}`)) return;
    seen.add(visited);
    const own = read(path);
    if (path !== entry && own.provides) return;
    if (client) {
      own.spaces.forEach((s) => spaces.add(s));
      own.labels.forEach((l) => labels.add(l));
    }
    own.imports.forEach((next) => {
      if (/\.tsx?$/.test(next)) walk(next, client);
    });
  };
  walk(entry, false);
  return { spaces: [...spaces].sort(), labels: [...labels].sort() };
}

function* routes(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* routes(path);
    else if (/^(page|layout|error|not-found)\.tsx$/.test(entry.name)) yield path;
    else if (dir !== APP && /\.tsx$/.test(entry.name)) yield path;
  }
}
/** Component ngoài `app/` tự bọc provider: khung khu vực, trang tài khoản. */
function* ownProviders(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* ownProviders(path);
    else if (path.endsWith('.tsx') && readFileSync(path, 'utf8').includes(`<${PROVIDER}`)) yield path;
  }
}

const list = (names) => `{[${names.map((n) => `'${n}'`).join(', ')}]}`;
const attributesOf = ({ spaces, labels }) =>
  (spaces.length ? ` namespaces=${list(spaces)}` : '') + (labels.length ? ` labels=${list(labels)}` : '');

function providerIn(source) {
  let found = null;
  const visit = (node) => {
    if (!found && ts.isJsxOpeningLikeElement(node) && node.tagName.getText(source) === PROVIDER) found = node;
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

/** Giá trị đang khai báo. Không phải mảng chữ viết thẳng (vd hằng số) → null, không kiểm phần đó. */
function declared(provider, source, name) {
  const attr = provider.attributes.properties.find((p) => p.name?.getText(source) === name);
  if (!attr) return [];
  const value = attr.initializer?.expression;
  if (!value || !ts.isArrayLiteralExpression(value) || !value.elements.every(ts.isStringLiteralLike))
    return null;
  return value.elements.map((e) => e.text).sort();
}

function wrapPage(path, needs) {
  const source = parse(path);
  let text = source.text;
  const page = source.statements.find(
    (n) => ts.isFunctionDeclaration(n) && n.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword),
  );
  const returns = [];
  const visit = (node) => {
    if (ts.isReturnStatement(node) && node.expression) {
      const inner = ts.isParenthesizedExpression(node.expression)
        ? node.expression.expression
        : node.expression;
      if (ts.isJsxElement(inner) || ts.isJsxSelfClosingElement(inner) || ts.isJsxFragment(inner))
        returns.push(node);
      return;
    }
    if (node !== page && ts.isFunctionLike(node)) return;
    ts.forEachChild(node, visit);
  };
  if (page) visit(page);
  if (returns.length === 0) return false;
  for (const node of returns.reverse()) {
    const inner = ts.isParenthesizedExpression(node.expression)
      ? node.expression.expression
      : node.expression;
    text =
      text.slice(0, node.expression.getStart(source)) +
      `(<${PROVIDER}${attributesOf(needs)}>${inner.getText(source)}</${PROVIDER}>)` +
      text.slice(node.expression.getEnd());
  }
  const lastImport = source.statements.filter(ts.isImportDeclaration).at(-1);
  const at = lastImport ? lastImport.getEnd() + 1 : 0;
  writeFileSync(path, text.slice(0, at) + PROVIDER_IMPORT + text.slice(at));
  return true;
}

const targets = [
  ...routes(APP),
  ...ownProviders(join(SRC, 'components')),
  ...ownProviders(join(SRC, 'features')),
];
for (const path of new Set(targets)) {
  if (path === join(APP, 'global-error.tsx')) continue;
  const where = relative(ROOT, path);
  const source = parse(path);
  const provider = providerIn(source);
  const needs = collect(path);
  if (!provider) {
    // `layout.tsx` không bọc thì dùng provider của lớp ngoài; chỉ `page.tsx` phải tự khai báo.
    if (!path.endsWith('/page.tsx') || (needs.spaces.length === 0 && needs.labels.length === 0)) continue;
    if (FIX && wrapPage(path, needs)) continue;
    violations.push(`${where}  Thiếu <${PROVIDER}${attributesOf(needs)}>.`);
    continue;
  }
  const spaces = declared(provider, source, 'namespaces');
  const labels = declared(provider, source, 'labels');
  const same = (have, want) => have === null || have.join() === want.join();
  if (same(spaces, needs.spaces) && same(labels, needs.labels)) continue;
  if (FIX) {
    const keep = provider.attributes.properties
      .filter((p) => {
        const name = p.name?.getText(source);
        return (name === 'namespaces' && spaces === null) || (name === 'labels' && labels === null);
      })
      .map((p) => ` ${p.getText(source)}`)
      .join('');
    const next = attributesOf({
      spaces: spaces === null ? [] : needs.spaces,
      labels: labels === null ? [] : needs.labels,
    });
    writeFileSync(
      path,
      `${source.text.slice(0, provider.getStart(source))}<${PROVIDER}${next}${keep}>${source.text.slice(provider.getEnd())}`,
    );
    continue;
  }
  const diff = (name, have, want) =>
    have === null
      ? []
      : [
          ...want.filter((n) => !have.includes(n)).map((n) => `thiếu ${name} "${n}"`),
          ...have.filter((n) => !want.includes(n)).map((n) => `thừa ${name} "${n}"`),
        ];
  violations.push(
    `${where}  ${[...diff('nhóm', spaces, needs.spaces), ...diff('nhãn', labels, needs.labels)].join(', ')}.`,
  );
}

if (violations.length > 0) {
  console.error(violations.join('\n'));
  console.error(
    `✗ ${violations.length} trang khai báo sai nhóm câu. Chạy: node scripts/check-i18n-pages.mjs --fix`,
  );
  process.exitCode = 1;
} else console.log(FIX ? '✓ Đã điền nhóm câu cho mọi trang.' : '✓ Mọi trang khai báo đúng nhóm câu.');
