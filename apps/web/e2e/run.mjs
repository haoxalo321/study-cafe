/**
 * Test giao diện (ADR-013): dựng một hệ thống riêng để thử rồi dọn sạch: DB `<tên>_ui_test`, API :4200, web :3200.
 * Chạy được khi `pnpm dev` đang mở: khác cổng, khác DB, API biên dịch ra chỗ khác. Email ghi ra tệp, không gửi đi.
 *
 *   pnpm test:ui                     chạy hết
 *   pnpm test:ui flows               chỉ file có "flows" trong tên
 *   pnpm test:ui --headed            xem trình duyệt chạy
 *   pnpm test:ui --ui                giao diện chọn từng bài, xem lại từng bước
 *   UI_SKIP_BUILD=1 pnpm test:ui     dùng lại bản build trước (chỉ sửa bài test)
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { connect } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const WEB = dirname(dirname(fileURLToPath(import.meta.url)));
const API = join(WEB, '../api');
const OUT = join(WEB, 'test-results/ui');
const API_OUT = join(API, 'test-results/ui');
const API_MAIN = join(API_OUT, 'main.js');
const API_PORT = 4200;
const WEB_PORT = 3200;
const API_URL = `http://localhost:${API_PORT}`;
const WEB_URL = `http://localhost:${WEB_PORT}`;
const DB_SUFFIX = '_ui_test';
const START_TIMEOUT_MS = 60_000;

const pg = createRequire(join(API, 'package.json'))('pg');
const children = [];

function databaseUrl() {
  // Chỉ lấy DIRECT_URL: biến khác trong `.env` có thể trỏ tới dịch vụ thật.
  const file = join(API, '.env');
  const local = existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};
  const raw = process.env.DIRECT_URL ?? local.DIRECT_URL;
  if (!raw) throw new Error('Thiếu DIRECT_URL (apps/api/.env)');
  const url = new URL(raw);
  url.pathname = `${url.pathname}${DB_SUFFIX}`;
  return url;
}

async function run(title, command, args, options) {
  const started = Date.now();
  const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'], ...options });
  let output = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => (output += chunk));
  const code = await new Promise((resolve, reject) => child.once('error', reject).once('close', resolve));
  if (code !== 0) {
    console.error(output);
    throw new Error(`${title}: lỗi`);
  }
  console.log(`✓ ${title} (${Math.round((Date.now() - started) / 1000)} giây)`);
}

const listening = (port) =>
  new Promise((resolve) => {
    const socket = connect(port, 'localhost');
    socket.once('connect', () => resolve(socket.destroy() && true));
    socket.once('error', () => resolve(false));
  });

async function withDatabase(url, work) {
  const client = new pg.Client({ connectionString: url.toString() });
  await client.connect();
  try {
    return await work(client);
  } finally {
    await client.end();
  }
}

async function dropDatabase(url) {
  const name = url.pathname.slice(1);
  if (!name.endsWith(DB_SUFFIX)) throw new Error(`Không xóa DB "${name}"`);
  const admin = new URL(url);
  admin.pathname = '/postgres';
  await withDatabase(admin, (client) =>
    client.query(`DROP DATABASE IF EXISTS ${client.escapeIdentifier(name)} WITH (FORCE)`),
  );
}

function start(name, args, cwd, env) {
  const log = openSync(join(OUT, `${name}.log`), 'w');
  const child = spawn(process.execPath, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ['ignore', log, log],
  });
  children.push(child);
  return child;
}

async function waitFor(url) {
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (
      await fetch(url).then(
        (r) => r.ok,
        () => false,
      )
    )
      return;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`${url} không trả lời sau ${START_TIMEOUT_MS / 1000} giây, xem log ở ${OUT}`);
}

async function stop() {
  await Promise.all(
    children.map(
      (child) =>
        new Promise((resolve) => {
          if (child.exitCode !== null || child.signalCode !== null) return resolve();
          child.once('exit', resolve);
          child.kill();
        }),
    ),
  );
}

/** Dùng lại bản build cũ mà mã nguồn đã đổi thì kết quả nói về code khác → dừng. */
function assertBuildIsCurrent() {
  const changedAt = (dir) =>
    Math.max(
      ...readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => statSync(join(entry.parentPath, entry.name)).mtimeMs),
    );
  const builtAt = (file) => (existsSync(file) ? statSync(file).mtimeMs : 0);
  const shared = changedAt(join(WEB, '../../packages/shared/src'));
  if (
    Math.max(changedAt(join(WEB, 'src')), changedAt(join(WEB, 'messages')), shared) >
      builtAt(join(WEB, '.next/BUILD_ID')) ||
    Math.max(changedAt(join(API, 'src')), shared) > builtAt(API_MAIN)
  )
    throw new Error('Mã nguồn đã đổi sau lần build gần nhất, vui lòng chạy lại không có UI_SKIP_BUILD.');
}

