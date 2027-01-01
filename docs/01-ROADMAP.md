# Roadmap

Chỉ làm việc thuộc phiên bản đang mở. Ý mới ghi vào "Để sau".

## 0.4.0: Trang chủ (chờ phát hành)

[Ghi chú phát hành](releases/0.4.0.md).

| Việc | Spec | Tình trạng |
|---|---|---|
| Trang chủ: khách cần đón, số liệu hôm nay, giờ đông, 7 ngày tới | [10](features/10-home-page.md) | Xong |
| Sơ đồ trên điện thoại mở sẵn tất cả khu | [06](features/06-floor-plan.md) | Xong |

## 0.3.1: Đường dẫn trang có ở mọi trang (đã phát hành 01/01/2027)

Bản sửa gấp cho 0.3.0. [Ghi chú phát hành](releases/0.3.1.md).

## 0.3.0: Giữ chỗ, sơ đồ quán, bảng giá (đã phát hành 01/01/2027)

| Việc | Spec | Tình trạng |
|---|---|---|
| Bảng giá: combo giờ, đồ bán thêm | [03](features/03-price-list.md) | Xong |
| Sơ đồ quán: xem, tạm ngưng chỗ, chỉnh sửa | [06](features/06-floor-plan.md) | Xong. Chưa có bảng test case, chưa có người mới dùng thử |
| Giữ chỗ: từ tin nhắn hoặc thủ công, chống trùng giờ | [07](features/07-booking.md) | Xong. Chưa có bảng test case, chưa có người mới dùng thử |
| Menu, hình khối, trang đăng nhập mới | [04](features/04-system.md) | Xong |

[Ghi chú phát hành](releases/0.3.0.md).

Sau khi deploy, chủ quán cần nhập bảng giá và nhấn "Dùng sơ đồ mẫu" rồi sửa lại cho đúng quán. Hai phần này ban đầu trống.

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

## Để sau

- Việc cần làm của nhân viên: đã có bản nháp [spec 08](features/08-daily-tasks.md), chưa code. Cần duyệt spec và chốt bốn câu hỏi mở ở mục 11 trước khi làm.
- Thông báo trong ứng dụng, nhập và xuất Excel, PDF ([spec 04](features/04-system.md) mục 7).
- Tự merge PR phát hành khi chủ dự án bình luận LGTM, như Inter-Ship (ADR-014).
- Sao lưu định kỳ và cảnh báo khi lỗi, cần có trước khi lưu dữ liệu thật.

Nghiệp vụ của quán theo mục 5 của [tài liệu sản phẩm](00-PRODUCT.md): cách tính phần vượt giờ, lượt ngồi, tính tiền, doanh thu (ADR-018). Cần chốt câu 3–7 ở mục 10 của tài liệu đó trước khi viết spec.
