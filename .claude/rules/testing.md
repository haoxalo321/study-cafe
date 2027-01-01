---
paths:
  - '**/*.spec.ts'
  - '**/*.test.ts'
  - '**/*.test.tsx'
  - '**/__tests__/**'
  - '**/test/**'
---

# Testing rules

## Bắt buộc test

- Domain: entity, state machine, luật (test thuần, không mock).
- Command/Query: dùng port giả in-memory (`__tests__/fakes.ts`), không mock ORM.
- Adapter có điều kiện lọc: kiểm qua e2e với DB test.
- Mỗi endpoint mới: ít nhất 1 test thành công và 1 test thiếu quyền (403).
- Bug fix: thêm test tái hiện bug trước khi sửa.

## Không cần test

- Controller chỉ chuyển tiếp, component UI thuần hiển thị.

## Công cụ

- api: Vitest. Unit `src/**/__tests__/*.spec.ts` (`pnpm test`). E2E `apps/api/test/*.e2e-spec.ts` (`pnpm test:e2e`) chạy trên DB riêng `<db>_test`, tự tạo và migrate, xóa dữ liệu trước mỗi test. Helper ở `apps/api/test/support/`.
- shared: Vitest, `packages/shared/src/**/__tests__/*.spec.ts`, chạy trong `pnpm test`. Chỉ cho hàm thuần web và API cùng dùng.
- web: Playwright, `pnpm test:ui` (ADR-013). `apps/web/e2e/pages.spec.ts` tự quét mọi trang trong menu; luồng viết ở `apps/web/e2e/flows/`.
  - Chỉ sửa bài test: `UI_SKIP_BUILD=1 pnpm test:ui flows`.
  - Bài nào đổi mật khẩu, khóa tài khoản thì tự tạo tài khoản bằng `activeAccount`, không dùng tài khoản mẫu.
  - Trang vừa rời còn ẩn trong DOM: tìm ô nhập trùng nhãn thì thêm `.filter({ visible: true })`.

## Test theo spec

- Code xong một spec → skill `/test-spec`: bảng test case ở `docs/test-cases/`, bài test mang mã `[TC-<spec>-<số>]`, `pnpm test:spec <số>` ra báo cáo.
- `pnpm lint` báo đỏ khi quy tắc của spec thiếu test case hoặc test case thiếu bài test.
- Không đổi kết quả mong đợi, không `skip` để bài xanh.

## Chọn tầng test

- Luật nghiệp vụ, trường hợp biên, state machine, tính tiền → **unit**.
- E2E chỉ cho: nối dây module và DB thật, phân quyền, contract HTTP, transaction và đồng thời. Không viết e2e lặp lại ca đã có unit.
- Giao diện (**UI**) chỉ cho luồng người dùng làm trên màn hình, không lặp lại luật đã kiểm ở API.
- Mỗi test e2e dựng lại dữ liệu từ đầu: thêm kiểm tra vào `it` có sẵn cùng dữ liệu khi hợp lý.

## Quy ước

- Unit test đặt trong `__tests__/` cạnh code, tên `<file>.spec.ts`.
- Tên test mô tả hành vi: `it('trả 403 khi nhân viên xem danh sách tài khoản')`.
- Arrange – Act – Assert. Một hành vi mỗi test.
- Không gọi dịch vụ ngoài thật.

## Trước khi báo "xong"

Chạy lint, typecheck, test liên quan. Báo kết quả thật, kèm output nếu fail. Không tắt hoặc skip test để cho pass.
