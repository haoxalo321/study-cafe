# ADR-013: Test giao diện bằng Playwright

- Trạng thái: ACCEPTED (chủ dự án yêu cầu ngày 2027-01-01)
- Ngày: 2027-01-01

## Bối cảnh

Test API không thấy được lỗi trên màn hình: bảng bị cắt cột, nhãn trỏ nhầm ô, mã enum hiện ra thay cho chữ. Inter-Ship đã có bộ test giao diện, ADR-009 để lại chưa chép.

## Quyết định

- Chép bộ chạy của Inter-Ship: `@playwright/test`, dùng Chrome có sẵn trên máy.
- `pnpm test:ui` tự dựng database `<tên>_ui_test`, API :4200, web :3200 rồi dọn sạch. Chạy được khi `pnpm dev` đang mở. Email ghi ra tệp, không gửi đi.
- Hai loại bài:
  - **Quét trang** (`e2e/pages.spec.ts`): mỗi vai trò mở mọi trang trong menu, ở hai ngôn ngữ, trên máy tính và điện thoại. Báo đỏ khi có lỗi JavaScript, API trả 5xx, tràn ngang, bảng bị cắt cột, nút không có tên.
  - **Luồng** (`e2e/flows/`): làm như người dùng thật, mỗi bài tự tạo dữ liệu của mình.

## Hệ quả

- Trang mới trong menu được quét ngay, không phải viết thêm bài.
- Máy không có Chrome thì đặt `UI_BROWSER_CHANNEL=chromium` và tải trình duyệt của Playwright.