async function prepareData(url, env) {
  await dropDatabase(url);
  await run('Tạo DB', 'pnpm', ['exec', 'prisma', 'migrate', 'deploy'], { cwd: API, env });
  await run('Thêm dữ liệu mẫu', process.execPath, ['--import', 'tsx', 'prisma/seed.ts'], {
    cwd: API,
    env,
  });
}

/** Chờ mọi việc kết thúc rồi mới báo lỗi: `Promise.all` báo ngay, lúc đó việc khác còn dùng DB sắp bị xóa. */
async function allDone(jobs) {
  const failed = (await Promise.allSettled(jobs)).find((result) => result.status === 'rejected');
  if (failed) throw failed.reason;
}

async function main() {
  for (const port of [API_PORT, WEB_PORT])
    if (await listening(port))
      throw new Error(`Cổng ${port} đang được dùng, vui lòng tắt chương trình đó trước.`);
  const skipBuild = !!process.env.UI_SKIP_BUILD;
  if (skipBuild) assertBuildIsCurrent();
  else rmSync(API_OUT, { recursive: true, force: true });
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });

  const url = databaseUrl();
  const env = { ...process.env, DATABASE_URL: url.toString(), DIRECT_URL: url.toString() };

  if (!skipBuild)
    // Cả build API lẫn dữ liệu mẫu cần Prisma client → tạo trước, rồi ba việc còn lại chạy cùng lúc.
    await run('Tạo Prisma client', 'pnpm', ['exec', 'prisma', 'generate'], { cwd: API });
  try {
    await allDone([
      prepareData(url, env),
      ...(skipBuild
        ? []
        : [
            run(
              'Build API',
              'pnpm',
              ['exec', 'tsc', '-p', 'tsconfig.build.json', '--outDir', API_OUT, '--incremental', 'false'],
              { cwd: API },
            ),
            run('Build web', 'pnpm', ['build'], { cwd: WEB, env: { ...process.env, API_URL } }),
          ]),
    ]);

    // Chạy ở thư mục kết quả: không đọc `.env` của máy, thư và tệp tải lên nằm gọn trong đó.
    start('api', [API_MAIN], OUT, {
      ...env,
      PORT: String(API_PORT),
      NODE_ENV: 'development',
      WEB_ORIGIN: WEB_URL,
      COOKIE_SECURE: 'false',
      EMAIL_DRIVER: 'file',
      FILE_STORAGE_DRIVER: 'local',
    });
    start('web', [join(WEB, 'node_modules/next/dist/bin/next'), 'start', '-p', String(WEB_PORT)], WEB, {
      API_URL,
    });
    await Promise.all([waitFor(`${API_URL}/health`), waitFor(`${WEB_URL}/login`)]);

    // Bỏ `--` mà pnpm chuyển kèm.
    const args = process.argv.slice(2).filter((arg) => arg !== '--');
    const test = spawn('pnpm', ['exec', 'playwright', 'test', ...args], {
      cwd: WEB,
      stdio: 'inherit',
      env: { ...process.env, UI_WEB_URL: WEB_URL, UI_MAIL_DIR: join(OUT, '.mail') },
    });
    process.exitCode = await new Promise((resolve) => test.once('exit', (code) => resolve(code ?? 1)));
  } finally {
    await stop();
    await dropDatabase(url);
  }
}

// Ctrl+C: Playwright tự dừng, `finally` ở trên dọn API, web và DB.
process.on('SIGINT', () => {});
main().catch((error) => {
  console.error(`✗ ${error.message}`);
  process.exitCode = 1;
});
