# Quyết định kiến trúc (ADR)

Mỗi quyết định một tệp, tên `<số>-<slug>.md`. Quyết định `PROPOSED` chưa được áp dụng, phải chờ chủ dự án duyệt. Đổi ý thì viết ADR mới và ghi `SUPERSEDED by ADR-xxx` ở tệp cũ, không sửa nội dung cũ.

| ADR | Quyết định | Trạng thái |
|---|---|---|
| [001](001-separate-repo.md) | Repo riêng, không chung với Inter-Ship | ACCEPTED |
| [002](002-nextjs-on-vercel.md) | Một ứng dụng Next.js gồm cả giao diện và API, chạy trên gói miễn phí của Vercel | SUPERSEDED by ADR-006 |
| [003](003-neon-prisma.md) | PostgreSQL trên một project Neon riêng, dùng Prisma | ACCEPTED |
| [004](004-staff-login.md) | Đăng nhập bằng tài khoản riêng, phiên lưu trong database | ACCEPTED |
| [005](005-branches-and-ci.md) | Nhánh `dev`, phát hành qua `main`, kiểm và deploy bằng GitHub Actions | ACCEPTED |
| [006](006-nestjs-monorepo.md) | Monorepo Next.js và NestJS theo bộ khung Inter-Ship, chạy trên Vercel. Thay ADR-002 | ACCEPTED |
| [007](007-email-login.md) | Đăng nhập bằng email, đặt mật khẩu qua liên kết. Thay một phần ADR-004 | ACCEPTED |
| [008](008-gmail-smtp.md) | Gửi email bằng Gmail qua SMTP | ACCEPTED |
| [009](009-adapt-framework.md) | Chép nguyên bộ khung Inter-Ship rồi chỉnh theo quán cafe. Sửa ADR-006 ở phần tệp câu | ACCEPTED |
| [010](010-two-languages.md) | Tiếng Việt và tiếng Anh ngay từ đầu. Sửa ADR-009 ở dòng câu chữ | ACCEPTED |
| [011](011-audit-by-trigger.md) | Ghi nhật ký thay đổi bằng trigger của database | ACCEPTED |
| [012](012-file-storage.md) | Lưu tệp ở kho tương thích S3 | ACCEPTED |
| [013](013-ui-tests.md) | Test giao diện bằng Playwright | ACCEPTED |
| [014](014-staged-deploy.md) | Deploy bằng Vercel CLI từ GitHub Actions, thử ở địa chỉ tạm trước | ACCEPTED |
| [015](015-price-list-module.md) | Module bảng giá, lịch sử giá đọc từ nhật ký thay đổi | ACCEPTED |
| [016](016-one-booking-record.md) | Một bản ghi cho cả giữ chỗ và ngồi, trạng thái tính theo giờ | SUPERSEDED by ADR-018 |
| [017](017-drawn-floor-plan.md) | Tự vẽ sơ đồ bằng SVG, chỗ ngồi lấy từ database | ACCEPTED |
| [018](018-advance-bookings-only.md) | Chỉ quản lý khách giữ chỗ trước, thay ADR-016 | ACCEPTED |
| [019](019-daily-tasks.md) | Việc định kỳ tính khi đọc, chỉ lưu lần hoàn thành | PROPOSED |
