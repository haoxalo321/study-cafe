---
paths:
  - 'apps/api/**'
---

# Backend rules (NestJS, `apps/api`): Clean Architecture

> Kiến trúc: `docs/02-ARCHITECTURE.md`. Quy trình làm 1 API và chỗ đặt file: `docs/03-API-PLAYBOOK.md`.

## Cấu trúc

- Mọi module có `domain/ application/ infrastructure/ presentation/`. Không tạo file rỗng; module chỉ đọc có thể thiếu `domain/` kèm lý do ở `index.ts`.
- `core/` = hạ tầng global có Nest. `common/` = TypeScript thuần (lỗi, `Actor`, port dùng chung).
- Không tạo module hoặc thư mục ngoài danh sách khi chưa có ADR (`API_MODULES` ở `scripts/check-structure.mjs`).

## Dependency Rule

Máy kiểm: `pnpm lint:arch` (import), `scripts/check-structure.mjs` (file đúng tầng), `scripts/check-patterns.mjs` (mẫu code).

- `domain/`: chỉ import `common/`, `packages/shared`. Không Nest, ORM, HTTP, tầng khác.
- `application/`: import domain, `common/`. Chỉ được dùng `@Injectable`, `@Inject`, `Logger` của Nest. Không ORM, không HttpException, không import infrastructure/presentation.
- `infrastructure/`: cài đặt port (`implements XxxPort`), dịch lỗi Prisma thành `DomainError` (`core/database/prisma-errors.ts`).
- Prisma client sinh ở `src/generated/prisma`, chỉ import ở `core/database/` và `modules/*/infrastructure/`. Model Prisma khác entity, luôn qua mapper.
- Adapter persistence inject `TransactionHost` (class) rồi gán kiểu `PrismaTxHost` (`core/database/prisma-tx.ts`), truy vấn qua `txHost.tx`.
- `presentation/`: controller, chỉ gọi command/query. Validate bằng `@Body({ schema })`, `@Query({ schema })`, `@Param(..., { schema })` với schema zod ở `packages/shared`, không class DTO. Không logic, không gọi adapter.
- Chỉ `<m>.module.ts` bind port → adapter (`{ provide: TOKEN, useClass: Adapter }`).
- Module khác: chỉ import từ `modules/<x>/index.ts`. Cấm deep import, cấm phụ thuộc vòng.

## Ghi / Đọc

- Ghi: command → RepositoryPort → entity → hành vi entity → save. Luật nằm trong entity/machine.
- Đọc: query → ReadPort → projection thẳng ra response, phân trang (`pageSize` ≤ 100), không N+1.
- Không trả entity hoặc row ORM ra HTTP.

## Phân quyền

- Mỗi endpoint khai báo **đúng một** trong ba: `@RequirePermission(Permission.X)`, `@SignedIn()` (ai đăng nhập cũng được), `@Public()` (`core/auth/decorators.ts`). Thiếu thì API trả 403 (spec 01 BR-15). Máy kiểm `api-endpoint-access` và `apps/api/test/endpoint-access.e2e-spec.ts`.
- Kiểm **quyền**, không so tên vai trò ở controller, command hay web. Vai trò nào có quyền gì: `packages/shared/src/constants/role-permissions.ts`.
- Thêm quyền: `permission.enum.ts` → `role-permissions.ts` → bảng phân quyền trong spec.
- Ghép điều kiện lọc bằng `AND`, không spread hai object cùng khóa: khóa trùng bị ghi đè trong im lặng.

## Transaction và đồng thời

- Ghi nhiều bảng, **hoặc ghi vào bảng có nhật ký thay đổi** → `TransactionPort.run` trong command. Người thao tác được gắn lúc mở transaction: ghi ở ngoài thì nhật ký hiển thị "Hệ thống" (ADR-011). Adapter dùng `txHost.tx`, không tự gọi `$transaction`, không dùng `@Transactional()`.
- Sửa bản ghi nhiều người cùng sửa được → `RecordVersionPort.open(...)` trong transaction, đọc bản ghi **bên trong** `load` (sau khi khóa dòng), controller nhận `@RecordVersion()`. Loại mới: thêm vào `VersionedRecord` và adapter.
- Đổi trạng thái: entity quyết định → adapter update có điều kiện theo trạng thái lúc đọc. 0 dòng → 409.
- Endpoint tạo bản ghi mà gửi hai lần là sai (hóa đơn, thanh toán): thêm `@Idempotent()` (spec 04 BR-8).
- Unique: ràng buộc ở DB, adapter bắt lỗi → `ConflictError`. Không kiểm rồi mới insert.

## Chạy trên Vercel (ADR-006)

- API là một Function: có thể có nhiều bản chạy cùng lúc và bị dừng giữa các request. **Không nhớ gì trong bộ nhớ tiến trình** mà request sau cần. Ví dụ: số lần đăng nhập sai nằm trong DB.
- Không có tiến trình nền, `setInterval`, hàng đợi trong bộ nhớ. Việc định kỳ dùng Vercel Cron gọi một endpoint.
- Không dùng `await bootstrap()` ở cấp module: request đầu tiên bị treo (spec 02 §2).
- Ghi tệp vào đĩa: không. Lưu tệp qua `FileStoragePort`, khóa tạo bằng `common/files/storage-key.ts`, kiểm loại bằng `common/files/file-signature.ts` (ADR-012).
- Việc chạy sau khi trả lời: `AfterResponsePort`, không để promise trôi.

## Prisma

- Thiết kế bảng, index, khóa ngoại: `.claude/rules/database.md`.
- Đổi schema: `docs/04-DATA-MODEL.md` → `apps/api/prisma/schema.prisma` → `prisma migrate dev --name <slug>`. Không sửa migration đã chạy; không `db push`.
- DB giới hạn 1 câu SQL 10 giây, chờ khóa 3 giây. Migration chạy lâu: `SET statement_timeout = 0;` ở đầu file. Không gọi dịch vụ ngoài khi đang giữ transaction.
- Migration chạy trước khi bản mới lên → **chỉ thêm**; đổi tên, xóa, đổi kiểu, NOT NULL trên bảng có sẵn làm 2 lần (ADR-005). Máy kiểm `scripts/check-migrations.mjs`; cố ý thì `-- check-allow <luật>: <lý do>` ngay trên câu SQL.
- Ràng buộc Prisma không biểu diễn được → `--create-only` rồi viết SQL tay, ghi chú ở `docs/04-DATA-MODEL.md`.
- Danh sách dùng `select`, không `include` cả quan hệ khi không cần.
- Raw SQL dùng `$queryRaw` tagged template, không `*Unsafe`.

## Lỗi

- `DomainError` (`ValidationError`, `UnauthenticatedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `RateLimitedError`) với `code` từ `packages/shared/src/errors` và câu `msg('nhóm.khóa')`. Filter toàn cục đổi sang HTTP.

## NestJS 12 (ESM)

- Import tương đối có đuôi `.js`; không `__dirname` (dùng `import.meta.dirname`).
- Test: Vitest (`vi.fn()`), không Jest.

## Không được

- `console.log`; log mật khẩu, mã phiên, email, họ tên, nội dung người dùng nhập (mã request tự kèm).
- `process.env.X` ngoài `config/`; `new Date()` trong domain/application (dùng `ClockPort`).
- Base class trừu tượng chung cho repository/service.
- Copy module cũ rồi đổi tên hàng loạt. Chép luật nghiệp vụ sang chỗ khác.
