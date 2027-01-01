/**
 * Ranh giới kiến trúc web (.claude/rules/frontend.md "Cấu trúc & phụ thuộc") — chạy trong `pnpm lint`.
 * Chiều phụ thuộc: app → features → components, lib → packages/shared. Đường dẫn tính từ gốc repo.
 */
const SRC = '^apps/web/src/';

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Phụ thuộc vòng giữa các file / feature.',
      from: { path: SRC },
      to: { circular: true },
    },
    {
      name: 'shared-layer-no-features',
      severity: 'error',
      comment:
        'frontend.md: chiều app → features → components, lib — components/, lib/, config/ không import features/. ' +
        'Ngoại lệ: components/layout/ là khung ứng dụng ghép các feature (chuông, menu, tìm nhanh) — user chốt 2026-12-19.',
      from: {
        path: [`${SRC}components/`, `${SRC}lib/`, `${SRC}config/`],
        pathNot: `${SRC}components/layout/`,
      },
      to: { path: `${SRC}features/` },
    },
    {
      name: 'layout-feature-deep-import',
      severity: 'error',
      comment: 'Khung ứng dụng (components/layout/) chỉ dùng feature qua features/<d>/index.ts.',
      from: { path: `${SRC}components/layout/` },
      to: { path: `${SRC}features/[^/]+/.+`, pathNot: `${SRC}features/[^/]+/index\.tsx?$` },
    },
    {
      name: 'no-import-app',
      severity: 'error',
      comment: 'frontend.md: app/ chỉ routing — không file nào ngoài app/ import từ app/.',
      from: { path: SRC, pathNot: `${SRC}app/` },
      to: { path: `${SRC}app/` },
    },
    {
      name: 'feature-deep-import',
      severity: 'error',
      comment: 'frontend.md: feature A không import nội bộ feature B, chỉ qua features/b/index.ts.',
      from: { path: `${SRC}features/([^/]+)/` },
      to: {
        path: `${SRC}features/[^/]+/.+`,
        pathNot: [`${SRC}features/$1/`, `${SRC}features/[^/]+/index\\.tsx?$`],
      },
    },
    {
      name: 'app-feature-deep-import',
      severity: 'error',
      comment: 'frontend.md: app/ ghép component từ features/<d>/index.ts, không đi vào bên trong feature.',
      from: { path: `${SRC}app/` },
      to: { path: `${SRC}features/[^/]+/.+`, pathNot: `${SRC}features/[^/]+/index\\.tsx?$` },
    },
    {
      name: 'app-no-api',
      severity: 'error',
      comment:
        'frontend.md: app/ chỉ routing + ghép feature — hàm gọi API (http-client, server-fetch) dùng trong features/<d>/api. ' +
        'Kiểu lỗi / hằng số truy vấn của lib/api dùng được.',
      from: { path: `${SRC}app/` },
      to: { path: `${SRC}lib/api/(http-client|server-fetch)\\.ts$` },
    },
    {
      name: 'ui-no-api',
      severity: 'error',
      comment: 'frontend.md: components/ui/ không gọi API, không business logic.',
      from: { path: `${SRC}components/ui/` },
      to: { path: [`${SRC}lib/api/`, `${SRC}lib/auth/`, `${SRC}features/`] },
    },
    {
      name: 'no-google-font',
      severity: 'error',
      comment: 'frontend.md: font hệ thống / Inter tự host qua next/font/local — không next/font/google.',
      from: { path: SRC },
      to: { path: 'node_modules/next/font/google' },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      comment: 'Import không tìm thấy (sai đường dẫn / alias).',
      from: { path: SRC },
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: ['__tests__', '\\.test\\.tsx?$'] },
    tsConfig: { fileName: 'apps/web/tsconfig.json' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      extensions: ['.ts', '.tsx', '.js', '.jsx', '.d.ts'],
    },
  },
};
