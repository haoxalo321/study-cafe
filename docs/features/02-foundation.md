# Spec 02: Bộ khung, quy tắc kiến trúc và CI/CD

- Phiên bản: 0.1.0
- Trạng thái: APPROVED (chủ dự án duyệt ngày 2027-01-01)
- Quyết định liên quan: ADR-003, ADR-005, ADR-006

## 1. Mục tiêu

Mọi chức năng sau này đặt đúng chỗ theo cùng một khung, vi phạm thì máy báo, và code đã duyệt tự lên bản chạy thật.

## 2. Bước thử trước

Deploy một API NestJS tối giản lên Vercel, đọc một dòng từ Neon và băm một mật khẩu bằng Argon2id. Ghi lại thời gian phản hồi khi vừa thức dậy và khi đang chạy.

Không chạy được thì dừng, báo chủ dự án và quay lại ADR-002.

### Kết quả ngày 2027-01-01: chạy được

NestJS 12, Prisma 7, Argon2id trên Vercel Hobby, vùng Singapore, Node 22.24. Đo từ máy của chủ dự án.

| Trường hợp | Thời gian | Số lần đo |
|---|---|---|
| Request đầu tiên sau khi deploy (`/health`) | 0,26 đến 2,05 giây | 4 |
| `/health` khi đang chạy | 0,21 đến 0,46 giây | 5 |
| Đọc database, băm và kiểm một mật khẩu, khi đang chạy | 0,57 đến 0,83 giây | 5 |
| Như trên, sau 6,5 phút không ai dùng | 1,55 giây, riêng database 0,67 giây | 1 |

- Băm và kiểm mật khẩu mất khoảng 0,18 đến 0,24 giây mỗi việc.
- **Phải ghi `"node": "22.x"`.** Ghi `>=22` thì Vercel chạy Node 26, dù project đặt 22.x.
- **Lỗi treo đã gặp:** bản đầu có `await bootstrap()` ở cấp module thì mọi request bị treo. Bỏ `await`, vẫn Node 26, thì request đầu tiên còn treo quá 15 giây. Sau khi chuyển sang Node 22 thì 4 lần deploy liên tiếp không lặp lại. Chưa tìm được nguyên nhân gốc, nên smoke test sau mỗi lần deploy phải gọi `/health` có giới hạn thời gian.
- **Chưa đo:** API và database cùng ngủ. Sau 6,5 phút chỉ database ngủ, API vẫn còn chạy.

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

Cách làm: ADR-014, cài đặt: [docs/06-DEPLOY.md](../06-DEPLOY.md).

Quay lui: dùng Instant Rollback của Vercel cho từng project. Database không quay lui, nên migration phải tương thích với bản cũ.

## 6. Chủ dự án cần chuẩn bị

Mật khẩu và khóa nhập thẳng vào trang của từng dịch vụ, không gửi qua chat.

- [ ] Neon: tạo project ở Singapore. Chuỗi pooled đặt ở Vercel, chuỗi direct đặt ở GitHub.
- [ ] Vercel: token và khóa cho smoke test.
- [x] Vercel: hai project `study-cafe-api`, `study-cafe-manager` (không nối Git, ADR-014).
- [ ] Gmail: một tài khoản riêng, bật xác minh 2 bước, tạo mật khẩu ứng dụng.
- [ ] GitHub: tạo environment `production` và các secret.

Hướng dẫn từng bước: [docs/06-DEPLOY.md](../06-DEPLOY.md) mục 3.

## 7. Nghiệm thu

- [ ] Clone repo, làm theo README thì chạy được trên máy.
- [ ] PR vi phạm kiến trúc thì CI đỏ.
- [ ] Gộp vào `main` thì bản mới tự lên, smoke test xanh, không cần thao tác tay.
- [ ] Một bước đỏ thì bản mới không lên tên miền chính.
- [ ] Đẩy thẳng lên `dev`, `main` từ máy đã cài hook thì bị chặn.

## 8. Ngoài phạm vi

Môi trường thử riêng cho từng PR, tên miền riêng, theo dõi và cảnh báo, sao lưu tự động. Dữ liệu bản này là dữ liệu mẫu.
