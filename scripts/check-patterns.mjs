// Kiểm các luật linter không bắt được (chạy trong `pnpm lint` ở thư mục gốc):
//   - .claude/rules/no-magic-strings.md : không gõ tay giá trị enum, prefix API, đường dẫn trang
//   - .claude/rules/reuse.md        : hằng số chuỗi cùng giá trị không khai báo ở ≥ 2 file
//   - .claude/rules/frontend.md     : không dùng nút ghost có chữ (trông như chữ thường); không fetch / NEXT_PUBLIC_ /
//                                      màu cứng / components/ui/select dùng thẳng
//   - .claude/rules/backend.md      : process.env chỉ ở config/, không console.*, giờ qua ClockPort, không HttpException
//                                      trong domain/application, không RawUnsafe, không tự mở transaction, mọi endpoint
//                                      khai báo quyền
//   - .claude/rules/backend.md      : không class-validator / class-transformer / nestjs-zod
//   - Mọi code                      : không any / @ts-ignore / @ts-nocheck; tắt lint phải ghi lý do (`-- lý do`)
// Ngoại lệ có lý do: thêm `// check-allow <tên-luật>: <lý do>` ở cùng dòng hoặc dòng ngay trên (lý do bắt buộc).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const SOURCE_DIRS = ['apps/api/src', 'apps/web/src', 'packages/shared/src'];
const SKIP_DIRS = new Set(['node_modules', 'generated', 'dist', '.next', '__tests__']);

/** File định nghĩa hằng số enum-like: nguồn để lấy danh sách giá trị, và được phép chứa literal. */
const ENUM_DEFINITION_FILES = [
  ...readdirSync(join(ROOT, 'packages/shared/src/enums')).map((name) => `packages/shared/src/enums/${name}`),
  'packages/shared/src/errors/error-codes.ts',
  'apps/api/src/common/errors/domain-error.ts',
];
const API_ROUTES_FILE = 'packages/shared/src/constants/api-routes.ts';
const WEB_ROUTES_FILE = 'apps/web/src/config/routes.ts';

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else if (/\.(ts|tsx)$/.test(name)) yield path;
  }
}

const files = SOURCE_DIRS.flatMap((d) => [...walk(join(ROOT, d))]).map((abs) => ({
  rel: relative(ROOT, abs).split(sep).join('/'),
  lines: readFileSync(abs, 'utf8').split('\n'),
}));

/** Giá trị VIẾT_HOA trong các object `as const` của file định nghĩa. */
const enumValues = new Set(
  ENUM_DEFINITION_FILES.flatMap((f) =>
    [...readFileSync(join(ROOT, f), 'utf8').matchAll(/^\s*\w+:\s*'([A-Z][A-Z0-9_]+)'/gm)].map((m) => m[1]),
  ),
);
const enumLiteral = new RegExp(`(['"\`])(${[...enumValues].join('|')})\\1`);
/** `CODE: 'CODE'` là dòng định nghĩa một bộ mã (mã cột Excel, mã nút trong email), không phải dùng giá trị enum. */
const withoutCodeDefinition = (line) => line.replace(/\b([A-Z][A-Z0-9_]*): '\1'/g, '');
const isComment = (line) => /^\s*(\/\/|\*|\/\*)/.test(line);

const API_SRC = 'apps/api/src/';
const WEB_SRC = 'apps/web/src/';
const isApi = (f) => f.rel.startsWith(API_SRC);
const isWeb = (f) => f.rel.startsWith(WEB_SRC);
/** domain/ hoặc application/ của 1 module API — tầng trong, TS thuần (backend.md Dependency Rule). */
const isInnerLayer = (f) => /^apps\/api\/src\/modules\/[^/]+\/(domain|application)\//.test(f.rel);

