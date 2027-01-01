# Deploy

Quyết định: ADR-005, ADR-014. **Không ghi secret vào tệp này**, repo công khai.

## 1. Sơ đồ

```
Trình duyệt ──► Vercel: study-cafe-manager (apps/web) ──/api/v1/*──► Vercel: study-cafe-api (apps/api) ──► Neon
```

| Phần | Nơi chạy | Địa chỉ |
|---|---|---|
| Web | Vercel Hobby, `study-cafe-manager`, Singapore | https://study-cafe-manager.vercel.app |
| API | Vercel Hobby, `study-cafe-api`, Singapore | https://study-cafe-api.vercel.app |
| Database | Neon Free, project riêng, Singapore | Xem ở trang Neon |

Địa chỉ dùng trong script nằm ở `scripts/production.mjs`. Đổi tên miền thì sửa ở đó, ở bảng này, và hai biến `WEB_ORIGIN`, `API_URL`.

## 2. Khi merge vào `main`

`.github/workflows/ci.yml` chạy lần lượt, đỏ ở đâu dừng ở đó:

1. Lint, kiến trúc, typecheck, unit test, build, e2e, test giao diện. Tất cả xanh thì `Release gate` xanh.
2. `prisma migrate deploy` trên Neon.
3. API: lên địa chỉ tạm → smoke test → chuyển tên miền chính → chờ `/health` trả đúng commit.
4. Web: như trên.

Chạy lại bằng tay: trang Actions → CI/CD → Run workflow, chọn `main`.

## 3. Cài đặt một lần

1. Chạy `pnpm setup:production`. Lần đầu lệnh tạo `apps/api/.env.production`, tệp này không lên git và Vercel.
2. Mở tệp, dán bốn giá trị: `DIRECT_URL`, `VERCEL_TOKEN`, `SMTP_USER`, `SMTP_PASSWORD`. Chỗ lấy ghi ngay trên từng dòng.
3. Chạy lại lệnh. Lệnh dùng thử từng giá trị, đạt hết mới đặt lên GitHub và Vercel. Gmail được thử bằng một email gửi đến chính địa chỉ đó.
4. Tạo xong chủ quán (mục 4) thì xóa tệp.

`CRON_SECRET` và hai khóa `VERCEL_BYPASS_*` do lệnh tự tạo. Chỉ muốn kiểm thì thêm `--check`. Chủ dự án tự chạy lệnh này, AI agent không đọc tệp và không chạy thay.

Các bảng dưới đây là những gì lệnh đặt, để kiểm lại hoặc thay từng giá trị bằng tay. Giá trị bí mật nhập vào lời hỏi của lệnh, không gửi qua chat.

### GitHub, environment `production`

Mỗi secret một lệnh: `gh secret set <TÊN> --env production -R haoxalo321/study-cafe`, rồi dán giá trị.

| Tên | Lấy ở đâu |
|---|---|
| `DIRECT_URL` | Neon → Connect → tắt Connection pooling. Chuỗi **không** có `-pooler` |
| `VERCEL_TOKEN` | Vercel → Account Settings → Tokens. Chọn đúng team, đặt hạn dùng |
| `VERCEL_BYPASS_API` | Vercel → `study-cafe-api` → Settings → Deployment Protection → Protection Bypass for Automation |
| `VERCEL_BYPASS_WEB` | Như trên, ở `study-cafe-manager` |
| `SMOKE_EMAIL`, `SMOKE_PASSWORD` | Tài khoản nhân viên dành riêng cho smoke test, tạo sau lần deploy đầu (mục 4) |

Thiếu bốn secret đầu thì bước deploy dừng ngay và nêu tên. Thiếu hai secret cuối thì smoke test cảnh báo và bỏ qua phần đăng nhập.

### Vercel, project `study-cafe-api`, môi trường Production

Mỗi biến một lệnh: `npx vercel@69.12.0 env add <TÊN> production --project study-cafe-api`.

