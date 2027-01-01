# 2027-01-01: Bộ khung từ Inter-Ship, tài khoản, hai ngôn ngữ, tính năng hệ thống

- Spec: 01, 02, 04. ADR-009 đến ADR-013.
- Đã xong:
  - Khung API, web, quy tắc, công cụ kiểm tra chép từ Inter-Ship và chỉnh theo quán cafe.
  - Trọn luồng tài khoản: đăng nhập, quên, đặt, đổi mật khẩu, mời, sửa, khóa, mở khóa, gửi email.
  - Tiếng Việt và tiếng Anh ở web, lỗi API, email.
  - Nhật ký thay đổi, nhật ký bảo mật, lưu tệp, chống tạo trùng, dọn dữ liệu quá hạn.
  - Test giao diện bằng Playwright.
- Kiểm: lint, typecheck, unit, e2e API, build, test giao diện ở hai ngôn ngữ, trên cỡ máy tính và điện thoại.
- Chưa kiểm: gửi bằng Gmail thật, kho S3 thật, Vercel Cron, chạy bản này trên Vercel.
- Chủ dự án đã đồng ý công khai phần khung chép từ Inter-Ship.
- Bước tiếp theo: CI và deploy tự động (spec 02 mục 5).
