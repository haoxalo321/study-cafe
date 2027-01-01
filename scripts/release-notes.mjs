// Đọc và kiểm mẩu ghi chú phát hành (docs/releases/README.md). Dùng chung cho check-docs.mjs, release.mjs, release-publish.mjs.
import { existsSync, globSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const RELEASES = 'docs/releases';
export const NEXT = `${RELEASES}/next`;
export const GUIDE = 'docs/guide';
/** Phiên bản `<lớn>.<tính năng>.<sửa>`, cách tăng số ở docs/releases/README.md. */
export const VERSION_FILE = /^(\d+\.\d+\.\d+)\.md$/;
/** Thay đổi không theo spec nào, vd sửa lỗi nhỏ. */
export const NO_SPEC = 'Không có';
/** Theo thứ tự hiển thị trong một phiên bản. */
export const KINDS = {
  Mới: 'Tính năng mới',
  'Cải tiến': 'Cải tiến',
  'Sửa lỗi': 'Sửa lỗi',
  'Nội bộ': 'Thay đổi nội bộ',
};
export const ROLES = ['Tất cả', 'Chủ quán', 'Nhân viên'];

/** Mới nhất đứng đầu. */
export const versionsOf = (root) =>
  readdirSync(join(root, RELEASES))
    .flatMap((name) => VERSION_FILE.exec(name)?.[1] ?? [])
    .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));

/** Bản sửa lỗi (số cuối khác 0) sửa cho bản liền trước cùng nhánh số, vd 2.4.1 → 2.4.0; bản khác → null. */
export function fixedVersionOf(version) {
  const [major, minor, patch] = version.split('.').map(Number);
  return patch > 0 ? `${major}.${minor}.${patch - 1}` : null;
}

const read = (root, path) => readFileSync(join(root, path), 'utf8');

/** Neo của một tiêu đề, như GitHub: chữ thường, bỏ dấu câu, khoảng trắng thành gạch nối. */
export const anchorOf = (heading) =>
  heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s/g, '-');

export const headingsOf = (markdown) => [...markdown.matchAll(/^#{1,6} (.+)$/gm)].map(([, text]) => text);

export const nextFiles = (root) =>
  existsSync(join(root, NEXT))
    ? readdirSync(join(root, NEXT))
        .filter((name) => name.endsWith('.md'))
        .sort()
    : [];

export function parseNote(root, name) {
  const path = `${NEXT}/${name}`;
  const text = read(root, path).trim();
  const field = (label) => new RegExp(`^- ${label}: (.+)$`, 'm').exec(text)?.[1].trim();
  return {
    path,
    title: /^# (.+)\n/.exec(text)?.[1].trim(),
    kind: field('Loại'),
    roles:
      field('Vai trò')
        ?.split(',')
        .map((role) => role.trim()) ?? [],
    guide: field('Hướng dẫn'),
    spec: field('Spec'),
    body: text
      .split('\n')
      .filter((line) => !/^# |^- (Loại|Vai trò|Hướng dẫn|Spec): /.test(line))
      .join('\n')
      .trim(),
  };
}

/** Lỗi của một mẩu ghi chú, rỗng = đúng. */
export function noteProblems(root, note) {
  const problems = [];
  if (!note.title) problems.push('Dòng đầu phải là "# <tên thay đổi>".');
  if (!(note.kind in KINDS)) problems.push(`"- Loại:" phải là một trong: ${Object.keys(KINDS).join(', ')}.`);
  if (!note.body) problems.push('Thiếu mô tả.');
  if (!note.spec) problems.push(`Thiếu "- Spec: <số>", không theo spec nào thì ghi "${NO_SPEC}".`);
  else if (note.spec !== NO_SPEC)
    for (const spec of note.spec.split(',').map((text) => text.trim()))
      if (!/^\d+$/.test(spec) || globSync(`docs/features/${spec}-*.md`, { cwd: root }).length === 0)
        problems.push(`Không có spec "${spec}" trong docs/features/.`);
  if (note.kind === 'Nội bộ') return problems;

  if (note.roles.length === 0) problems.push('Thiếu "- Vai trò:".');
  for (const role of note.roles.filter((role) => !ROLES.includes(role)))
    problems.push(`Vai trò "${role}" không có. Các vai trò: ${ROLES.join(', ')}.`);
  if (note.kind === 'Mới' && !note.guide)
    problems.push(`Tính năng mới cần "- Hướng dẫn: ${GUIDE}/<tệp>.md#<mục>".`);
  if (note.guide) {
    const [path, anchor] = note.guide.split('#');
    if (!path.startsWith(`${GUIDE}/`) || !existsSync(join(root, path)))
      problems.push(`Không có tệp hướng dẫn "${path}".`);
    else if (!anchor || !headingsOf(read(root, path)).some((heading) => anchorOf(heading) === anchor))
      problems.push(`${path} không có mục "#${anchor ?? ''}".`);
  }
  return problems;
}