| Tên | Giá trị |
|---|---|
| `DATABASE_URL` | Chuỗi **pooled** của Neon |
| `WEB_ORIGIN` | Địa chỉ web ở mục 1 |
| `EMAIL_DRIVER` | `smtp` |
| `SMTP_USER` | Địa chỉ Gmail dùng để gửi |
| `SMTP_PASSWORD` | Mật khẩu ứng dụng của Gmail đó |
| `CRON_SECRET` | Chuỗi ngẫu nhiên. Vercel tự gửi kèm khi gọi việc dọn dữ liệu |
| `FILE_STORAGE_DRIVER`, `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Chưa cần: bản 0.1.0 chưa có màn hình nào tải tệp |

`CRON_SECRET` tạo và đặt bằng một lệnh, không hiển thị giá trị:

```bash
openssl rand -hex 32 | npx vercel@69.12.0 env add CRON_SECRET production --project study-cafe-api
```

Biến khác và ý nghĩa: `apps/api/.env.example`. Đổi biến thì phải deploy lại mới có tác dụng.

### Vercel, project `study-cafe-manager`

`API_URL` là địa chỉ API ở mục 1, cần cả lúc build.

### Thử Gmail và kho tệp trước

Đặt `EMAIL_DRIVER=smtp`, `SMTP_USER`, `SMTP_PASSWORD` trong `apps/api/.env`, rồi chạy `pnpm check:services`. Lệnh gửi một email đến chính địa chỉ đó. Có `FILE_STORAGE_DRIVER=s3` và các biến `S3_*` thì lệnh lưu, đọc rồi xóa một tệp thử.

- **Gmail:** bật xác minh 2 bước, tạo mật khẩu tại https://myaccount.google.com/apppasswords.
- **Cloudflare R2:** tạo bucket riêng tư, tạo API token quyền Object Read & Write cho đúng bucket đó. `S3_ENDPOINT` là `https://<mã tài khoản>.r2.cloudflarestorage.com`.

## 4. Lần phát hành đầu tiên

1. Làm xong mục 3, trừ `SMOKE_EMAIL`, `SMOKE_PASSWORD`.
2. Phát hành theo `docs/releases/README.md`. Bước deploy tạo các bảng trên Neon.
3. Tạo chủ quán: `pnpm create-owner --remote`. Lệnh lấy `DIRECT_URL` từ `apps/api/.env.production`, không có thì hỏi, rồi hỏi họ tên, email, mật khẩu.
4. Đưa bảng giá và sơ đồ mẫu lên: `pnpm seed:shop --remote`. Không tạo tài khoản, phần nào đã có dữ liệu thì giữ nguyên.
5. Đăng nhập, thêm một tài khoản nhân viên cho smoke test. Gmail nhận được thư gửi đến `<tên>+smoke@gmail.com` trong cùng hộp thư.
6. Mở email mời, đặt mật khẩu, rồi đặt `SMOKE_EMAIL`, `SMOKE_PASSWORD`. Chạy lại workflow trên `main` để thử phần đăng nhập.
7. `pnpm release --tag`.

Hôm sau kiểm Vercel Cron: project `study-cafe-api` → Logs, tìm `/api/v1/jobs/retention`, phải trả 200. Trả 404 là thiếu hoặc sai `CRON_SECRET`.

## 5. Giới hạn đã biết

- Gói Hobby [chỉ cho mục đích cá nhân, phi thương mại](https://vercel.com/legal/terms). Đưa vào quán thật thì phải đổi gói hoặc nơi chạy trước.
- [Cron của Hobby](https://vercel.com/docs/cron-jobs/usage-and-pricing) chạy tối đa một lần mỗi ngày, lệch trong vòng một giờ.
- Request đầu tiên sau một lúc không ai dùng thì chậm hơn, số đo ở spec 02 mục 2.
- Chưa có sao lưu định kỳ, chưa có cảnh báo khi lỗi.
- Vercel CLI không theo `.gitignore`. `.vercelignore` chặn `.env` bị tải lên, không xóa tệp đó.
