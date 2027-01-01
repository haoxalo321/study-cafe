// Test theo spec: đối chiếu spec ↔ test case ↔ bài test, chạy đúng các bài đó rồi ra báo cáo.
//
//   pnpm test:spec 03            kiểm đủ test case, chạy unit + e2e API + giao diện của spec 03, ghi báo cáo
//   pnpm test:spec 03 --only=api chỉ chạy một loại (unit | api | ui)
//   pnpm test:spec --check       chỉ đối chiếu, mọi tệp trong docs/test-cases (chạy trong `pnpm lint`)
//
// Bài test nối với test case bằng mã trong tên: it('[TC-03-04] món hết hôm nay tự bán lại lúc 0 giờ').
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const PLAN_DIR = 'docs/test-cases';
const SPEC_DIR = 'docs/features';
const METHOD = { UNIT: 'Unit', API: 'API', UI: 'UI', MANUAL: 'Tay' };
const SOURCES = {
  [METHOD.UNIT]: { cwd: 'apps/api', dir: 'apps/api/src', suffix: '.spec.ts' },
  [METHOD.API]: { cwd: 'apps/api', dir: 'apps/api/test', suffix: '.e2e-spec.ts' },
  [METHOD.UI]: { cwd: 'apps/web', dir: 'apps/web/e2e', suffix: '.spec.ts' },
};
const RESULT = {
  PASSED: 'Đạt',
  FAILED: 'Không đạt',
  SKIPPED: 'Bị bỏ qua',
  MISSING: 'Không chạy',
  MANUAL: 'Kiểm tay',
};

const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const filesIn = (dir, suffix) =>
  readdirSync(join(ROOT, dir), { recursive: true })
    .filter((name) => name.endsWith(suffix) && !name.includes('generated'))
    .map((name) => `${dir}/${name}`);

