#!/usr/bin/env node
// Smoke test: đi luồng thật ngắn nhất trên một bản đã deploy, hỏng thì dừng. deploy.mjs gọi trước khi đổi tên miền chính.
//   api: sẵn sàng (có database) → đăng nhập → đọc tài khoản → đăng xuất, gọi thẳng API
//   web: trang đăng nhập → đăng nhập qua web → trang chủ → đăng xuất → bị đưa về trang đăng nhập
// Chưa có tài khoản thử (SMOKE_EMAIL, SMOKE_PASSWORD) thì cảnh báo và bỏ qua phần đăng nhập: lần deploy đầu tiên.
// Log chỉ có tên bước, mã HTTP, mã lỗi, thời gian. Không in mật khẩu, cookie, nội dung trả về.
// Chạy tay, cần build shared trước: SMOKE_BASE_URL=http://localhost:4100 node scripts/smoke.mjs <api|web>
import { pathToFileURL } from 'node:url';
import { API_ROUTES, apiUrl, SESSION_COOKIE } from '../packages/shared/dist/index.js';

/** Khớp ROUTES ở apps/web/src/config/routes.ts. */
const PAGE = { LOGIN: '/login', HOME: '/' };
/** React gắn thuộc tính này vào chỗ dựng trang bị lỗi khi đang truyền nội dung, trang vẫn trả 200. */
const RENDER_ERROR_MARK = 'data-dgst=';
const RETRIES = 3;
const RETRY_DELAY_MS = 5_000;
const REQUEST_TIMEOUT_MS = 30_000;

/** `retryable`: lỗi có thể tự hết (mạng, 5xx). Lỗi khác thì dừng ngay. */
export class SmokeError extends Error {
  constructor(message, { retryable = false } = {}) {
    super(message);
    this.retryable = retryable;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Một người dùng: địa chỉ gốc, header kèm theo mọi request, cookie nhận được. */
function createClient(baseUrl, headers) {
  const cookies = new Map();
  const store = (response) => {
    for (const line of response.headers.getSetCookie()) {
      const [pair] = line.split(';');
      const at = pair.indexOf('=');
      const [name, value] = [pair.slice(0, at).trim(), pair.slice(at + 1)];
      if (value) cookies.set(name, value);
      else cookies.delete(name);
    }
  };
  return {
    cookies,
    async request(path, { method = 'GET', body } = {}) {
      let response, text;
      try {
        response = await fetch(baseUrl + path, {
          method,
          headers: {
            ...headers,
            ...(body && { 'content-type': 'application/json' }),
            ...(cookies.size && { cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join('; ') }),
          },
          body: body && JSON.stringify(body),
          redirect: 'manual',
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        text = await response.text();
      } catch (error) {
        // Chỉ in mã lỗi mạng: thông điệp gốc có thể kèm địa chỉ, dữ liệu gửi đi.
        throw new SmokeError(`không kết nối được (${error.cause?.code ?? error.name})`, { retryable: true });
      }
      if (response.status >= 500) throw new SmokeError(`HTTP ${response.status}`, { retryable: true });
      store(response);
      return { status: response.status, headers: response.headers, text };
    },
  };
}

const json = (response) => {
  try {
    return JSON.parse(response.text);
  } catch {
    return {};
  }
};

function expectStatus(response, expected) {
  if (response.status === expected) return;
  const code = json(response).error?.code;
  throw new SmokeError(`HTTP ${response.status}${code ? ` ${code}` : ''}, cần ${expected}`);
}

/** Chạy một bước, in một dòng kết quả. */
async function step(name, run) {
  for (let attempt = 0; ; attempt++) {
    const startedAt = performance.now();
    const elapsed = () => `${Math.round(performance.now() - startedAt)}ms`;
    try {
      const value = await run();
      console.log(`✓ ${name}  ${elapsed()}`);
      return value;
    } catch (error) {
      const message = error instanceof SmokeError ? error.message : `lỗi script (${error.name})`;
      console.log(`✗ ${name}  ${message}  ${elapsed()}`);
      if (!error.retryable || attempt >= RETRIES) throw new SmokeError(`${name}: ${message}`);
      await sleep(RETRY_DELAY_MS);
    }
  }
}

/** Đăng nhập → `run` → luôn đăng xuất. Lỗi của `run` được ưu tiên báo. */
async function withSession(client, account, run) {
  const signOut = () =>
    step('đăng xuất', async () =>
      expectStatus(await client.request(apiUrl(API_ROUTES.AUTH_LOGOUT), { method: 'POST' }), 204),
    );
  await step('đăng nhập', async () => {
    expectStatus(await client.request(apiUrl(API_ROUTES.AUTH_LOGIN), { method: 'POST', body: account }), 200);
    if (!client.cookies.has(SESSION_COOKIE)) throw new SmokeError('không nhận được cookie phiên');
  });
  try {
    await run(
      await step('đọc tài khoản', async () => {
        const response = await client.request(apiUrl(API_ROUTES.AUTH_ME));
        expectStatus(response, 200);
        const user = json(response).data;
        if (user?.email !== account.email.trim().toLowerCase()) throw new SmokeError('trả về tài khoản khác');
        return user;
      }),
    );
  } catch (error) {
    await signOut().catch(() => {});
    throw error;
  }
  await signOut();
}

async function page(client, path, contains) {
  const response = await client.request(path);
  expectStatus(response, 200);
  if (response.text.includes(RENDER_ERROR_MARK)) throw new SmokeError('trang báo lỗi khi dựng');
  if (contains && !response.text.includes(contains)) throw new SmokeError('trang thiếu nội dung cần có');
}

const STAGES = {
  async api(client, account) {
    await step('API và database sẵn sàng', async () =>
      expectStatus(await client.request(`/${API_ROUTES.HEALTH_READY}`), 200),
    );
    if (account) await withSession(client, account, async () => {});
  },
  async web(client, account) {
    await step('trang đăng nhập', () => page(client, PAGE.LOGIN));
    if (account) await withSession(client, account, () => step('trang chủ', () => page(client, PAGE.HOME)));
    await step('chưa đăng nhập thì về trang đăng nhập', async () => {
      const response = await client.request(PAGE.HOME);
      expectStatus(response, 307);
      const { pathname } = new URL(response.headers.get('location') ?? '', 'http://localhost');
      if (pathname !== PAGE.LOGIN) throw new SmokeError(`chuyển đến ${pathname}`);
    });
  },
};

/** `headers`: kèm theo mọi request, vd khóa vượt lớp bảo vệ của Vercel. */
export async function smoke(stage, baseUrl, headers = {}) {
  if (!STAGES[stage]) throw new SmokeError(`Chặng phải là: ${Object.keys(STAGES).join(', ')}`);
  const { SMOKE_EMAIL: email, SMOKE_PASSWORD: password } = process.env;
  const account = email && password ? { email, password } : undefined;
  if (!account)
    console.log(
      '::warning::Chưa có SMOKE_EMAIL, SMOKE_PASSWORD nên không thử đăng nhập (docs/06-DEPLOY.md).',
    );
  await STAGES[stage](createClient(baseUrl.replace(/\/+$/, ''), headers), account);
  console.log(`Smoke test ${stage}: đạt`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (!process.env.SMOKE_BASE_URL) throw new SmokeError('Thiếu SMOKE_BASE_URL');
    await smoke(process.argv[2], process.env.SMOKE_BASE_URL);
  } catch (error) {
    console.error(`✗ ${error instanceof SmokeError ? error.message : error.stack}`);
    process.exitCode = 1;
  }
}
