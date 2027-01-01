// Kiểm FILE ĐẶT ĐÚNG CHỖ + ĐẶT TÊN ĐÚNG (chạy trong `pnpm lint`) — phần dependency-cruiser (chỉ xét import) không thấy:
//   - CLAUDE.md luật 1              : không thêm thư mục top-level / app / package / module ngoài danh sách
//   - docs/02-ARCHITECTURE.md §3.1-2, .claude/rules/backend.md : khung src/ API, khung 1 module, file theo vai trò đúng tầng
//   - docs/02-ARCHITECTURE.md §4, .claude/rules/frontend.md    : app/ chỉ routing (+ file ghép `*-with-*.tsx`), khung feature
//   - .claude/rules/testing.md      : test đặt trong __tests__/ (api unit), test/*.e2e-spec.ts (api e2e)
//   - .claude/rules/frontend.md     : tên file kebab-case
//   - README.md (readme-drift)      : mọi link / đường dẫn / lệnh `pnpm <script>` trong README phải còn tồn tại
//   - docs/features (spec-*)        : tên `<số>-<slug>.md`, có trạng thái, đủ mục bắt buộc; đường dẫn tới spec còn tồn tại
//   - docs/progress, docs/decisions (doc-per-file) : mỗi PR một file nhật ký, mỗi ADR một file, có trong mục lục
// Thêm thư mục / module mới: cập nhật danh sách dưới đây CÙNG ADR / tài liệu tương ứng (không sửa riêng để "cho qua").
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const SKIP = new Set([
  'node_modules',
  'dist',
  '.next',
  'generated',
  '.git',
  '.vercel',
  'test-results',
  'coverage',
]);
const violations = [];
const report = (rule, path, message) => violations.push(`${path}  [${rule}] ${message}`);

const rel = (abs) => relative(ROOT, abs).split(sep).join('/');
const children = (dir) => readdirSync(join(ROOT, dir)).filter((n) => !SKIP.has(n) && n !== '.DS_Store');
const isDir = (path) => statSync(join(ROOT, path)).isDirectory();
function* walk(dir) {
  for (const name of children(dir)) {
    const path = `${dir}/${name}`;
    if (isDir(path)) yield* walk(path);
    else yield path;
  }
}
const unexpected = (dir, allowed, rule, message) => {
  for (const name of children(dir))
    if (!allowed.some((a) => (a instanceof RegExp ? a.test(name) : a === name))) {
      report(rule, `${dir}/${name}`, message);
    }
};

// ---------------------------------------------------------------- Repo (CLAUDE.md luật 1)
unexpected(
  '.',
  [
    'apps',
    'packages',
    'docs',
    'scripts',
    '.claude',
    '.github',
    /^\.(editorconfig|gitignore|nvmrc|prettierignore|prettierrc|vercelignore)$/,
    /^(AGENTS|CLAUDE|README)\.md$/,
    'docker-compose.yml',
    'package.json',
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    'tsconfig.base.json',
  ],
  'repo-top-level',
  'Thư mục / file top-level mới — CLAUDE.md luật 1: hỏi chủ dự án + ADR trước, rồi thêm vào danh sách ở scripts/check-structure.mjs.',
);
unexpected('apps', ['api', 'web'], 'repo-apps', 'App mới ngoài apps/api, apps/web — cần ADR.');
unexpected('packages', ['shared'], 'repo-packages', 'Package mới ngoài packages/shared — cần ADR.');

// ---------------------------------------------------------------- API (ARCHITECTURE §3.1)
const API = 'apps/api/src';
unexpected(
  API,
  ['main.ts', 'app.setup.ts', 'app.module.ts', 'config', 'core', 'common', 'messages', 'modules'],
  'api-src-layout',
  'apps/api/src chỉ có main, app.setup, app.module, config/, core/, common/, messages/, modules/ (ARCHITECTURE §3.1).',
);

