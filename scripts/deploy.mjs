#!/usr/bin/env node
// Đưa một phần (api hoặc web) lên Vercel (ADR-014). CI gọi trên `main`, không chạy tay khi CI còn chạy được.
//   1. Tạo bản production ở địa chỉ tạm, tên miền chính vẫn là bản cũ
//   2. Smoke test trên địa chỉ tạm. Không đạt thì dừng ở đây
//   3. Chuyển tên miền chính sang bản mới, chờ đến khi đúng commit trả lời
// Dùng: VERCEL_TOKEN=… VERCEL_BYPASS=… node scripts/deploy.mjs <api|web>
//   --staged: dừng sau bước 2, để thử mà không đổi bản đang chạy
import { execFileSync } from 'node:child_process';
import { liveCommit, TARGETS, VERCEL_SCOPE } from './production.mjs';
import { smoke, SmokeError } from './smoke.mjs';

const VERCEL_CLI = 'vercel@69.12.0';
/** https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation */
const BYPASS_HEADER = 'x-vercel-protection-bypass';
const LIVE_WAIT_MS = 120_000;
const LIVE_POLL_MS = 3_000;

const { VERCEL_TOKEN: token, VERCEL_BYPASS: bypass } = process.env;

function vercel(...args) {
  return execFileSync(
    'pnpm',
    // Không có token (chạy ở máy) thì dùng tài khoản Vercel đang đăng nhập.
    ['dlx', VERCEL_CLI, ...args, '--scope', VERCEL_SCOPE, ...(token ? ['--token', token] : [])],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 64 * 1024 * 1024 },
  );
}

async function waitForCommit(target, commit) {
  for (const deadline = Date.now() + LIVE_WAIT_MS; Date.now() < deadline;) {
    if ((await liveCommit(target, target.url).catch(() => undefined)) === commit) return;
    await new Promise((resolve) => setTimeout(resolve, LIVE_POLL_MS));
  }
  throw new SmokeError(`${target.url} chưa chạy ${commit} sau ${LIVE_WAIT_MS / 1000} giây`);
}

async function deploy(name, { staged }) {
  const target = TARGETS[name];
  if (!target) throw new SmokeError(`Phần cần deploy phải là: ${Object.keys(TARGETS).join(', ')}`);
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const headers = bypass ? { [BYPASS_HEADER]: bypass } : {};

  const output = JSON.parse(
    vercel('deploy', '--prod', '--skip-domain', '--yes', '--json', '--project', target.project),
  );
  // CLI chỉ bọc kết quả trong `deployment` khi nhận ra AI agent đang chạy nó, trên CI thì không.
  const { url } = output.deployment ?? output;
  if (!url) throw new SmokeError('Vercel không trả về địa chỉ của bản mới');
  console.log(`✓ Bản mới ở địa chỉ tạm: ${url}`);

  const seen = await liveCommit(target, url, headers);
  if (seen !== commit) throw new SmokeError(`Địa chỉ tạm trả về commit ${seen ?? 'không rõ'}, cần ${commit}`);
  await smoke(name, url, headers);
  if (staged) return console.log('Dừng ở địa chỉ tạm, tên miền chính giữ nguyên.');

  vercel('promote', url, '--yes');
  await waitForCommit(target, commit);
  console.log(`✓ ${target.url} đang chạy ${commit}`);
}

try {
  await deploy(process.argv[2], { staged: process.argv.includes('--staged') });
} catch (error) {
  // Không in nguyên lỗi của `execFileSync`: dòng lệnh có token.
  const message =
    error instanceof SmokeError
      ? error.message
      : error.status !== undefined
        ? `Lệnh Vercel lỗi, mã ${error.status}`
        : `${error.name}: ${error.message}`;
  console.log(`::error::Deploy ${process.argv[2] ?? ''} không thành công: ${message}`);
  process.exitCode = 1;
}
