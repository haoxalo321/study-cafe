# 2027-01-01: CI, deploy tự động, quy trình phát hành và tài liệu cho bản đầu

- Spec: 02 mục 5. ADR-014.
- Đã xong:
  - CI: lint, typecheck, unit test, build, e2e, test giao diện, quy trình phát hành, cổng `Release gate`.
  - Deploy từ GitHub Actions: migrate, API, web. Mỗi phần thử ở địa chỉ tạm trước khi lên tên miền chính.
  - `pnpm setup:production`: dán bốn giá trị vào một tệp, lệnh tự kiểm rồi đặt lên GitHub, Vercel.
  - `pnpm release`, `pnpm check:services`, `pnpm create-owner --remote`.
  - Hướng dẫn sử dụng, deploy, xử lý sự cố, mẩu ghi chú cho 0.1.0.
  - Tạo project Vercel `study-cafe-manager`, đặt `API_URL` và `WEB_ORIGIN`.
- Kiểm: API và web bản này build được trên Vercel ở địa chỉ tạm. Smoke test chạy đạt ở máy, sai mật khẩu thì dừng. Quy trình phát hành diễn tập trên bản sao repo.
- Sửa lúc làm:
  - Vercel CLI tải cả `apps/api/.env` lên trong một lần thử, tệp lúc đó chỉ có giá trị chạy ở máy. Đã chặn bằng `.vercelignore`.
  - Vercel đọc nhầm kiểu của `helmet`, build lỗi. Đã khai báo kiểu tại chỗ gọi.
  - ESLint quét cả báo cáo test trong `test-results`.
- Chưa kiểm: job deploy chưa chạy lần nào vì chưa có secret. API bản mới mới build được trên Vercel, chưa gọi thử ở đó. Gmail, kho S3, Vercel Cron chưa chạy thật. Phần tạo khóa `VERCEL_BYPASS_*` của `pnpm setup:production` mới thử với Vercel giả.
- Bước tiếp theo: chủ dự án chạy `pnpm setup:production` (`docs/06-DEPLOY.md` mục 3), rồi phát hành 0.1.0.
