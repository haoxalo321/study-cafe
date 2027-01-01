/**
 * Ranh giới kiến trúc API (docs/02-ARCHITECTURE.md §3, .claude/rules/backend.md) — chạy trong `pnpm lint`.
 * Mỗi luật ghi rõ điều luật nào trong backend.md nó thực thi. Đường dẫn tính từ gốc repo.
 */
const SRC = '^apps/api/src/';
const MODULE = `${SRC}modules/([^/]+)/`;
const LAYER = (layer) => `${SRC}modules/[^/]+/${layer}/`;
const PRISMA_CLIENT = `${SRC}generated/prisma/`;

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'ARCHITECTURE §3.4: đồ thị phụ thuộc không vòng — cần chiều ngược thì dùng domain event.',
      from: { path: SRC },
      to: { circular: true },
    },
    {
      name: 'module-deep-import',
      severity: 'error',
      comment: 'backend.md: module khác chỉ import từ modules/<x>/index.ts — cấm deep import.',
      from: { path: MODULE },
      to: {
        path: `${SRC}modules/([^/]+)/.+`,
        pathNot: [`${SRC}modules/$1/`, `${SRC}modules/[^/]+/index\\.ts$`],
      },
    },
    {
      name: 'outside-module-deep-import',
      severity: 'error',
      comment: 'backend.md: ngoài module (app.module, core…) cũng chỉ import module qua index.ts.',
      from: { path: SRC, pathNot: `${SRC}modules/` },
      to: { path: `${SRC}modules/[^/]+/.+`, pathNot: `${SRC}modules/[^/]+/index\\.ts$` },
    },
    {
      name: 'domain-purity',
      severity: 'error',
      comment:
        'backend.md: domain/ chỉ import common/ và @cafe/shared (+ domain của chính module) — không Nest, ORM, tầng khác.',
      from: { path: LAYER('domain') },
      to: {
        pathNot: [`${MODULE}domain/`, `${SRC}common/`, '^packages/shared/', 'node_modules/@cafe/shared'],
        dependencyTypesNot: ['core', 'type-only'],
      },
    },
    {
      name: 'domain-no-node-builtin',
      severity: 'error',
      comment: 'backend.md: domain/ là TS thuần — không dùng module Node (fs, crypto…), đưa qua port.',
      from: { path: LAYER('domain') },
      to: { dependencyTypes: ['core'] },
    },
    {
      name: 'application-no-outer-layer',
      severity: 'error',
      comment: 'backend.md: application/ không import infrastructure/, presentation/ — chỉ phụ thuộc port.',
      from: { path: LAYER('application') },
      to: { path: [LAYER('infrastructure'), LAYER('presentation')] },
    },
    {
      name: 'application-no-framework',
      severity: 'error',
      comment:
        'backend.md: application/ chỉ dùng @Injectable/@Inject của Nest (@nestjs/common) — không ORM, HTTP, core/ có Nest.',
      from: { path: LAYER('application') },
      to: {
        path: [
          'node_modules/@nestjs/(?!common/)',
          'node_modules/@prisma/',
          'node_modules/express',
          `${SRC}core/`,
        ],
        dependencyTypesNot: ['type-only'],
      },
    },
    {
      name: 'presentation-no-infrastructure',
      severity: 'error',
      comment: 'backend.md: controller chỉ gọi command/query — không gọi adapter.',
      from: { path: LAYER('presentation') },
      to: { path: LAYER('infrastructure') },
    },
    {
      name: 'prisma-client-placement',
      severity: 'error',
      comment:
        'backend.md: Prisma client (src/generated/prisma) chỉ import ở core/database/ và modules/*/infrastructure/.',
      from: { path: SRC, pathNot: [`${SRC}core/database/`, LAYER('infrastructure'), PRISMA_CLIENT] },
      to: { path: PRISMA_CLIENT },
    },
    {
      name: 'common-no-nest',
      severity: 'error',
      comment: 'backend.md: common/ là TS thuần (lỗi, Actor, port) — thứ cần Nest đặt ở core/.',
      from: { path: `${SRC}common/` },
      to: {
        path: ['node_modules/@nestjs/', `${SRC}core/`, `${SRC}modules/`],
        dependencyTypesNot: ['type-only'],
      },
    },
    {
      name: 'core-no-modules',
      severity: 'error',
      comment: 'ARCHITECTURE §3.1: core/ là hạ tầng xuyên suốt, không nghiệp vụ — không import modules/.',
      from: { path: `${SRC}core/` },
      to: { path: `${SRC}modules/` },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      comment: 'Import không tìm thấy (sai đường dẫn / thiếu đuôi .js của ESM).',
      from: { path: SRC },
      to: { couldNotResolve: true },
    },
  ],
  options: {
    // Prisma client sinh ra có vòng nội bộ — không đi vào, chỉ kiểm ai import nó (prisma-client-placement).
    doNotFollow: { path: ['node_modules', 'apps/api/src/generated/'] },
    exclude: { path: ['\\.spec\\.ts$', '__tests__'] },
    tsConfig: { fileName: 'apps/api/tsconfig.json' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default'],
    },
  },
};
