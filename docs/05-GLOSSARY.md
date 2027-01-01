# Thuật ngữ

Một khái niệm một từ, trên màn hình và trong code. Thêm khái niệm mới thì thêm vào đây trước.

## Đã có trong code

| Trên màn hình | Trong code | Nghĩa |
|---|---|---|
| Tài khoản | `StaffUser` (bảng), `Account` (entity) | Người đăng nhập được vào hệ thống |
| Chủ quán | `OWNER` | Có mọi quyền |
| Nhân viên | `STAFF` | Làm việc tại quầy |
| Quyền | `Permission` | Một việc được phép làm, API kiểm theo quyền |
| Đã mời | `INVITED` | Chưa đặt mật khẩu |
| Đang hoạt động | `ACTIVE` | Đăng nhập được |
| Đã khóa | `LOCKED` | Không đăng nhập được |
| Phiên đăng nhập | `Session` | Một lần đăng nhập trên một trình duyệt |
| Nhật ký thay đổi | `AuditLog` | Ai đã thêm, sửa, xóa gì |
| Nhật ký bảo mật | `SecurityEvent` | Đăng nhập, đổi mật khẩu |
| Nhật ký email | `EmailLog` | Từng lần gửi email và kết quả |
| Đã gửi, Không gửi được | `SENT`, `FAILED` | Kết quả một lần gửi email |
| Lời mời | `PasswordToken` mục đích `INVITATION` | Email có liên kết đặt mật khẩu lần đầu |
| Ngôn ngữ | `locale` | `vi`, `en` |

Tiếng Anh hiển thị:

| Tiếng Việt | Tiếng Anh |
|---|---|
| Tài khoản | Account |
| Chủ quán, Nhân viên | Owner, Staff |
| Chờ đặt mật khẩu, Đang hoạt động, Đã khóa | Awaiting password, Active, Locked |
| Nhật ký thay đổi, Nhật ký bảo mật, Nhật ký email | Change log, Security log, Email log |
| Đăng nhập, Đăng xuất | Sign in, Sign out |

## Dự kiến, spec chưa duyệt

| Trên màn hình | Trong code | Spec |
|---|---|---|
| Nhóm món | `MenuCategory` | 03 |
| Món | `MenuItem` | 03 |
| Combo giờ | `TicketType` | 03 |
| Hết món | `soldOut` | 03 |
| Ngừng bán | `stopSelling` | 03 |
