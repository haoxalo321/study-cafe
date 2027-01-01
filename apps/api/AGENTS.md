# apps/api — ghi chú cho AI agent

Luật gốc của dự án: [`../../CLAUDE.md`](../../CLAUDE.md). Kiến trúc: `docs/02-ARCHITECTURE.md`. Làm 1 API: `docs/03-API-PLAYBOOK.md`. Luật backend: `.claude/rules/backend.md`.

## Sự thật kỹ thuật của phiên bản đang dùng (khác kiến thức cũ)

- **NestJS 12, ESM-only**: import tương đối phải có đuôi `.js`; không có `__dirname` (dùng `import.meta.dirname`).
- **Validate**: zod qua `StandardSchemaValidationPipe` (global) + `@Body({ schema })`, `@Query({ schema })`, `@Param('id', { schema })`. Không dùng class-validator, không dùng nestjs-zod.
- **Prisma 7**: generator `prisma-client`, client sinh ra ở `src/generated/prisma` (gitignore), kết nối qua driver adapter `@prisma/adapter-pg`. Cấu hình CLI ở `prisma.config.ts`. Chỉ import client này trong `src/core/database/` và `src/modules/*/infrastructure/`.
- **Test**: Vitest (`vi.fn()`, không phải `jest.fn()`). Unit: `*.spec.ts`; e2e: `test/*.e2e-spec.ts`.
- **Lint**: oxlint (mặc định của Nest 12).
- Tài liệu Nest: https://docs.nestjs.com/llms.txt

## Không làm

- Không thêm telemetry/dịch vụ ngoài (Observe, scarf...) khi chưa có ADR.
- Không cài package mới khi chưa có trong `docs/decisions/` (trạng thái ACCEPTED).