const RULES = [
  {
    name: 'api-process-env',
    applies: (f) => isApi(f) && !f.rel.startsWith(`${API_SRC}config/`),
    pattern: /\bprocess\.env\b/,
    message: 'process.env chỉ đọc ở src/config/ (schema zod) — nơi khác inject ENV (backend.md).',
  },
  {
    name: 'api-console',
    applies: isApi,
    pattern: /\bconsole\.(log|debug|info|warn|error|trace)\(/,
    message: 'Không console.* trong API — dùng Logger của Nest (backend.md).',
  },
  {
    name: 'api-clock',
    applies: isInnerLayer,
    pattern: /\bnew Date\(\)|\bDate\.now\(\)/,
    message: 'Domain / application lấy giờ qua ClockPort, không new Date() / Date.now() (backend.md).',
  },
  {
    name: 'api-http-in-inner-layer',
    applies: isInnerLayer,
    pattern: /\b[A-Z][A-Za-z]*Exception\b/,
    message:
      'Domain / application ném DomainError (NotFoundError, ConflictError…), không HttpException (backend.md).',
  },
  {
    name: 'api-raw-unsafe',
    applies: isApi,
    pattern: /\$(query|execute)RawUnsafe\b/,
    message: 'Raw SQL dùng $queryRaw / $executeRaw tagged template, không *Unsafe (backend.md).',
  },
  {
    name: 'api-own-transaction',
    applies: (f) => f.rel.startsWith(`${API_SRC}modules/`),
    pattern: /\$transaction\(|@Transactional\(/,
    message:
      'Không tự mở transaction — command dùng TransactionPort.run, adapter dùng txHost.tx (backend.md).',
  },
  {
    name: 'api-argon2',
    applies: (f) => isApi(f) && !f.rel.startsWith(`${API_SRC}core/security/`),
    pattern: /from ['"]argon2['"]/,
    message:
      'Băm mật khẩu qua PasswordHasherPort (seed: hashPassword) để dùng chung một cấu hình và một hàng chờ.',
  },
  {
    name: 'api-class-validator',
    applies: isApi,
    pattern: /from ['"](class-validator|class-transformer|nestjs-zod)['"]/,
    message: 'Validate bằng schema zod ở packages/shared + @Body({ schema }) — không class DTO (backend.md).',
  },
  {
    name: 'web-fetch',
    applies: (f) => /^apps\/web\/src\/(features|components|app)\//.test(f.rel),
    pattern: /(?<![.\w])fetch\(/,
    message: 'Gọi API qua lib/api (http-client / server-fetch), không fetch thẳng (frontend.md).',
  },
  {
    name: 'web-public-env',
    applies: isWeb,
    pattern: /\bNEXT_PUBLIC_\w+/,
    message: 'Không đưa cấu hình (URL API…) ra client qua NEXT_PUBLIC_* (frontend.md).',
  },
  {
    name: 'web-hardcoded-color',
    applies: (f) => isWeb(f) && !f.rel.startsWith(`${WEB_SRC}components/ui/`),
    pattern: /-\[#[0-9a-fA-F]{3,8}\]|\brgba?\(|\boklch\(/,
    message: 'Màu dùng token (bg-primary, text-muted-foreground…), không mã màu trực tiếp (frontend.md).',
  },
  {
    name: 'web-ui-select-direct',
    applies: (f) => isWeb(f) && !/components\/(ui\/|common\/(option-select|form-field)\.tsx$)/.test(f.rel),
    pattern: /from ['"]@\/components\/ui\/select['"]/,
    message:
      'Ô chọn dùng OptionSelect / SelectField (components/common), không components/ui/select thẳng (frontend.md).',
  },
  {
    name: 'no-any',
    applies: () => true,
    pattern: /\bas any\b|:\s*any\b|<any>|\bany\[\]/,
    message: 'Không dùng any — khai kiểu đúng hoặc unknown + thu hẹp.',
  },
  {
    name: 'no-ts-ignore',
    applies: () => true,
    pattern: /@ts-(ignore|nocheck)\b/,
    message: 'Không tắt kiểm kiểu — sửa kiểu; bất khả kháng thì @ts-expect-error kèm lý do.',
  },
  {
    name: 'lint-disable-reason',
    applies: () => true,
    pattern: /(eslint|oxlint)-disable(?!.*\s--\s*\S)/,
    message: 'Tắt lint phải ghi lý do: `// eslint-disable-next-line <luật> -- <lý do>`.',
  },
  {
    name: 'enum-literal',
    applies: (f) => !ENUM_DEFINITION_FILES.includes(f.rel),
    pattern: { test: (line) => enumLiteral.test(withoutCodeDefinition(line)) },
    message: 'Giá trị enum gõ tay — dùng hằng số (Role.X, AccountStatus.X, Permission.X, ErrorCode.X...).',
  },
  {
    name: 'api-prefix',
    applies: (f) => f.rel !== API_ROUTES_FILE,
    pattern: /['"`/]api\/v1\b/,
    message: 'Đường dẫn API gõ tay — dùng apiUrl(API_ROUTES.X) / API_PREFIX từ @cafe/shared.',
  },
  {
    name: 'web-route',
    applies: (f) => f.rel.startsWith('apps/web/') && f.rel !== WEB_ROUTES_FILE,
    pattern: /(?<!Props<)(['"`])\/(login|accounts)\b/,
    message: 'Đường dẫn trang gõ tay — dùng ROUTES.X từ @/config/routes.',
  },
];

/** Luật xét cả dòng chú thích (vì đối tượng của nó nằm trong chú thích). */
const COMMENT_RULES = new Set(['lint-disable-reason', 'no-ts-ignore']);
/** `// check-allow <luật>: <lý do>` cùng dòng hoặc dòng ngay trên — lý do ≥ 10 ký tự. */
const allowed = (lines, i, rule) =>
  [lines[i], lines[i - 1] ?? ''].some((l) => new RegExp(`check-allow ${rule}:\\s*\\S.{9,}`).test(l));

const violations = [];
for (const file of files) {
  file.lines.forEach((line, i) => {
    for (const rule of RULES) {
      if (isComment(line) && !COMMENT_RULES.has(rule.name)) continue;
      if (rule.applies(file) && rule.pattern.test(line) && !allowed(file.lines, i, rule.name)) {
        violations.push(`${file.rel}:${i + 1}  [${rule.name}] ${rule.message}`);
      }
    }
  });
}

// frontend.md: chữ hiển thị không viết tắt nội bộ. Giữ chữ viết tắt phổ biến: SĐT,
// STT, VAT, QR… (không nằm trong danh sách dưới). Bỏ qua chú thích (kể cả {/* … */}).
const UI_ABBREVIATION = /(?<![\w\-/.@])(NV|KH|TK|MK|TT|HĐ|SL|ĐG|VD|Vd|vd)(?![\w\-/])/;
const UI_ABBREVIATION_FULL =
  'NV → nhân viên, KH → khách, TK → tài khoản, MK → mật khẩu, TT → thanh toán, HĐ → hóa đơn, SL → số lượng, ĐG → đơn giá, VD → ví dụ';
const withoutComments = (line) => line.replace(/\{?\/\*.*?\*\/\}?/g, '').replace(/(^|\s)\/\/.*$/, '');
for (const file of files) {
  let inBlock = false;
  file.lines.forEach((line, i) => {
    const trimmed = line.trim();
    if (inBlock) {
      if (trimmed.includes('*/')) inBlock = false;
      return;
    }
    if (/^(\{?\/\*)/.test(trimmed) && !trimmed.includes('*/')) {
      inBlock = true;
      return;
    }
    if (isComment(line)) return;
    if (UI_ABBREVIATION.test(withoutComments(line)) && !allowed(file.lines, i, 'ui-abbreviation')) {
      violations.push(
        `${file.rel}:${i + 1}  [ui-abbreviation] Chữ hiển thị không viết tắt: ${UI_ABBREVIATION_FULL}.`,
      );
    }
  });
}

// ui-wording.md: câu chữ như phần mềm trên thị trường. Chỉ xét dòng có tiếng Việt, bỏ chú thích.
const UI_WORDING_SKIP = /\/generated\//;
const VIETNAMESE = /[à-ỹđ]/i;
const UI_WORDING = [
  [/\S\s+—(\s|$)|^\s*—\s+\S|['"`]\s*—\s+\S/, 'không nối vế bằng "—", tách thành 2 câu'],
  [/[Bb]ạn vui lòng/, '"Bạn vui lòng" → "Vui lòng"'],
  [/(?<=[à-ỹđ\w,.}"“] )links?(?=[\s.,:;)”"'`<!?]|$)(?!\s*[=:({])/i, '"link" → "liên kết"'],
  [/(?<=[à-ỹđ\w,.}"“] )file(?=[\s.,:;)”"'`<!?]|$)(?!\s*[=({])/i, '"file" → "tệp"'],
  [/(?<![\p{L}\w])[Bb]ấm(?![\p{L}\w])/u, '"bấm" → "nhấn"'],
  [/(?<![\p{L}\w])(loại vé|gói giờ)(?![\p{L}\w])/iu, '"loại vé", "gói giờ" → "combo giờ"'],
];
const CODE_WORD = /^\s*(import|export (type|interface)|const \w+ =\s*$)/;
for (const file of files) {
  if (UI_WORDING_SKIP.test(file.rel)) continue;
  let inBlock = false;
  file.lines.forEach((line, i) => {
    const trimmed = line.trim();
    if (inBlock) {
      if (trimmed.includes('*/')) inBlock = false;
      return;
    }
    if (/^(\{?\/\*)/.test(trimmed) && !trimmed.includes('*/')) {
      inBlock = true;
      return;
    }
    if (isComment(line) || CODE_WORD.test(line)) return;
    const text = withoutComments(line);
    if (!VIETNAMESE.test(text) || /logger\.\w+\(/.test(text) || allowed(file.lines, i, 'ui-wording')) return;
    for (const [pattern, hint] of UI_WORDING) {
      if (pattern.test(text))
        violations.push(`${file.rel}:${i + 1}  [ui-wording] ${hint} (.claude/rules/ui-wording.md).`);
    }
  });
}

// frontend.md §Danh sách và bảng: bảng vẽ dòng từ dữ liệu phải phân trang.
for (const file of files) {
  if (!/^apps\/web\/src\/features\/.*\.tsx$/.test(file.rel)) continue;
  const source = file.lines.join('\n');
  const mapsRows = [...source.matchAll(/<TableBody[^>]*>([\s\S]*?)<\/TableBody>/g)].some(([, body]) =>
    /\.map\(/.test(body),
  );
  if (!mapsRows || /<PaginationBar|check-allow web-unpaged-table:\s*\S.{9,}/.test(source)) continue;
  violations.push(
    `${file.rel}  [web-unpaged-table] Bảng không phân trang sẽ dài ra theo dữ liệu: dùng <PaginationBar> (trang từ API, hoặc usePagedRows khi số dòng có giới hạn).`,
  );
}

// Schema không nạp câu mặc định của zod thì trang chỉ dùng schema đó báo lỗi bằng tiếng Anh.
const ZOD_LOCALE_FILE = 'packages/shared/src/schemas/common/zod-locale.ts';
for (const file of files) {
  if (!file.rel.startsWith('packages/shared/src/') || file.rel === ZOD_LOCALE_FILE) continue;
  const source = file.lines.join('\n');
  if (!/^import \{ z \} from 'zod';/m.test(source)) continue;
  if (!/^import (?!type )[^;]*(primitives|zod-locale)\.js';/m.test(source))
    violations.push(
      `${file.rel}  [zod-locale] Tệp dùng zod phải import '../common/zod-locale.js' (câu lỗi mặc định tiếng Việt).`,
    );
}

// Câu tiếng Việt trong tệp dịch theo cùng luật câu chữ.
const VI_MESSAGES = ['apps/web/messages/vi', 'packages/shared/src/messages/vi'];
for (const path of VI_MESSAGES.flatMap((dir) =>
  readdirSync(join(ROOT, dir)).map((name) => `${dir}/${name}`),
)) {
  readFileSync(join(ROOT, path), 'utf8')
    .split('\n')
    .forEach((line, i) => {
      const text = line.replace(/^\s*"[^"]+":\s*/, '');
      const where = `${path}:${i + 1}`;
      if (UI_ABBREVIATION.test(text))
        violations.push(`${where}  [ui-abbreviation] Chữ hiển thị không viết tắt: ${UI_ABBREVIATION_FULL}.`);
      for (const [pattern, hint] of UI_WORDING)
        if (pattern.test(text))
          violations.push(`${where}  [ui-wording] ${hint} (.claude/rules/ui-wording.md).`);
    });
}

// backend.md: mọi endpoint khai báo @RequirePermission, @SignedIn hoặc @Public, ở method hoặc ở class.
const ROUTE_DECORATOR = /^\s*@(Get|Post|Put|Patch|Delete)\(/;
const ACCESS_DECORATOR = /@(RequirePermission|SignedIn|Public)\(/;
for (const file of files.filter((f) => f.rel.endsWith('.controller.ts'))) {
  const classLine = file.lines.findIndex((l) => /^export class /.test(l));
  const classLevel = file.lines.slice(0, Math.max(classLine, 0)).some((l) => ACCESS_DECORATOR.test(l));
  if (classLevel) continue;
  file.lines.forEach((line, i) => {
    if (!ROUTE_DECORATOR.test(line)) return;
    // Khối decorator của method: các dòng liền trên / dưới bắt đầu bằng @ (hoặc tiếp dòng của decorator) tới chữ ký method.
    let start = i;
    while (
      start > 0 &&
      /^\s*(@|\)|\}|[A-Za-z_'"`,.\[\]]|\/\/)/.test(file.lines[start - 1]) &&
      !/^\s*$/.test(file.lines[start - 1]) &&
      !/[;{]\s*$/.test(file.lines[start - 1])
    )
      start--;
    let end = i;
    while (
      end < file.lines.length - 1 &&
      !/\)\s*(:\s*[^{]+)?\{\s*$|^\s*(async\s+)?\w+\(/.test(file.lines[end])
    )
      end++;
    const block = file.lines.slice(start, end + 1).join('\n');
    if (!ACCESS_DECORATOR.test(block) && !allowed(file.lines, i, 'api-endpoint-access')) {
      violations.push(
        `${file.rel}:${i + 1}  [api-endpoint-access] Endpoint thiếu @RequirePermission(...), @SignedIn() hoặc @Public() (backend.md §Phân quyền).`,
      );
    }
  });
}

// UI: nút ghost (không viền, không nền) chỉ dành cho nút icon — nút có chữ trông như chữ thường, người dùng không
// nghĩ là bấm được. Nút chữ dùng default / outline / secondary / destructive; link điều hướng dùng `MoreLink`.
for (const file of files) {
  if (!file.rel.startsWith('apps/web/') || file.rel.includes('/components/ui/')) continue;
  const src = file.lines.join('\n');
  for (const m of src.matchAll(/<Button\b/g)) {
    const end = src.indexOf('</Button>', m.index);
    const selfClose = src.indexOf('/>', m.index);
    const stop = end === -1 ? selfClose : selfClose === -1 ? end : Math.min(end, selfClose);
    const tag = src.slice(m.index, stop === -1 ? undefined : stop);
    if (/variant="ghost"/.test(tag) && !/size="icon/.test(tag)) {
      const line = src.slice(0, m.index).split('\n').length;
      violations.push(
        `${file.rel}:${line}  [ghost-text-button] Nút ghost có chữ trông như chữ thường — dùng variant outline/secondary, hoặc MoreLink cho link "Xem …".`,
      );
    }
  }
}

// reuse: cùng 1 giá trị chuỗi được khai báo thành hằng số ở nhiều file.
const constDecl = /^(?:export\s+)?const\s+([A-Z][A-Z0-9_]*)\s*=\s*(['"`])([^'"`]+)\2\s*;/;
const declaredIn = new Map();
for (const file of files) {
  file.lines.forEach((line, i) => {
    const m = constDecl.exec(line);
    if (!m) return;
    const list = declaredIn.get(m[3]) ?? [];
    list.push(`${file.rel}:${i + 1} (${m[1]})`);
    declaredIn.set(m[3], list);
  });
}
for (const [value, places] of declaredIn) {
  const distinctFiles = new Set(places.map((p) => p.split(':')[0]));
  if (distinctFiles.size > 1) {
    violations.push(
      `[duplicate-const] "${value}" khai báo ở ${distinctFiles.size} file — gom vào file chung (reuse.md):\n    ${places.join('\n    ')}`,
    );
  }
}

if (violations.length) {
  console.error(violations.join('\n'));
  console.error(`\n✗ ${violations.length} vi phạm luật dự án (scripts/check-patterns.mjs)`);
  process.exit(1);
}
console.log(`✓ check-patterns: ${files.length} file, ${enumValues.size} giá trị enum, không vi phạm`);
