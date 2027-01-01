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
