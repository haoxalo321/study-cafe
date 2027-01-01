#!/usr/bin/env node
// Đặt secret cho bản chạy thật từ một tệp ở máy (docs/06-DEPLOY.md mục 3). Chủ dự án tự chạy.
//   pnpm setup:production           : kiểm từng giá trị bằng cách dùng thử, đạt hết mới đặt lên GitHub và Vercel
//   pnpm setup:production --check   : chỉ kiểm, không đặt gì
// Tự tạo: CRON_SECRET, khóa để smoke test vào được địa chỉ tạm. Chạy lại được: thứ đã có thì giữ nguyên.
// Không in giá trị nào ra màn hình.
import { execFileSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { TARGETS, VERCEL_SCOPE } from './production.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const API = join(ROOT, 'apps/api');
/** Nằm trong .gitignore và .vercelignore. */
const FILE = 'apps/api/.env.production';
const REPO = 'haoxalo321/study-cafe';
const ENVIRONMENT = 'production';
const TIMEOUT_MS = 20_000;

const TEMPLATE = `# Dán giá trị sau dấu =, lưu lại, rồi chạy: pnpm setup:production
# Tệp này không được đưa lên git và Vercel. Phát hành xong thì xóa đi.

# 1. Neon: https://console.neon.tech → project của study-cafe → Connect → TẮT "Connection pooling" → chép chuỗi
DIRECT_URL=

# 2. Vercel: https://vercel.com/account/settings/tokens → Create Token, chọn team ${VERCEL_SCOPE}, đặt hạn dùng
VERCEL_TOKEN=

# 3. Địa chỉ Gmail dùng để gửi thư cho nhân viên
SMTP_USER=

# 4. Mật khẩu ứng dụng của Gmail đó: https://myaccount.google.com/apppasswords (cần bật xác minh 2 bước trước)
SMTP_PASSWORD=
`;

class Stop extends Error {}

/** Giá trị cần có, và lỗi hay gặp khi chép nhầm. */
const PROBLEM = {
  DIRECT_URL: (v) =>
    !/^postgres(ql)?:\/\//.test(v) || !URL.canParse(v)
      ? 'phải bắt đầu bằng postgresql://'
      : new URL(v).hostname.includes('-pooler') &&
        'là chuỗi pooled, hãy tắt "Connection pooling" rồi chép lại',
  VERCEL_TOKEN: (v) => /\s/.test(v) && 'có khoảng trắng',
  SMTP_USER: (v) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && 'phải là một địa chỉ email',
  SMTP_PASSWORD: (v) =>
    !/^[a-z]{16}$/i.test(v.replace(/\s/g, '')) &&
    'phải là mật khẩu ứng dụng 16 chữ cái, không phải mật khẩu Gmail',
};

function readValues() {
  const path = join(ROOT, FILE);
  if (!existsSync(path)) {
    writeFileSync(path, TEMPLATE, { mode: 0o600 });
    throw new Stop(`Đã tạo ${FILE}. Mở tệp đó, dán ${Object.keys(PROBLEM).length} giá trị rồi chạy lại.`);
  }
  chmodSync(path, 0o600);
  const values = parseEnv(readFileSync(path, 'utf8'));
  const problems = Object.entries(PROBLEM).flatMap(([name, check]) => {
    const value = values[name]?.trim();
    const problem = value ? check(value) : 'chưa có giá trị';
    return problem ? [`  ${name}: ${problem}`] : [];
  });
  if (problems.length > 0) throw new Stop(`${FILE} chưa đúng:\n${problems.join('\n')}`);
  return Object.fromEntries(Object.keys(PROBLEM).map((name) => [name, values[name].trim()]));
}

/** Gọi API của Vercel bằng chính token sẽ giao cho GitHub, để biết token đủ quyền. */
async function vercel(token, path, { method = 'GET', body } = {}) {
  const url = new URL(path, 'https://api.vercel.com');
  url.searchParams.set('slug', VERCEL_SCOPE);
  const response = await fetch(url, {
    method,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Stop(`Vercel trả HTTP ${response.status} ${result.error?.code ?? ''}`.trim());
  return result;
}

const gh = (args, input) =>
  execFileSync('gh', [...args, '--env', ENVIRONMENT, '-R', REPO], {
    input,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  });

async function checkDatabase(url) {
  const pg = createRequire(join(API, 'package.json'))('pg');
  const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: TIMEOUT_MS });
  try {
    await client.connect();
    await client.query('SELECT 1');
  } finally {
    await client.end().catch(() => {});
  }
  return 'kết nối được';
}

async function checkVercel(token) {
  for (const { project } of Object.values(TARGETS)) await vercel(token, `/v9/projects/${project}`);
  return 'đọc được cả hai project';
}

/** Gửi một email đến chính địa chỉ đó, bằng đúng phần code mà API dùng. */
function checkGmail({ DIRECT_URL, SMTP_USER, SMTP_PASSWORD }) {
  const { status, stderr } = spawnSync(process.execPath, ['--import', 'tsx', 'prisma/check-services.ts'], {
    cwd: API,
    encoding: 'utf8',
    env: {
      ...process.env,
      // Lệnh kiểm đọc cấu hình như API nên cần đủ biến bắt buộc, dù không dùng đến.
      DATABASE_URL: DIRECT_URL,
      WEB_ORIGIN: TARGETS.web.url,
      EMAIL_DRIVER: 'smtp',
      FILE_STORAGE_DRIVER: 'disabled',
      SMTP_USER,
      SMTP_PASSWORD,
    },
  });
  if (status !== 0) throw new Stop(/^✗ Email: (.+)$/m.exec(stderr)?.[1] ?? stderr.trim());
  return `đã gửi thử một email đến ${SMTP_USER}`;
}

async function checkAll(values) {
  const checks = {
    'Database Neon': () => checkDatabase(values.DIRECT_URL),
    'Token Vercel': () => checkVercel(values.VERCEL_TOKEN),
    Gmail: () => checkGmail(values),
    GitHub: () => {
      gh(['secret', 'list']);
      return `có quyền đặt secret ở ${REPO}`;
    },
  };
  let failed = false;
  for (const [name, check] of Object.entries(checks))
    try {
      console.log(`✓ ${name}: ${await check()}`);
    } catch (error) {
      failed = true;
      console.log(`✗ ${name}: ${error.stderr?.trim() || error.message}`);
    }
  if (failed) throw new Stop('Có giá trị chưa dùng được, chưa đặt gì lên GitHub và Vercel.');
}

async function applyVercel({ VERCEL_TOKEN: token, SMTP_USER, SMTP_PASSWORD }) {
  const { project } = TARGETS.api;
  const { envs } = await vercel(token, `/v9/projects/${project}/env`);
  const wanted = { EMAIL_DRIVER: 'smtp', SMTP_USER, SMTP_PASSWORD };
  if (!envs.some(({ key }) => key === 'CRON_SECRET')) wanted.CRON_SECRET = randomBytes(32).toString('hex');
  // Vercel không nhận danh sách biến trong một lần gọi ("Invalid JSON", đã thử), nên đặt từng biến.
  for (const [key, value] of Object.entries(wanted)) {
    const { failed = [] } = await vercel(token, `/v10/projects/${project}/env?upsert=true`, {
      method: 'POST',
      body: { key, value, type: 'sensitive', target: [ENVIRONMENT] },
    });
    if (failed.length > 0) throw new Stop(`Vercel không nhận biến ${key}`);
  }
  console.log(`✓ Vercel, ${project}: ${Object.keys(wanted).join(', ')}`);
}

async function applyGitHub({ DIRECT_URL, VERCEL_TOKEN }) {
  const existing = new Set(JSON.parse(gh(['secret', 'list', '--json', 'name'])).map(({ name }) => name));
  const wanted = { DIRECT_URL, VERCEL_TOKEN };
  for (const [part, { project }] of Object.entries(TARGETS)) {
    const name = `VERCEL_BYPASS_${part.toUpperCase()}`;
    if (existing.has(name)) continue;
    // Vercel nhận đúng 32 chữ và số.
    const secret = randomBytes(16).toString('hex');
    await vercel(VERCEL_TOKEN, `/v1/projects/${project}/protection-bypass`, {
      method: 'PATCH',
      body: { generate: { secret, note: 'GitHub Actions smoke test' } },
    });
    wanted[name] = secret;
  }
  for (const [name, value] of Object.entries(wanted)) gh(['secret', 'set', name], value);
  console.log(`✓ GitHub, ${ENVIRONMENT}: ${Object.keys(wanted).join(', ')}`);
}

try {
  const values = readValues();
  await checkAll(values);
  if (process.argv.includes('--check')) console.log('Chỉ kiểm, chưa đặt gì.');
  else {
    await applyVercel(values);
    await applyGitHub(values);
    console.log(`\nXong. Giữ ${FILE} đến khi tạo xong chủ quán (pnpm create-owner --remote), sau đó xóa.`);
  }
} catch (error) {
  console.error(`\n${error instanceof Stop ? error.message : `✗ ${error.stderr?.trim() || error.message}`}`);
  process.exitCode = 1;
}
