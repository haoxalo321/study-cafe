// Đưa phiên bản đã gộp trên `dev` lên `main` (ADR-005, ADR-014). Gọi từ release.mjs:
//   pnpm release --pr    : tạo PR `dev` → `main`, nội dung lấy từ ghi chú phát hành và phần thay đổi
//   pnpm release --tag   : sau khi bản mới đã chạy: tạo tag và GitHub Release
//   thêm --preview       : chỉ in ra, không tạo gì trên GitHub
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { liveCommit, TARGETS } from './production.mjs';
import { RELEASES, VERSION_FILE } from './release-notes.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const MAIN = 'origin/main';
const DEV = 'origin/dev';

export class Stop extends Error {}

const exec = (command, args) =>
  execFileSync(command, args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const git = (...args) => exec('git', args);
const lines = (text) => (text ? text.split('\n') : []);
const show = (ref, path) => git('show', `${ref}:${path}`);
const list = (ref, dir) =>
  lines(git('ls-tree', '--name-only', ref, `${dir}/`)).map((path) => path.slice(dir.length + 1));

function newestVersion(ref) {
  const [version] = list(ref, RELEASES)
    .flatMap((name) => VERSION_FILE.exec(name)?.[1] ?? [])
    .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
  if (!version) throw new Stop(`${ref} chưa có phiên bản nào trong ${RELEASES}.`);
  return version;
}

/** Tên và nội dung của ghi chú phát hành, bỏ dòng tiêu đề. */
function releaseOf(ref, version) {
  const [heading, ...body] = show(ref, `${RELEASES}/${version}.md`).split('\n');
  return { name: / – (.+)$/.exec(heading)?.[1] ?? '', body: body.join('\n').trim() };
}

/** Bản đang chạy đã gồm commit này chưa. */
function contains(live, commit) {
  try {
    git('merge-base', '--is-ancestor', commit, live);
    return true;
  } catch {
    return false;
  }
}

/** `gh` đọc nội dung dài từ tệp. */
function withBody(text, run) {
  const dir = mkdtempSync(join(tmpdir(), 'cafe-release-'));
  try {
    const file = join(dir, 'body.md');
    writeFileSync(file, text);
    return run(file);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export async function createReleasePr({ preview }) {
  git('fetch', '--quiet', '--prune', 'origin');
  const version = newestVersion(DEV);
  // Cùng luật với CI, để biết sai trước khi mở PR.
  try {
    execFileSync('scripts/ci-release-pr.sh', {
      cwd: ROOT,
      encoding: 'utf8',
      env: {
        PATH: process.env.PATH,
        BASE_BRANCH: 'main',
        HEAD_BRANCH: 'dev',
        HEAD_SHA: git('rev-parse', DEV),
      },
    });
  } catch (error) {
    throw new Stop(String(error.stdout).replaceAll('::error::', '').trim());
  }

  const { name, body } = releaseOf(DEV, version);
  const tracking = body.slice(body.indexOf('## Danh sách thay đổi')).split('\n').slice(2).join('\n');
  const range = `${MAIN}...${DEV}`;
  const migrations = [
    ...new Set(
      lines(
        git(
          'diff',
          '--name-only',
          '--diff-filter=A',
          range,
          '--',
          'apps/api/prisma/migrations/*/migration.sql',
        ),
      ).map((path) => path.split('/')[4]),
    ),
  ];
  const variables = lines(
    git('diff', '-U0', range, '--', 'apps/api/.env.example', 'apps/web/.env.example'),
  ).flatMap((line) => /^\+#?\s*([A-Z][A-Z0-9_]+)=/.exec(line)?.[1] ?? []);
  const changed = (...paths) => git('diff', '--name-only', range, '--', ...paths) !== '';
  const row = (part, items) =>
    `| ${part} | ${items.length ? 'Có' : 'Không'} | ${items.map((item) => `\`${item}\``).join(', ')} |`;
  const yes = (part, value) => `| ${part} | ${value ? 'Có' : 'Không'} | |`;
  const title = `release: ${version}${name && ` – ${name}`}`;
  const text = `## Mục đích

Phát hành phiên bản ${version}. Ghi chú đầy đủ: \`${RELEASES}/${version}.md\`.

- Spec: theo cột Spec bên dưới

## Thay đổi

${tracking}

## Ảnh hưởng

| Phần | Có / Không | Chi tiết |
|---|---|---|
${yes('API (contract, phân quyền)', changed('apps/api/src', 'packages/shared'))}
${row('Database (migration, seed)', migrations)}
${yes('Giao diện web', changed('apps/web', 'packages/shared'))}
${row('Biến môi trường / secret / cài đặt bên ngoài', [...new Set(variables)])}

## Kiểm chứng

- Kết quả kiểm: check \`Release gate\` của PR này

## Rủi ro và cách quay lui

- Quay lui: Vercel → Instant Rollback cho từng project (\`docs/07-INCIDENTS.md\` mục 1). Migration chỉ thêm nên bản cũ vẫn chạy được

## Cách merge

- Nhắn **LGTM**. Merge tay thì chọn **Create a merge commit**, không chọn Squash, và không xóa nhánh \`dev\`
`;
  if (preview) return console.log(`${title}\n\n${text}`);
  console.log(
    withBody(text, (file) =>
      exec('gh', ['pr', 'create', '--base', 'main', '--head', 'dev', '--title', title, '--body-file', file]),
    ),
  );
}

export async function tagRelease({ preview }) {
  git('fetch', '--quiet', '--prune', '--tags', 'origin');
  const version = newestVersion(MAIN);
  const tag = `v${version}`;
  if (git('tag', '--list', tag)) throw new Stop(`Đã có tag ${tag}.`);
  // Commit đưa phiên bản này vào `main`, không phải commit mới nhất.
  const commit = git(
    'log',
    '-1',
    '--first-parent',
    '--diff-merges=first-parent',
    '--diff-filter=A',
    '-s',
    '--format=%H',
    MAIN,
    '--',
    `${RELEASES}/${version}.md`,
  );

  const behind = [];
  for (const [part, target] of Object.entries(TARGETS)) {
    const live = await liveCommit(target, target.url).catch(() => undefined);
    if (!live || !contains(live, commit)) behind.push(part);
  }
  if (behind.length > 0)
    throw new Stop(`${behind.join(' và ')} đang chạy chưa có bản ${version}. Deploy xong rồi tạo tag.`);

  const { name, body } = releaseOf(MAIN, version);
  const repo = exec('gh', ['repo', 'view', '--json', 'url', '-q', '.url']);
  // Liên kết trong ghi chú tính từ thư mục releases; trên trang Release phải là địa chỉ đầy đủ.
  const text = body.replace(
    /\]\((?!https?:)([^)]+)\)/g,
    (_, path) => `](${new URL(path, `${repo}/blob/${tag}/${RELEASES}/`).href})`,
  );
  const title = `${version}${name && ` – ${name}`}`;
  if (preview) return console.log(`${tag} → ${commit}\n${title}\n\n${text}`);
  console.log(
    withBody(text, (file) =>
      exec('gh', ['release', 'create', tag, '--target', commit, '--title', title, '--notes-file', file]),
    ),
  );
}
