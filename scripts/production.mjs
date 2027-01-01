// Nơi chạy thật (docs/06-DEPLOY.md). Dùng chung cho deploy.mjs và release-publish.mjs.
import { API_ROUTES, APP_COMMIT_HEADER } from '../packages/shared/dist/index.js';

/** Tên team trên Vercel, có sẵn trong địa chỉ của mọi bản deploy. */
export const VERCEL_SCOPE = 'hao-4122';
/** `commitOf`: bản đang chạy ở địa chỉ này là commit nào. Đường dẫn trang khớp ROUTES ở apps/web/src/config/routes.ts. */
export const TARGETS = {
  api: {
    project: 'study-cafe-api',
    url: 'https://study-cafe-api.vercel.app',
    commitPath: `/${API_ROUTES.HEALTH}`,
    commitOf: async (response) => JSON.parse(await response.text()).data?.commit,
  },
  web: {
    project: 'study-cafe-manager',
    url: 'https://study-cafe-manager.vercel.app',
    commitPath: '/login',
    commitOf: async (response) => response.headers.get(APP_COMMIT_HEADER),
  },
};

/** Commit đang chạy, `undefined` khi chưa biết. */
export async function liveCommit({ commitPath, commitOf }, baseUrl, headers = {}) {
  const response = await fetch(baseUrl + commitPath, { headers, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) return undefined;
  return (await commitOf(response).catch(() => undefined)) ?? undefined;
}
