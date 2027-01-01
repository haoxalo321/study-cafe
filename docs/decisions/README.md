# Quyết định kiến trúc (ADR)

Mỗi quyết định một tệp, tên `<số>-<slug>.md`. Quyết định `PROPOSED` chưa được áp dụng, phải chờ chủ dự án duyệt. Đổi ý thì viết ADR mới và ghi `SUPERSEDED by ADR-xxx` ở tệp cũ, không sửa nội dung cũ.

| ADR | Quyết định | Trạng thái |
|---|---|---|
| [001](001-separate-repo.md) | Repo riêng, không chung với Inter-Ship | ACCEPTED |
| [002](002-nextjs-on-vercel.md) | Một ứng dụng Next.js gồm cả giao diện và API, chạy trên gói miễn phí của Vercel | ACCEPTED |
| [003](003-neon-prisma.md) | PostgreSQL trên một project Neon riêng, dùng Prisma | ACCEPTED |
| [004](004-staff-login.md) | Đăng nhập bằng tài khoản riêng, phiên lưu trong database | ACCEPTED |
