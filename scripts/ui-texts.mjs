// Mọi chữ đang hiển thị trên web: câu trong tệp câu tiếng Việt và chữ viết thẳng trong code. Dùng cho check-docs.mjs.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const WEB = 'apps/web';
const SOURCES = [`${WEB}/src`, 'packages/shared/src'];
const MESSAGES = [`${WEB}/messages/vi`, 'packages/shared/src/messages/vi'];

export const normalize = (text) => text.replace(/\s+/g, ' ').trim();

function* walk(root, dir, pattern) {
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    if (/^(node_modules|dist|\.next|__tests__)$/.test(entry.name)) continue;
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) yield* walk(root, path, pattern);
    else if (pattern.test(entry.name)) yield path;
  }
}

export function uiTexts(root) {
  const ts = createRequire(join(root, WEB, 'package.json'))('typescript');
  const texts = new Set();
  const add = (text) => texts.add(normalize(text));
  const addMessage = (message) => {
    add(message);
    // Nút kèm giá trị đang chọn, vd "Nhận đăng ký: {mode}": hướng dẫn chỉ nhắc tên nút.
    const name = /^([^{}:]+): \{\w+\}$/.exec(message)?.[1];
    if (name) add(name);
  };
  const addTree = (tree) =>
    Object.values(tree).forEach((value) => (typeof value === 'string' ? addMessage(value) : addTree(value)));

  for (const dir of MESSAGES.filter((path) => existsSync(join(root, path))))
    for (const path of walk(root, dir, /\.json$/))
      addTree(JSON.parse(readFileSync(join(root, path), 'utf8')));

  for (const dir of SOURCES)
    for (const path of walk(root, dir, /\.tsx?$/)) {
      const source = ts.createSourceFile(
        path,
        readFileSync(join(root, path), 'utf8'),
        ts.ScriptTarget.Latest,
      );
      const visit = (node) => {
        if (ts.isJsxText(node) || ts.isStringLiteralLike(node)) add(node.text);
        ts.forEachChild(node, visit);
      };
      visit(source);
    }
  return texts;
}