/** Quy tắc (bảng `| BR-n | ... |`) và mục nghiệm thu của spec. Mục nghiệm thu đánh số theo thứ tự: NT-1, NT-2… */
function readSpec(number) {
  const rules = new Map();
  const files = readdirSync(join(ROOT, SPEC_DIR))
    .filter((name) => name.startsWith(`${number}-`))
    .map((name) => `${SPEC_DIR}/${name}`);
  for (const text of files.map(read)) {
    for (const [, id, body] of text.matchAll(/^\| (BR-\d+) \| (.+) \|$/gm)) rules.set(id, body);
    const accepted = text.split(/^## \d+\. Nghiệm thu$/m)[1]?.split(/^## /m)[0] ?? '';
    [...accepted.matchAll(/^- \[[ x]\] (.+)$/gm)].forEach(([, body], i) => rules.set(`NT-${i + 1}`, body));
  }
  return { files, rules };
}

function readPlan(file) {
  const cases = [];
  const excluded = new Map();
  for (const line of read(file).split('\n')) {
    const cells = line
      .split(/(?<!\\)\|/)
      .slice(1, -1)
      .map((c) => c.trim());
    if (/^TC-/.test(cells[0] ?? '')) {
      const [id, rules, situation, expected, method] = cells;
      cases.push({ id, rules: rules.split(/,\s*/), situation, expected, method });
    }
    const skip = line.match(/^- Không kiểm ((?:BR|NT)-\d+): (.+)$/);
    if (skip) excluded.set(skip[1], skip[2]);
  }
  return { cases, excluded };
}

const codeOf = (title) => title.match(/TC-\d+-\d+/g) ?? [];

/** Báo cáo chỉ đọc được tên bài test, nên mã viết trong dòng ghi chú không tính. */
const withoutComments = (text) => text.replace(/^\s*(\/\/|\/?\*).*$/gm, '');

/** Mã test case → các tệp test có mã đó, theo cách kiểm. */
function findTests() {
  const found = Object.fromEntries(Object.keys(SOURCES).map((m) => [m, new Map()]));
  for (const [method, { dir, suffix }] of Object.entries(SOURCES))
    for (const file of filesIn(dir, suffix))
      for (const [title] of withoutComments(read(file)).matchAll(/\[TC-\d+-\d+\]/g)) {
        const id = codeOf(title)[0];
        const files = found[method].get(id) ?? new Set();
        found[method].set(id, files.add(file));
      }
  return found;
}

function check(number, file, tests) {
  const problems = [];
  const { rules, files } = readSpec(number);
  const { cases, excluded } = readPlan(file);
  if (files.length === 0) problems.push(`không tìm thấy spec ${number}`);
  if (cases.length === 0) problems.push('không có test case nào');
  const covered = new Set(excluded.keys());
  const ids = new Set();
  for (const { id, rules: refs, situation, expected, method } of cases) {
    if (!id.startsWith(`TC-${number}-`)) problems.push(`${id}: mã phải bắt đầu bằng TC-${number}-`);
    if (ids.has(id)) problems.push(`${id}: trùng mã`);
    ids.add(id);
    if (!situation || !expected) problems.push(`${id}: thiếu tình huống hoặc kết quả mong đợi`);
    for (const ref of refs) {
      if (!rules.has(ref)) problems.push(`${id}: spec không có ${ref}`);
      covered.add(ref);
    }
    if (method === METHOD.MANUAL) continue;
    if (!SOURCES[method]) problems.push(`${id}: cách kiểm "${method}" không hợp lệ (Unit, API, UI, Tay)`);
    else if (!tests[method].has(id)) problems.push(`${id}: chưa có bài test ${method} mang mã này`);
  }
  for (const [id, body] of rules)
    if (!covered.has(id)) problems.push(`${id} chưa có test case: ${body.slice(0, 90)}`);
  for (const byId of Object.values(tests))
    for (const [id, inFiles] of byId)
      if (id.startsWith(`TC-${number}-`) && !ids.has(id))
        problems.push(`${id}: có trong ${[...inFiles].join(', ')} nhưng không có trong bảng test case`);
  return { problems, rules, cases, excluded };
}

const plans = () =>
  existsSync(join(ROOT, PLAN_DIR))
    ? readdirSync(join(ROOT, PLAN_DIR))
        .filter((n) => /^\d+-.+\.md$/.test(n))
        .map((n) => ({ number: n.split('-')[0], file: `${PLAN_DIR}/${n}` }))
    : [];

function exec(cwd, args, env) {
  const { status } = spawnSync('pnpm', args, {
    cwd: join(ROOT, cwd),
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });
  return status;
}

/** Chạy các bài của một cách kiểm, trả [tên bài, đạt / không đạt / bỏ qua]. */
function runTests(method, files, tag, out) {
  const json = join(out, `${method.toLowerCase()}.json`);
  rmSync(json, { force: true });
  const { cwd } = SOURCES[method];
  const local = files.map((f) => f.slice(cwd.length + 1));
  if (method === METHOD.UI) {
    const args = ['node', 'e2e/run.mjs', ...local, '--grep', tag, '--reporter=list,json,html'];
    exec(cwd, ['exec', ...args], {
      PLAYWRIGHT_JSON_OUTPUT_NAME: json,
      PLAYWRIGHT_HTML_OUTPUT_DIR: join(out, 'ui'),
      PLAYWRIGHT_HTML_OPEN: 'never',
    });
  } else {
    const config = method === METHOD.API ? ['--config', './vitest.config.e2e.ts'] : [];
    const args = ['vitest', 'run', ...config, ...local, '-t', tag, '--reporter=default', '--reporter=json'];
    exec(cwd, ['exec', ...args, `--outputFile.json=${json}`]);
  }
  if (!existsSync(json)) return [];
  const report = JSON.parse(readFileSync(json, 'utf8'));
  return method === METHOD.UI ? playwrightResults(report) : vitestResults(report);
}

const STATUS = {
  passed: RESULT.PASSED,
  failed: RESULT.FAILED,
  expected: RESULT.PASSED,
  unexpected: RESULT.FAILED,
  // Lúc đạt lúc không: chưa tin được.
  flaky: RESULT.FAILED,
};
const vitestResults = ({ testResults }) =>
  testResults.flatMap(({ assertionResults }) =>
    assertionResults.map((t) => [t.title, STATUS[t.status] ?? RESULT.SKIPPED, t.failureMessages?.[0]]),
  );
function playwrightResults({ suites }) {
  const collect = ({ specs = [], suites: nested = [] }) => [
    ...specs.flatMap((s) =>
      s.tests.map((t) => [s.title, STATUS[t.status] ?? RESULT.SKIPPED, t.results.at(-1)?.error?.message]),
    ),
    ...nested.flatMap(collect),
  ];
  return suites.flatMap(collect);
}

/** Một test case có nhiều bài: chỉ đạt khi mọi bài đều đạt. */
function resultsById(executed) {
  const byId = new Map();
  for (const [title, result, message] of executed)
    for (const id of codeOf(title)) {
      const current = byId.get(id);
      if (!current || current.result === RESULT.PASSED) byId.set(id, { result, message });
    }
  return byId;
}

const plain = (text = '') =>
  text
    .replace(/\u001b\[[0-9;]*m/g, '')
    .split('\n')
    .slice(0, 6)
    .join('\n');
const html = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function writeReport({ number, rows, rules, excluded, problems, out }) {
  const count = (result) => rows.filter((r) => r.result === result).length;
  const summary = Object.values(RESULT)
    .map((result) => [result, count(result)])
    .filter(([, n]) => n > 0);
  const commit = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT }).stdout.toString().trim();
  const dirty = spawnSync('git', ['status', '--porcelain'], { cwd: ROOT }).stdout.toString() !== '';
  const color = { [RESULT.PASSED]: '#15803d', [RESULT.MANUAL]: '#92400e' };
  writeFileSync(
    join(out, 'report.html'),
    `<!doctype html><html lang="vi"><meta charset="utf-8"><title>Báo cáo test spec ${number}</title>
<style>body{font:15px/1.5 system-ui;margin:32px auto;max-width:1200px;padding:0 16px;color:#1f2937}
table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #e5e7eb;padding:8px;text-align:left;vertical-align:top}
pre{white-space:pre-wrap;margin:4px 0 0;color:#b91c1c;font-size:13px}b{white-space:nowrap}</style>
<h1>Báo cáo test spec ${number}</h1>
<p>${new Date().toLocaleString('vi-VN')} · ${commit}${dirty ? ' (có thay đổi chưa commit)' : ''} · ${summary.map(([r, n]) => `${r}: <b>${n}</b>`).join(' · ')}</p>
${problems.length ? `<h2>Chưa đủ test case</h2><ul>${problems.map((p) => `<li>${html(p)}</li>`).join('')}</ul>` : ''}
<h2>Test case</h2><table><tr><th>Mã<th>Quy tắc<th>Tình huống<th>Kết quả mong đợi<th>Cách kiểm<th>Kết quả</tr>
${rows
  .map(
    (r) =>
      `<tr><td><b>${r.id}</b><td>${r.rules.join(', ')}<td>${html(r.situation)}<td>${html(r.expected)}<td>${r.method}<td><b style="color:${color[r.result] ?? '#b91c1c'}">${r.result}</b>${r.message ? `<pre>${html(plain(r.message))}</pre>` : ''}</tr>`,
  )
  .join('\n')}</table>
<h2>Quy tắc trong spec</h2><table>${[...rules]
      .map(([id, body]) => {
        const by = rows.filter((r) => r.rules.includes(id)).map((r) => r.id);
        const how = by.join(', ') || (excluded.has(id) ? `Không kiểm: ${html(excluded.get(id))}` : 'Chưa có');
        return `<tr><td><b>${id}</b><td>${html(body)}<td>${how}</tr>`;
      })
      .join('\n')}</table></html>`,
  );
  console.log(`\nSpec ${number}: ${summary.map(([r, n]) => `${r} ${n}`).join(' · ')}`);
  for (const r of rows.filter((x) => ![RESULT.PASSED, RESULT.MANUAL].includes(x.result)))
    console.log(`✗ ${r.id} ${r.result}: ${r.situation}`);
  console.log(`Báo cáo: ${join(out, 'report.html')}`);
}

