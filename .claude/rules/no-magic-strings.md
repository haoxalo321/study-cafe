# Không magic string (áp dụng toàn repo)

> Máy kiểm: `scripts/check-patterns.mjs` (chạy trong `pnpm lint`). Vi phạm → lint đỏ.

## Định nghĩa

**Magic string** = chuỗi mang ý nghĩa nghiệp vụ/kỹ thuật được gõ trực tiếp tại nơi dùng, trong khi cùng giá trị đó được dùng hoặc so sánh ở nơi khác. Gõ sai 1 ký tự → lỗi im lặng, đổi giá trị → phải tìm-thay khắp repo.

## Bắt buộc dùng hằng số

| Loại giá trị | Dùng | Định nghĩa ở |
|---|---|---|
| Role, trạng thái, tình trạng (enum nghiệp vụ) | `Role.STAFF`, `AccountStatus.LOCKED` | `packages/shared/src/enums/` |
| Quyền | `Permission.ACCOUNT_VIEW` | `packages/shared/src/enums/permission.enum.ts` |
| Loại lỗi domain | `DomainErrorKind.CONFLICT` | `apps/api/src/common/errors/domain-error.ts` |
| Mã lỗi API | `ErrorCode.X` | `packages/shared/src/errors/error-codes.ts` |
| Đường dẫn API (cả controller lẫn web) | `API_ROUTES.ACCOUNTS`, `ROUTE_PARAM.ID`, `apiUrl(...)` | `packages/shared/src/constants/api-routes.ts` |
| Đường dẫn trang web | `ROUTES.LOGIN`, `ROUTES.ACCOUNTS` | `apps/web/src/config/routes.ts` |
| Hành động state machine | const object `<X>Action` | domain của module |
| Tên cookie, header, query param, metadata key | hằng số | file của cơ chế đó (ví dụ `packages/shared/src/constants/session.ts`) |

Union type nội bộ → khai báo **const object + type** (`export const X = {...} as const; export type X = (typeof X)[keyof typeof X]`), không dùng union chuỗi trần.

## Được phép (không phải magic string)

- Chữ hiển thị trong tệp câu (`apps/web/messages/vi/`, `apps/api/src/messages/vi/`, `packages/shared/src/messages/vi/`). Viết thẳng trong code thì máy báo `i18n-text`.
- Giá trị **chỉ xuất hiện ở chính dòng định nghĩa hằng số**.
- Tùy chọn của thư viện có type kiểm (`mode: 'insensitive'`, `orderBy: 'asc'`, `sameSite: 'lax'`), class CSS/Tailwind, directive (`'use client'`).
- Tên field Prisma/DTO và **key trong utility type** (`Pick<T, 'a' | 'b'>`) — compiler kiểm, refactor IDE đổi theo. Nhưng tập key dùng ≥ 2 nơi phải **đặt tên kiểu 1 lần** theo `reuse.md`.
- **Dữ liệu test** trong `__tests__/` và `test/` (nên dùng hằng số khi so sánh với giá trị nghiệp vụ).
- Log message.

## Khi thêm giá trị mới

Thêm vào hằng số ở nơi định nghĩa trước (bảng trên), rồi mới dùng. Không có chỗ phù hợp → hỏi chủ dự án, không tự tạo file hằng số rải rác.
