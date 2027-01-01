// Gộp các mẩu ghi chú trong docs/releases/next thành một phiên bản (ADR-014).
//   pnpm release "<tên phiên bản>"         : tạo docs/releases/<phiên bản>.md, xóa các mẩu đã gộp, thêm vào mục lục
//   pnpm release "<tên phiên bản>" --major : tăng số lớn, khi cách dùng đổi hẳn
//   pnpm release --preview                 : chỉ in ra: số phiên bản dự kiến và các thay đổi đang chờ
// Phát hành: `pnpm release --pr`, `pnpm release --tag` — scripts/release-publish.mjs.
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createReleasePr, Stop, tagRelease } from './release-publish.mjs';
import {
  anchorOf,
  fixedVersionOf,
  headingsOf,
  KINDS,
  NEXT,
  nextFiles,
  noteProblems,
  parseNote,
  RELEASES,
  versionsOf,
} from './release-notes.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const INDEX = `${RELEASES}/README.md`;
const LIST_HEADING = '## Các phiên bản\n';

const stop = (message) => {
  console.error(`✗ ${message}`);
  process.exit(1);
};

const args = process.argv.slice(2);
const preview = args.includes('--preview');
const publish = args.includes('--pr') ? createReleasePr : args.includes('--tag') ? tagRelease : undefined;
if (publish) {
  await publish({ preview }).catch((error) => stop(error instanceof Stop ? error.message : error.stack));
  process.exit(0);
}

const notes = nextFiles(ROOT).map((name) => parseNote(ROOT, name));
if (notes.length === 0) stop(`${NEXT}/ không có mẩu ghi chú nào.`);
const problems = notes.flatMap((note) =>
  noteProblems(ROOT, note).map((problem) => `${note.path}: ${problem}`),
);
if (problems.length > 0) stop(problems.join('\n'));

const [day, month, year] = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'short',
})
  .format(new Date())
  .split('/');

const name = args.find((arg) => !arg.startsWith('--')) ?? '';
if (!name && !preview) stop('Thiếu tên phiên bản: pnpm release "<tên phiên bản>".');

const [major, minor, patch] = (versionsOf(ROOT)[0] ?? '0.0.0').split('.').map(Number);
const version = args.includes('--major')
  ? `${major + 1}.0.0`
  : notes.some((note) => note.kind === 'Mới')
    ? `${major}.${minor + 1}.0`
    : `${major}.${minor}.${patch + 1}`;

/** `docs/guide/owner.md#thêm-tài-khoản` → liên kết đọc được, tính từ thư mục releases. */
function guideLink(target) {
  const [path, anchor] = target.split('#');
  const heading = headingsOf(readFileSync(join(ROOT, path), 'utf8')).find(
    (text) => anchorOf(text) === anchor,
  );
  return `[${heading}](${path.replace('docs/', '../')}#${anchor})`;
}

/** Số PR nằm cuối tiêu đề commit squash đã thêm mẩu ghi chú. */
function pullOf(note) {
  const subject = execFileSync('git', ['log', '-1', '--diff-filter=A', '--format=%s', '--', note.path], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  return /\((#\d+)\)\s*$/.exec(subject)?.[1] ?? '—';
}

/** Theo dõi tính năng: mỗi thay đổi thuộc spec nào, vào từ PR nào. */
const cell = (text) => text.replaceAll('|', '\\|');
const tracking = [
  '## Danh sách thay đổi',
  [
    '| Thay đổi | Loại | Spec | PR |',
    '|---|---|---|---|',
    ...Object.keys(KINDS).flatMap((kind) =>
      notes
        .filter((note) => note.kind === kind)
        .map((note) => `| ${cell(note.title)} | ${kind} | ${note.spec} | ${pullOf(note)} |`),
    ),
  ].join('\n'),
];

const section = ([kind, title]) => {
  const items = notes.filter((note) => note.kind === kind);
  if (items.length === 0) return [];
  // Thay đổi nội bộ không phải điều người dùng cần đọc: một dòng mỗi việc.
  if (kind === 'Nội bộ') return [`## ${title}`, items.map((note) => `- ${note.title}`).join('\n')];
  return [
    `## ${title}`,
    ...items.map((note) =>
      [
        `### ${note.title}`,
        `Dành cho: ${note.roles.join(', ')}.`,
        note.body,
        ...(note.guide ? [`Hướng dẫn: ${guideLink(note.guide)}`] : []),
      ].join('\n\n'),
    ),
  ];
};

const fixed = fixedVersionOf(version);
const text = [
  `# Phiên bản ${version}${name && ` – ${name}`}`,
  `Ngày phát hành: ${day}/${month}/${year}.`,
  ...(fixed ? [`Bản sửa cho phiên bản: [${fixed}](${fixed}.md).`] : []),
  ...Object.entries(KINDS).flatMap(section),
  ...tracking,
].join('\n\n');
if (preview) {
  console.log(text);
  process.exit(0);
}

writeFileSync(join(ROOT, RELEASES, `${version}.md`), `${text}\n`);
for (const note of notes) rmSync(join(ROOT, note.path));
const index = readFileSync(join(ROOT, INDEX), 'utf8');
if (!index.includes(LIST_HEADING)) stop(`${INDEX} thiếu mục "${LIST_HEADING.trim()}".`);
const rows = versionsOf(ROOT).map((v) => {
  const file = readFileSync(join(ROOT, RELEASES, `${v}.md`), 'utf8');
  const title = /^# Phiên bản \S+ – (.+)$/m.exec(file)?.[1] ?? '';
  const date = /^Ngày phát hành: ([\d/]+)/m.exec(file)?.[1] ?? '';
  const base = fixedVersionOf(v);
  return `| [${v}](${v}.md) | ${date} | ${base ? `[${base}](${base}.md)` : ''} | ${title} |`;
});
writeFileSync(
  join(ROOT, INDEX),
  `${index.slice(0, index.indexOf(LIST_HEADING))}${LIST_HEADING}\n| Phiên bản | Ngày | Bản sửa cho | Nội dung chính |\n|---|---|---|---|\n${rows.join('\n')}\n`,
);
console.log(`✓ Phiên bản ${version}: ${notes.length} thay đổi, ở ${RELEASES}/${version}.md`);
