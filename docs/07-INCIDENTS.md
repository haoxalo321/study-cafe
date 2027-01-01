# Xử lý sự cố

Mở tệp này khi hệ thống đang hỏng. Mục ghi **chưa thử** mới là hướng dẫn, chưa diễn tập.

## Bước đầu tiên

Mở https://study-cafe-api.vercel.app/health và https://study-cafe-api.vercel.app/health/ready.

| `/health` | `/health/ready` | Nghĩa là | Xem |
|---|---|---|---|
| 200 | 200 | API và database chạy | Mục 1, 3 |
| 200 | 503 | API chạy, database không dùng được | Mục 2 |
| 500 hoặc không trả lời | | API không khởi động được, thường do thiếu biến môi trường | Mục 1 |

Log: Vercel → project → Logs, lọc `error`. Người dùng gửi mã yêu cầu thì tìm đúng mã đó.

**Không làm khi chưa rõ nguyên nhân:** xóa dữ liệu, `prisma migrate reset`, khôi phục đè lên database đang chạy.

## 1. Lỗi sau khi phát hành (chưa thử)

1. Vercel → project → Deployments → bản trước đó → Instant Rollback. API và web quay lui riêng.
2. Database không quay lui. Migration chỉ thêm nên bản cũ vẫn chạy được.
3. Tìm lỗi, sửa bằng nhánh `hotfix/<slug>` (`docs/releases/README.md`).

Xong khi `/health` trả commit cũ và đăng nhập được. Sau khi quay lui, [Vercel không tự đưa bản mới lên tên miền chính](https://vercel.com/docs/instant-rollback) cho đến khi có người chuyển bản khác lên. Workflow có làm bước chuyển này.

## 2. Database không dùng được (chưa thử)

- Dấu hiệu: màn hình báo hệ thống đang bận, `/health/ready` trả 503.
- Xem trang Neon: hết giờ chạy miễn phí, đầy dung lượng, hay đang bảo trì.
- Xem [trạng thái của Neon](https://neonstatus.com).
- Database chạy lại thì API tự nối, không cần deploy lại.

## 3. Không nhận được email

| Biểu hiện | Nguyên nhân thường gặp |
|---|---|
| Nhật ký email báo "Không gửi được", hoặc danh sách tài khoản báo "Chưa gửi được email mời" | Sai `SMTP_USER`, `SMTP_PASSWORD`, hoặc `EMAIL_DRIVER` chưa là `smtp` |
| Trước gửi được, nay không | Đổi mật khẩu Google làm mật khẩu ứng dụng bị thu hồi, hoặc hết hạn mức gửi trong ngày |
| Đã gửi mà không thấy | Thư nằm trong mục Thư rác |

Kiểm nhanh ở máy: `pnpm check:services`. Lý do của từng email ở trang **Nhật ký email**, sửa xong thì nhấn **Gửi lại** tại đó.

## 4. Mất hoặc sai dữ liệu (chưa thử)

1. Ghi lại thời điểm bắt đầu sai.
2. Neon → Branches → tạo nhánh từ thời điểm trước lúc sai. Khoảng thời gian quay lại được tùy gói, xem ở trang Neon.
3. Kiểm nhánh mới, rồi đổi `DATABASE_URL` ở Vercel và `DIRECT_URL` ở GitHub sang nhánh đó, chạy lại workflow.

Không khôi phục đè lên database đang chạy. Ngoài lịch sử của Neon thì chưa có bản sao lưu nào.

## 5. Bước deploy đỏ

| Đỏ ở | Bản đang chạy | Làm gì |
|---|---|---|
| Đủ secret | Bản cũ | Đặt secret được nêu tên (`docs/06-DEPLOY.md` mục 3), chạy lại |
| Migrate Neon | Bản cũ | Đọc lỗi. Migration dở dang thì xem [cách xử lý của Prisma](https://www.prisma.io/docs/orm/prisma-migrate/workflows/patching-and-hotfixing) trước khi chạy lại |
| Deploy API | Bản cũ | Xem bước smoke test nào đỏ |
| Deploy web | API mới, web cũ | Sửa web rồi chạy lại. Cần gấp thì quay lui API theo mục 1 |

## 6. Lộ secret

Thu hồi ở nơi cấp trước (Vercel, Neon, Google, Cloudflare), rồi mới đặt giá trị mới và deploy lại. Xóa khỏi git không đủ: repo công khai nên coi như đã bị đọc.

## Sau sự cố

Thêm một tệp vào `docs/progress/`: lúc nào, ảnh hưởng gì, nguyên nhân, cách sửa, cách để không lặp lại.
