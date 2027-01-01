# ADR-005: Nhánh `dev`, phát hành qua `main`, kiểm và deploy bằng GitHub Actions

- Trạng thái: ACCEPTED (chủ dự án duyệt ngày 2027-01-01)
- Ngày: 2027-01-01

## Quyết định

- Nhánh làm việc (`feat/`, `fix/`, `chore/`, `docs/`) tách từ `dev`, tạo PR vào `dev`, squash khi kiểm tra xanh.
- PR `dev` → `main` là một lần phát hành: có số phiên bản và ghi chú, chủ dự án nhắn LGTM, dùng merge commit, giữ nhánh `dev`, tạo tag.
- Sửa gấp đi từ `hotfix/*` vào `main`, rồi gộp ngược vào `dev`.
- Hook trên máy chặn đẩy thẳng lên `dev` và `main`.
- PR nào cũng chạy: lint, kiểm kiến trúc, typecheck, unit test, build, e2e với PostgreSQL mới.
- Trên `main`, sau khi các bước trên xanh: migrate Neon → Vercel đưa bản mới lên → smoke test đăng nhập.
- Vercel chỉ đưa bản mới lên tên miền chính khi check `Release gate` xanh.
- Migration chỉ được thêm, vì bản cũ vẫn chạy trong lúc deploy.

## Phương án khác đã xét

- **PR thẳng vào `main`:** ít bước hơn, nhưng mỗi PR là một lần deploy.
- **Để Vercel tự migrate lúc build:** build của một nhánh khác có thể đổi database đang chạy.

## Hệ quả

- GitHub Actions dùng chung hạn mức của tài khoản với Inter-Ship khi repo là private. Hết hạn mức thì CI của cả hai cùng dừng. Repo public thì không tính vào hạn mức ([cách tính](https://docs.github.com/en/billing/concepts/product-billing/github-actions)).
- Khi CI không chạy được thì không phát hành, trừ khi chủ dự án đồng ý làm tay cho lần đó.
