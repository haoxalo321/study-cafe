# PITSTOP

Phần mềm quản lý không gian làm việc và học tập tính tiền theo giờ: chỗ ngồi, tính giờ, bảng giá, tính tiền.

Repo và hai project Vercel giữ tên `study-cafe`. Bản đang chạy là phần nền, chưa có chức năng của quán.

| Cần biết | Đọc |
|---|---|
| Sản phẩm làm gì, cho ai, theo luật nào | [docs/00-PRODUCT.md](docs/00-PRODUCT.md) |
| Đang làm gì, làm gì tiếp | [docs/01-ROADMAP.md](docs/01-ROADMAP.md) |
| Code tổ chức thế nào | [docs/02-ARCHITECTURE.md](docs/02-ARCHITECTURE.md) |
| Dùng phần mềm thế nào | [docs/guide/README.md](docs/guide/README.md) |
| Đưa lên mạng, phát hành | [docs/06-DEPLOY.md](docs/06-DEPLOY.md), [docs/releases/README.md](docs/releases/README.md) |
| Vì sao chọn cách làm này | [docs/decisions/README.md](docs/decisions/README.md) |
| Quy tắc khi sửa code | [CLAUDE.md](CLAUDE.md) |

## Chạy ở máy

Cần Node 22, pnpm (qua corepack), Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
pnpm db:up
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Mở http://localhost:3100. Tài khoản mẫu và mật khẩu nằm ở đầu tệp `apps/api/prisma/seed.ts`, chỉ dùng ở máy.

Chặn đẩy thẳng lên `dev`, `main`, cài một lần mỗi máy:

```bash
install -m 755 scripts/git-hooks/pre-push "$(git rev-parse --git-path hooks)/pre-push"
```

Database thật không dùng dữ liệu mẫu. Chủ quán đầu tiên tạo bằng `pnpm create-owner --remote`.
