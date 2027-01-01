# Spec 02: Bộ khung, quy tắc kiến trúc và CI/CD

- Phiên bản: 0.1.0
- Trạng thái: APPROVED (chủ dự án duyệt ngày 2027-01-01)
- Quyết định liên quan: ADR-003, ADR-005, ADR-006

## 1. Mục tiêu

Mọi chức năng sau này đặt đúng chỗ theo cùng một khung, vi phạm thì máy báo, và code đã duyệt tự lên bản chạy thật.

## 2. Bước thử trước

Deploy một API NestJS tối giản lên Vercel, đọc một dòng từ Neon và băm một mật khẩu bằng Argon2id. Ghi lại thời gian phản hồi khi vừa thức dậy và khi đang chạy.

Không chạy được thì dừng, báo chủ dự án và quay lại ADR-002.

## 3. Bộ khung

- Cấu trúc thư mục theo ADR-006. Phiên bản thư viện lấy theo Inter-Ship: NestJS 12, Next.js 16, Prisma 7, zod 4, Node 22, pnpm.
- Hai module đầu: `auth` và `accounts`. Gửi email nằm ở phần hạ tầng chung.
- `GET /health` cho biết ứng dụng còn chạy và đang ở commit nào. `GET /health/ready` kiểm thêm database.
- Biến môi trường được kiểm lúc khởi động, thiếu thì báo rõ tên biến.
- Lệnh `pnpm create-owner` tạo chủ quán đầu tiên, hỏi thông tin khi chạy.

## 4. Quy tắc và công cụ kiểm tra

| Quy tắc | Kiểm bằng |
|---|---|
| Phụ thuộc giữa các tầng và module | dependency-cruiser |
| Vị trí, tên tệp, khung module | `check-structure` |
| Không viết chuỗi nghiệp vụ trực tiếp, không khai báo trùng | `check-patterns` |
| Migration chỉ thêm | `check-migrations` |
| Mọi API khai báo quyền hoặc ghi rõ là công khai | Test đọc danh sách API |
| Thiết kế bảng, câu chữ, cách viết test | Tệp quy tắc trong `.claude/rules/` |

`CLAUDE.md` là tệp quy tắc gốc, trỏ đến các tệp trên. `pnpm lint` chạy mọi công cụ. Mỗi công cụ phải được thử với một vi phạm cố ý để chắc là nó báo lỗi.

## 5. CI/CD

| Khi nào | Chạy gì |
|---|---|
| PR vào `dev`, `main` | Lint, typecheck, unit test, build, e2e với PostgreSQL mới |
| PR vào `main` | Thêm: nhánh nguồn đúng quy trình, có phiên bản mới |
| Gộp vào `main` | Các bước trên → migrate Neon → Vercel đưa API và web lên → smoke test |

Quay lui: dùng Instant Rollback của Vercel cho từng project. Database không quay lui, nên migration phải tương thích với bản cũ.

## 6. Chủ dự án cần chuẩn bị

Mật khẩu và khóa nhập thẳng vào trang của từng dịch vụ, không gửi qua chat.

- [ ] Neon: tạo project ở Singapore. Chuỗi pooled đặt ở Vercel, chuỗi direct đặt ở GitHub.
- [ ] Vercel: tạo hai project từ repo này, cho `apps/web` và `apps/api`.
- [ ] Gmail: một tài khoản riêng, bật xác minh 2 bước, tạo mật khẩu ứng dụng.
- [ ] GitHub: tạo environment `production` và các secret.

Hướng dẫn từng bước sẽ viết khi dựng khung.

## 7. Nghiệm thu

- [ ] Clone repo, làm theo README thì chạy được trên máy.
- [ ] PR vi phạm kiến trúc thì CI đỏ.
- [ ] Gộp vào `main` thì bản mới tự lên, smoke test xanh, không cần thao tác tay.
- [ ] Một bước đỏ thì bản mới không lên tên miền chính.
- [ ] Đẩy thẳng lên `dev`, `main` từ máy đã cài hook thì bị chặn.

## 8. Ngoài phạm vi

Môi trường thử riêng cho từng PR, tên miền riêng, theo dõi và cảnh báo, sao lưu tự động. Dữ liệu bản này là dữ liệu mẫu.
