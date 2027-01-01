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
| Bảng giá | `price-list` | Trang gồm combo giờ và đồ bán thêm |
| Combo giờ | `TicketType` | Giá, thời gian ngồi, số nước kèm theo |
| Đồ bán thêm | `ExtraItem` | Đồ ăn, đồ uống tính tiền riêng |
| Ngừng bán, Bán lại | `stopSelling`, `resumeSelling` | Bỏ khỏi bảng giá của nhân viên, đưa trở lại |
| Sơ đồ quán | `floor-plan` | Trang và hình vẽ các chỗ ngồi |
| Khu | `Zone` | Nhóm chỗ ngồi, ví dụ phòng yên tĩnh |
| Loại chỗ | `SeatType` | Tên, sức chứa, hình vẽ |
| Chỗ | `Seat` | Đơn vị nhỏ nhất để giữ, có số |
| Chỗ liền kề bên phải | `rightSeat` | Để xếp khách đi cùng ngồi cạnh nhau |
| Tạm ngưng, Mở lại | `pause`, `resume` | Chỗ chưa dùng được một thời gian |
| Ngưng dùng | `retire` | Bỏ chỗ khỏi sơ đồ, không xóa |
| Giữ chỗ, lượt giữ chỗ | `Booking` | Khách giữ trước chỗ trong một khung giờ |
| Đã giữ, Sắp đến, Trễ hẹn | `BOOKED`, `SOON`, `LATE` | Khách chưa đến, tính theo giờ hẹn |
| Đã đến, Vắng mặt, Đã hủy | `ARRIVED`, `NO_SHOW`, `CANCELLED` | Kết quả của lượt giữ |
| Hạn chờ | `heldUntil` | Giữ chỗ cho khách đến lúc nào |
| Loại bàn | `seatRequest` | Nguyên chữ khách yêu cầu, khác với Loại chỗ |
| Tin xác nhận | `BookingMessage` | Tin theo mẫu quán gửi cho khách |
| Ngôn ngữ | `locale` | `vi`, `en` |

Tiếng Anh hiển thị:

| Tiếng Việt | Tiếng Anh |
|---|---|
| Tài khoản | Account |
| Chủ quán, Nhân viên | Owner, Staff |
| Chờ đặt mật khẩu, Đang hoạt động, Đã khóa | Awaiting password, Active, Locked |
| Nhật ký thay đổi, Nhật ký bảo mật, Nhật ký email | Change log, Security log, Email log |
| Đăng nhập, Đăng xuất | Sign in, Sign out |
| Bảng giá, Combo giờ, Đồ bán thêm | Price list, Hourly combos, Extras |
| Đang bán, Ngừng bán | On sale, Discontinued |
| Ngừng bán, Bán lại (nút) | Stop selling, Sell again |
| Sơ đồ quán, Khu, Loại chỗ, Chỗ | Floor plan, Zone, Seat type, Seat |
| Giữ chỗ | Bookings (menu), Book a seat (nút) |
| Đã giữ, Sắp đến, Trễ hẹn | Booked, Arriving soon, Late |
| Đã đến, Vắng mặt, Đã hủy | Arrived, No-show, Cancelled |
| Loại bàn, Tin xác nhận | Table type, Confirmation message |