function main() {
  const args = process.argv.slice(2).filter((a) => a !== '--');
  const tests = findTests();
  if (args.includes('--check')) {
    const all = plans().flatMap(({ number, file }) =>
      check(number, file, tests).problems.map((p) => `${file}  ${p}`),
    );
    if (all.length) {
      console.error(
        `✗ test-spec: ${all.length} chỗ spec, test case và bài test chưa khớp\n${all.join('\n')}`,
      );
      process.exit(1);
    }
    console.log(`✓ test-spec: ${plans().length} spec có test case, đủ quy tắc và đủ bài test`);
    return;
  }

  const number = args.find((a) => /^\d+$/.test(a));
  const plan = plans().find((p) => p.number === number);
  if (!plan) throw new Error(`Chưa có ${PLAN_DIR}/${number ?? '<số>'}-<tên>.md. Viết bằng skill /test-spec.`);
  const only = args
    .find((a) => a.startsWith('--only='))
    ?.slice('--only='.length)
    .toLowerCase();
  const { problems, rules, cases, excluded } = check(number, plan.file, tests);
  problems.forEach((p) => console.error(`✗ ${p}`));

  const out = join(ROOT, 'test-results', `spec-${number}`);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  if (exec('.', ['--filter', '@cafe/shared', 'build']) !== 0) throw new Error('Build packages/shared lỗi');

  const tag = `TC-${number}-`;
  const executed = new Map();
  // Lần lượt, không cùng lúc: e2e và test giao diện đều nặng máy.
  for (const method of Object.keys(SOURCES)) {
    if (only && method.toLowerCase() !== only) continue;
    const files = new Set([...tests[method]].flatMap(([id, f]) => (id.startsWith(tag) ? [...f] : [])));
    if (files.size) executed.set(method, resultsById(runTests(method, [...files], tag, out)));
  }
  const rows = cases
    .filter((c) => !only || c.method.toLowerCase() === only)
    .map((c) =>
      c.method === METHOD.MANUAL
        ? { ...c, result: RESULT.MANUAL }
        : { ...c, ...(executed.get(c.method)?.get(c.id) ?? { result: RESULT.MISSING }) },
    );
  writeReport({ number, rows, rules, excluded, problems, out });
  if (problems.length || rows.some((r) => ![RESULT.PASSED, RESULT.MANUAL].includes(r.result)))
    process.exitCode = 1;
}

try {
  main();
} catch (error) {
  console.error(`✗ ${error.message}`);
  process.exitCode = 1;
}
