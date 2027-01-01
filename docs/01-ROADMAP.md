# Roadmap

Chỉ làm việc thuộc phiên bản đang mở. Ý mới ghi vào "Để sau".

## 0.2.0: Nhật ký email, thương hiệu PITSTOP (đã phát hành 01/01/2027)

| Việc | Spec | Tình trạng |
|---|---|---|
| Xem lịch sử gửi email, gửi lại thủ công | [05](features/05-email-log.md) | Xong |
| Tên và logo PITSTOP, menu theo Inter-Ship | [04](features/04-system.md) | Xong |

[Ghi chú phát hành](releases/0.2.0.md).

## 0.1.0: Nền (đã phát hành 01/01/2027)

Mục tiêu: có một bản chạy thật trên mạng, đăng nhập và quản lý được tài khoản, mọi thay đổi sau đó đều được kiểm và deploy tự động. **Chưa có chức năng nào của quán.**

Deploy lần đầu dừng giữa chừng, bản chạy thật là [0.1.1](releases/0.1.1.md).

| Thứ tự | Việc | Spec | Tình trạng |
|---|---|---|---|
| 1 | Deploy thử NestJS, Prisma, Argon2 trên Vercel có đọc Neon | [02](features/02-foundation.md) | Xong |
| 2 | Bộ khung API, web, tài liệu, quy tắc, công cụ kiểm tra | [02](features/02-foundation.md) | Xong |
| 3 | CI và deploy tự động | [02](features/02-foundation.md), [ADR-014](decisions/014-staged-deploy.md) | Xong |
| 4 | Đăng nhập, phiên, phân quyền | [01](features/01-accounts.md) | Xong |
| 5 | Gửi email, quản lý tài khoản, quên mật khẩu | [01](features/01-accounts.md) | Xong |
| 6 | Hai ngôn ngữ, nhật ký, lưu tệp, dọn dữ liệu | [04](features/04-system.md) | Xong. Chưa thử kho S3 thật, chưa kiểm việc dọn dữ liệu chạy theo lịch trên Vercel |
| 7 | Test giao diện | [ADR-013](decisions/013-ui-tests.md) | Xong |
| 8 | Hướng dẫn sử dụng, ghi chú phát hành, tài liệu deploy và sự cố | [Hướng dẫn](guide/README.md) | Xong |
| 9 | Chạy thử trọn luồng trên mạng, phát hành | [Các bước](06-DEPLOY.md) | Xong |

## Đề xuất cho phiên bản sau

Bảng giá, [spec 03](features/03-price-list.md), đã code xong, chưa phát hành. Giao diện theo [theme](design/theme.md), áp dụng từ màn hình đầu tiên của 0.1.0.

Sơ đồ quán ([spec 06](features/06-floor-plan.md)) và giữ chỗ ([spec 07](features/07-booking.md)): đã code xong, chưa phát hành.

## Để sau

- Việc cần làm của nhân viên: đã có bản nháp [spec 08](features/08-daily-tasks.md), chưa code. Cần duyệt spec và chốt bốn câu hỏi mở ở mục 11 trước khi làm.
- Thông báo trong ứng dụng, nhập và xuất Excel, PDF ([spec 04](features/04-system.md) mục 7).
- Tự merge PR phát hành khi chủ dự án bình luận LGTM, như Inter-Ship (ADR-014).
- Sao lưu định kỳ và cảnh báo khi lỗi, cần có trước khi lưu dữ liệu thật.

Nghiệp vụ của quán theo mục 5 của [tài liệu sản phẩm](00-PRODUCT.md): cách tính phần vượt giờ, lượt ngồi, tính tiền, doanh thu (ADR-018). Cần chốt câu 3–7 ở mục 10 của tài liệu đó trước khi viết spec.
