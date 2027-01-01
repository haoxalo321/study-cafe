# Roadmap

Chỉ làm việc thuộc phiên bản đang mở. Ý mới ghi vào "Để sau".

## 0.1.0: Nền (đang mở)

Mục tiêu: có một bản chạy thật trên mạng, đăng nhập và quản lý được tài khoản, mọi thay đổi sau đó đều được kiểm và deploy tự động. **Chưa có chức năng nào của quán.**

| Thứ tự | Việc | Spec |
|---|---|---|
| 1 | Deploy thử NestJS, Prisma, Argon2 trên Vercel có đọc Neon | [02](features/02-foundation.md) |
| 2 | Bộ khung, quy tắc và công cụ kiểm tra | [02](features/02-foundation.md) |
| 3 | CI và deploy tự động | [02](features/02-foundation.md) |
| 4 | Đăng nhập, phiên, phân quyền | [01](features/01-accounts.md) |
| 5 | Gửi email, quản lý tài khoản, quên mật khẩu | [01](features/01-accounts.md) |
| 6 | Chạy thử trọn luồng, phát hành | Cả hai |

## Để sau

Nghiệp vụ của quán theo mục 5 của [tài liệu sản phẩm](00-PRODUCT.md): chỗ ngồi, bảng giá, lượt ngồi, tính tiền, doanh thu. Cần chốt câu 2–7 ở mục 10 của tài liệu đó trước khi viết spec.