/** Module đã có (ARCHITECTURE §3.1, các ADR) — thêm module = ADR + thêm tên vào đây. */
const API_MODULES = [
  'accounts',
  'audit-log',
  'auth',
  'bookings',
  'emails',
  'floor-plan',
  'price-list',
  'security-log',
];
unexpected(
  `${API}/modules`,
  API_MODULES,
  'api-module-new',
  'Module mới — CLAUDE.md luật 1: hỏi chủ dự án + ADR, rồi thêm vào API_MODULES.',
);

for (const file of walk(`${API}/modules`)) {
  if (/\/application\/.*\.(command|commands|query|service)\.ts$/.test(file)) {
    report(
      'api-use-case-naming',
      file,
      'Use case gom theo đối tượng ở application/<x>.use-cases.ts (đọc: <x>.queries.ts) — không *.command / *.query / *.service (ARCHITECTURE §3.2).',
    );
  }
}
for (const m of children(`${API}/modules`).filter((n) => isDir(`${API}/modules/${n}`))) {
  const dir = `${API}/modules/${m}`;
  for (const required of ['index.ts', `${m}.module.ts`]) {
    if (!children(dir).includes(required))
      report('api-module-skeleton', dir, `Thiếu ${required} (ARCHITECTURE §3.2).`);
  }
  unexpected(
    dir,
    ['index.ts', `${m}.module.ts`, 'domain', 'application', 'infrastructure', 'presentation', '__tests__'],
    'api-module-skeleton',
    `Trong module chỉ có index.ts, ${m}.module.ts, domain/ application/ infrastructure/ presentation/ __tests__/ (ARCHITECTURE §3.2).`,
  );
  const layerDirs = {
    domain: [],
    application: ['ports'],
    infrastructure: ['persistence'],
    presentation: [],
  };
  for (const [layer, allowedDirs] of Object.entries(layerDirs)) {
    const layerPath = `${dir}/${layer}`;
    if (!children(dir).includes(layer)) continue;
    for (const name of children(layerPath)) {
      if (isDir(`${layerPath}/${name}`) && !allowedDirs.includes(name) && name !== '__tests__') {
        report(
          'api-layer-subdir',
          `${layerPath}/${name}`,
          `Thư mục con của ${layer}/ chỉ: ${allowedDirs.join(', ') || '(không có)'} (ARCHITECTURE §3.2).`,
        );
      }
    }
  }
}

/** File theo vai trò (hậu tố) phải nằm đúng tầng. Ngoại lệ có trong tài liệu ghi kèm. */
const ROLE_PLACEMENT = [
  {
    suffix: '.controller.ts',
    where: /\/presentation\/|\/core\/http\//,
    doc: 'presentation/ (endpoint của hệ thống, không thuộc nghiệp vụ nào: core/http/)',
  },
  {
    suffix: /\.ports?\.ts$/,
    where: /\/application\/(ports\/)?|\/common\/ports\//,
    doc: 'application/ (ports/) hoặc common/ports/',
  },
  {
    suffix: /\.(persistence|repository|read\.repository|scope|adapter|scheduler|excel|hmac)\.ts$/,
    where: /\/infrastructure\/|\/core\//,
    doc: 'infrastructure/ (hoặc core/ cho hạ tầng chung)',
  },
  { suffix: /\.(entity|machine|rules)\.ts$/, where: /\/domain\//, doc: 'domain/' },
  {
    suffix: /\.(use-cases|command|commands|query|queries|facade)\.ts$/,
    where: /\/application\//,
    doc: 'application/',
  },
  {
    suffix: '.module.ts',
    where: /^apps\/api\/src\/(modules\/[^/]+\/[^/]+\.module\.ts|core\/|config\/|app\.module\.ts)/,
    doc: 'gốc module / core/ / config/',
  },
];
for (const file of walk(API)) {
  if (file.includes('/__tests__/')) continue;
  for (const rule of ROLE_PLACEMENT) {
    const match = typeof rule.suffix === 'string' ? file.endsWith(rule.suffix) : rule.suffix.test(file);
    if (match && !rule.where.test(file) && !(rule.except ?? []).includes(file)) {
      report('api-file-placement', file, `File loại này phải nằm ở ${rule.doc}.`);
    }
  }
}

// ---------------------------------------------------------------- Test (testing.md)
for (const file of walk(API)) {
  if (file.endsWith('.spec.ts') && !file.includes('/__tests__/')) {
    report('test-placement', file, 'Unit test đặt trong __tests__/ của module / thư mục (testing.md).');
  }
  if (file.includes('/__tests__/') && !/(\.spec\.ts|\/fakes\.ts)$/.test(file)) {
    report(
      'test-placement',
      file,
      '__tests__/ chỉ chứa *.spec.ts và fakes.ts (port giả dùng chung — testing.md).',
    );
  }
}
unexpected(
  'apps/api/test',
  [/\.e2e-spec\.ts$/, 'support', 'fixtures'],
  'test-placement',
  'apps/api/test chỉ có *.e2e-spec.ts, support/, fixtures/ (testing.md).',
);

// ---------------------------------------------------------------- Web (ARCHITECTURE §4, frontend.md)
const WEB = 'apps/web/src';
unexpected(
  WEB,
  ['app', 'features', 'components', 'lib', 'config', 'proxy.ts', 'instrumentation-client.ts'],
  'web-src-layout',
  'apps/web/src chỉ có app/ features/ components/ lib/ config/ proxy.ts instrumentation-client.ts (ARCHITECTURE §4).',
);

/** File Next.js nhận diện theo tên trong app/ + tài nguyên tĩnh của font / icon. */
const NEXT_APP_FILE =
  /^(page|layout|loading|error|not-found|global-error|template|default|route)\.tsx?$|^(icon|apple-icon|opengraph-image)\.(svg|png|tsx)$|^favicon\.ico$|^globals\.css$|^providers\.tsx$|\.(woff2|ttf|txt)$/;
/** File ghép feature ở app/ (tránh vòng giữa feature — frontend.md): `<x>-with-<y>.tsx`. */
const APP_COMPOSITION = /^[a-z0-9-]+-with-[a-z0-9-]+\.tsx$/;
for (const file of walk(`${WEB}/app`)) {
  const name = file.split('/').pop();
  if (!NEXT_APP_FILE.test(name) && !APP_COMPOSITION.test(name)) {
    report(
      'web-app-routing-only',
      file,
      'app/ chỉ có file routing của Next (page, layout…) hoặc file ghép `<x>-with-<y>.tsx` — component đặt ở features/ (frontend.md).',
    );
  }
}
for (const feature of children(`${WEB}/features`)) {
  const dir = `${WEB}/features/${feature}`;
  if (!children(dir).includes('index.ts'))
    report('web-feature-skeleton', dir, 'Feature phải có index.ts (API công khai — frontend.md).');
  for (const name of children(dir)) {
    if (isDir(`${dir}/${name}`) && !['api', 'components', 'hooks', '__tests__'].includes(name)) {
      report(
        'web-feature-skeleton',
        `${dir}/${name}`,
        'Thư mục con của feature chỉ: api/ components/ hooks/ __tests__/ (frontend.md).',
      );
    }
  }
}

// ---------------------------------------------------------------- Tên file / thư mục kebab-case (frontend.md, mọi code)
const KEBAB_FILE = /^[a-z0-9]+(-[a-z0-9]+)*(\.[a-z0-9]+(-[a-z0-9]+)*)*\.(ts|tsx|mjs|cjs)$/;
const KEBAB_DIR = /^([a-z0-9]+(-[a-z0-9]+)*|__tests__|\[(\.{3})?[a-zA-Z]+\]|\([a-z-]+\))$/;
for (const base of [API, WEB, 'packages/shared/src', 'apps/api/test']) {
  for (const file of walk(base)) {
    const name = file.split('/').pop();
    if (/\.(ts|tsx|mjs|cjs)$/.test(name) && !KEBAB_FILE.test(name))
      report('file-naming', file, 'Tên file kebab-case (vd `company-detail.tsx`).');
    for (const part of file
      .slice(base.length + 1)
      .split('/')
      .slice(0, -1)) {
      if (!KEBAB_DIR.test(part)) {
        report(
          'file-naming',
          file,
          `Thư mục "${part}" không kebab-case (cho phép [param], [...param], (group), __tests__).`,
        );
        break;
      }
    }
  }
}

// ---------------------------------------------------------------- GitHub Actions: ghim theo commit SHA (chuỗi cung ứng)
for (const name of existsSync(join(ROOT, '.github/workflows')) ? children('.github/workflows') : []) {
  const file = `.github/workflows/${name}`;
  readFileSync(join(ROOT, file), 'utf8')
    .split('\n')
    .forEach((line, i) => {
      const m = /^\s*-?\s*uses:\s*([^\s#]+)/.exec(line);
      if (m && !m[1].startsWith('./') && !/@[0-9a-f]{40}$/.test(m[1])) {
        report(
          'action-pin-sha',
          `${file}:${i + 1}`,
          `Ghim action theo commit SHA + chú thích phiên bản (vd \`actions/checkout@<sha> # v4.4.0\`), không dùng tag "${m[1]}".`,
        );
      }
    });
}

// ---------------------------------------------------------------- README không lệch repo (readme-drift)
// README chỉ trỏ tới nguồn sự thật; trỏ sai (file đã đổi tên / xóa, script đã bỏ) → đỏ.
{
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  const scripts = new Set(Object.keys(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts));
  const PNPM_BUILTIN = new Set(['install', 'add', 'exec', 'dlx', 'run', 'test']);
  const REPO_PATH =
    /^(apps|packages|docs|scripts|\.github|\.claude)\/|^[\w.-]+\.(md|json|ya?ml|cjs|mjs)$|^\.nvmrc$/;
  let inCode = false;
  readme.split('\n').forEach((line, i) => {
    const at = `README.md:${i + 1}`;
    if (line.startsWith('```')) inCode = !inCode;
    // Lệnh chỉ xét trong khối mã và `...` (chữ thường như "pnpm workspaces" không phải lệnh).
    const commands = inCode ? [line] : [...line.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    for (const [, target] of line.matchAll(/\]\(([^)#\s]+)\)/g)) {
      if (!/^[a-z]+:/.test(target) && !existsSync(join(ROOT, target)))
        report('readme-drift', at, `Link "${target}" không còn tồn tại.`);
    }
    for (const [, code] of line.matchAll(/`([^`]+)`/g)) {
      const path = code.replace(/\/$/, '');
      if (REPO_PATH.test(code) && !/[<>*{}\s]/.test(code) && !existsSync(join(ROOT, path)))
        report('readme-drift', at, `Đường dẫn "${code}" không còn tồn tại.`);
    }
    for (const [, name] of commands.flatMap((c) => [...c.matchAll(/\bpnpm ([a-z][\w:-]*)/g)])) {
      if (!scripts.has(name) && !PNPM_BUILTIN.has(name))
        report('readme-drift', at, `Lệnh "pnpm ${name}" không có trong scripts của package.json.`);
    }
  });
}

// ---------------------------------------------------------------- Spec
const readText = (path) => readFileSync(join(ROOT, path), 'utf8');
{
  const SPECS = 'docs/features';
  const TEMPLATE = '_TEMPLATE.md';
  /** Mục mà spec nào cũng phải có, số thứ tự tùy spec. */
  const REQUIRED = ['Mục tiêu', 'Nghiệm thu', 'Ngoài phạm vi'];
  const numbers = new Map();
  for (const name of children(SPECS)) {
    if (name === TEMPLATE) continue;
    const file = `${SPECS}/${name}`;
    const number = /^(\d{2})-[a-z0-9]+(-[a-z0-9]+)*\.md$/.exec(name)?.[1];
    if (!number) {
      report('spec-placement', file, 'Tên spec phải là `<số 2 chữ số>-<slug>.md`.');
      continue;
    }
    if (numbers.has(number))
      report('spec-placement', file, `Số ${number} đã dùng cho ${numbers.get(number)}.`);
    numbers.set(number, name);
    const text = readText(file);
    if (!/^- Trạng thái: (DRAFT|APPROVED|DONE)/m.test(text))
      report('spec-status', file, 'Thiếu dòng `- Trạng thái: DRAFT | APPROVED | DONE`.');
    for (const heading of REQUIRED)
      if (!new RegExp(`^## \\d+\\. ${heading}$`, 'm').test(text))
        report('spec-placement', file, `Thiếu mục "${heading}" của ${SPECS}/${TEMPLATE}.`);
  }

  const docs = [...walk('docs'), ...walk('.claude'), 'CLAUDE.md', 'AGENTS.md', 'README.md'];
  for (const file of docs.filter((path) => path.endsWith('.md')))
    for (const [path] of readText(file).matchAll(/docs\/features\/\d[\w-]+\.md/g))
      if (!existsSync(join(ROOT, path))) report('spec-link', file, `"${path}" không còn tồn tại.`);
}

// ---------------------------------------------------------------- Nhật ký, ADR: mỗi mục một file
{
  const PROGRESS = 'docs/progress';
  const DECISIONS = 'docs/decisions';
  const firstLine = (path) => readText(path).split('\n', 1)[0];

  for (const name of children(PROGRESS).filter((n) => n !== 'README.md')) {
    const file = `${PROGRESS}/${name}`;
    const date = /^(\d{4}-\d{2}-\d{2})-[a-z0-9]+(-[a-z0-9]+)*\.md$/.exec(name)?.[1];
    if (!date) report('doc-per-file', file, 'Tên nhật ký phải là `YYYY-MM-DD-<slug>.md`.');
    else if (!firstLine(file).startsWith(`# ${date}: `))
      report('doc-per-file', file, `Dòng đầu phải là "# ${date}: <tóm tắt>".`);
  }

  const index = new Map(
    [...readText(`${DECISIONS}/README.md`).matchAll(/^\| \[\d{3}\]\(([^)]+)\) \|.*\| ([^|]+) \|$/gm)].map(
      ([, name, status]) => [name, status.trim()],
    ),
  );
  const numbers = new Map();
  for (const name of children(DECISIONS).filter((n) => n !== 'README.md')) {
    const file = `${DECISIONS}/${name}`;
    const number = /^(\d{3})-[a-z0-9]+(-[a-z0-9]+)*\.md$/.exec(name)?.[1];
    if (!number) {
      report('doc-per-file', file, 'Tên ADR phải là `<số 3 chữ số>-<slug>.md`.');
      continue;
    }
    if (numbers.has(number))
      report('doc-per-file', file, `Số ${number} đã dùng cho ${numbers.get(number)}, đổi sang số kế tiếp.`);
    numbers.set(number, name);
    if (!firstLine(file).startsWith(`# ADR-${number}: `))
      report('doc-per-file', file, `Dòng đầu phải là "# ADR-${number}: <tiêu đề>".`);
    const status = /^- Trạng thái: (PROPOSED|ACCEPTED|REJECTED|SUPERSEDED by ADR-\d{3})/m.exec(
      readText(file),
    )?.[1];
    if (!status) report('doc-per-file', file, 'Thiếu dòng `- Trạng thái: PROPOSED | ACCEPTED | REJECTED`.');
    else if (index.get(name) !== status)
      report('doc-per-file', file, `Mục lục ${DECISIONS}/README.md thiếu ADR này hoặc ghi khác "${status}".`);
    index.delete(name);
  }
  for (const name of index.keys())
    report('doc-per-file', `${DECISIONS}/README.md`, `Có "${name}" nhưng file không tồn tại.`);
}

if (violations.length) {
  console.error([...new Set(violations)].join('\n'));
  console.error(`\n✗ ${new Set(violations).size} vi phạm cấu trúc (scripts/check-structure.mjs)`);
  process.exit(1);
}
console.log('✓ check-structure: vị trí file, tên file, khung thư mục đúng tài liệu');
