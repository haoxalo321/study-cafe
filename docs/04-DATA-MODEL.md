# Mô hình dữ liệu

Mô tả các bảng **đang có** trong `apps/api/prisma/schema.prisma`. Máy kiểm đủ bảng, cột, enum (`doc-model`). Quy tắc thiết kế: `.claude/rules/database.md`. Thời gian giữ và việc dọn mỗi ngày: `apps/api/src/core/database/data-retention.ts`. Bảng dự kiến nằm trong spec của tính năng đó.

## Enum

| Enum | Giá trị |
|---|---|
| `Role` | `OWNER` chủ quán, `STAFF` nhân viên |
| `AccountStatus` | `INVITED` đã mời, chưa đặt mật khẩu. `ACTIVE` đang hoạt động. `LOCKED` đã khóa |
| `PasswordTokenPurpose` | `INVITATION` lời mời, `RESET` quên mật khẩu |
| `EmailKind` | `INVITATION`, `PASSWORD_RESET`, `PASSWORD_CHANGED` |
| `EmailStatus` | `SENT` đã gửi, `FAILED` không gửi được |
| `AuditAction` | `CREATED`, `UPDATED`, `DELETED` |
| `SecurityEventType` | `LOGIN_SUCCEEDED`, `LOGIN_FAILED`, `PASSWORD_CHANGED`, `PASSWORD_CHANGE_FAILED`, `PASSWORD_SET_BY_LINK` |
| `LoginFailureReason` | `WRONG_PASSWORD`, `ACCOUNT_LOCKED`, `UNKNOWN_EMAIL` |
| `BookingClosing` | Lượt giữ chỗ kết thúc khi khách chưa đến: `NO_SHOW` vắng mặt, `CANCELLED` đã hủy |
| `SeatShape` | Hình vẽ trên sơ đồ: `CHAIR` ghế, `STOOL` ghế quầy, `FLOOR_TABLE` bàn bệt |

## `StaffUser` (`staff_users`): tài khoản

Không xóa, chỉ khóa (spec 01 BR-14). Có ghi nhật ký thay đổi.

| Cột | Nghĩa |
|---|---|
| `id` | UUID phiên bản 7 |
| `fullName` | Họ tên |
| `email` | Không trùng, luôn là chữ thường. Có `CHECK` ở database |
| `role` | Vai trò |
| `status` | Trạng thái |
| `passwordHash` | Argon2id. Trống = chưa đặt mật khẩu. `CHECK`: tài khoản `ACTIVE` phải có |
| `locale` | Ngôn ngữ đã chọn: `vi`, `en`. Trống = chưa chọn |
| `createdAt`, `updatedAt` | Lúc tạo, lúc sửa |

## `Session` (`sessions`): phiên đăng nhập

Xóa khi đăng xuất. Phiên hết hạn hoặc của tài khoản bị khóa thì bị từ chối ngay. Dòng quá hạn được dọn mỗi ngày.

| Cột | Nghĩa |
|---|---|
| `id` | UUID phiên bản 7 |
| `userId` | Tài khoản. Xóa tài khoản thì xóa phiên |
| `tokenHash` | SHA-256 của mã trong cookie, không trùng |
| `expiresAt` | Hết hạn sau 7 ngày |
| `createdAt` | Lúc đăng nhập |

## `LoginAttempt` (`login_attempts`): lần đăng nhập chưa thành công

Giữ 1 ngày. Đăng nhập được thì xóa các dòng của email đó.

| Cột | Nghĩa |
|---|---|
| `id` | UUID phiên bản 7 |
| `email` | Email đã nhập, có thể không thuộc tài khoản nào |
| `createdAt` | Lúc thử |

## `PasswordToken` (`password_tokens`): liên kết đặt mật khẩu

Xóa khi đã dùng, dọn 1 ngày sau khi hết hạn.

| Cột | Nghĩa |
|---|---|
| `id` | UUID phiên bản 7 |
| `userId` | Tài khoản. Xóa tài khoản thì xóa mã |
| `purpose` | Lời mời hay quên mật khẩu |
| `tokenHash` | SHA-256 của mã trong liên kết, không trùng |
| `expiresAt` | Lời mời 72 giờ, quên mật khẩu 30 phút |
| `createdAt` | Lúc gửi. Dùng để giới hạn số thư mỗi giờ |

## `EmailLog` (`email_logs`): kết quả gửi email

Giữ 90 ngày. Không có nội dung và liên kết.

| Cột | Nghĩa |
|---|---|
| `id` | UUID phiên bản 7 |
| `userId` | Người nhận |
| `kind` | Loại thư |
| `status` | Gửi được hay không |
| `error` | Vì sao không gửi được |
| `createdAt` | Lúc gửi |

## `AuditLog` (`audit_logs`): nhật ký thay đổi

Trigger `audit` ghi, code không ghi (ADR-011). Giữ 24 tháng. Trigger `append_only` không cho sửa, không cho xóa dòng mới hơn 12 tháng.

| Cột | Nghĩa |
|---|---|
| `id` | UUID phiên bản 7, database tạo bằng `uuid_v7()` |
| `action` | Thêm, sửa, xóa |
| `entity` | Tên bảng |
| `recordId` | Bản ghi đã đổi. Không có khóa ngoại vì trỏ đến nhiều bảng |
| `label` | Tên bản ghi, chép lúc ghi |
| `actorId` | Người làm. Trống = hệ thống |
| `actorRole` | Vai trò của người làm, chép lúc ghi |
| `requestId` | Mã yêu cầu, để tìm trong log |
| `changes` | `{"cột": [cũ, mới]}`. `[]` = đã đổi, không giữ giá trị |
| `createdAt` | Lúc đổi |

## `TicketType` (`ticket_types`): combo giờ

Không xóa, chỉ ngừng bán (spec 03 BR-4). Có ghi nhật ký thay đổi.

| Cột | Nghĩa |
|---|---|
| `id` | UUID phiên bản 7 |
| `name` | Tên. Không trùng, không phân biệt chữ hoa |
| `description` | Mô tả, ví dụ các loại nước được chọn |
| `price` | Giá, đồng |
| `durationMinutes` | Thời gian ngồi, phút |
| `drinkCount` | Số nước kèm theo |
| `stoppedAt` | Lúc ngừng bán. Trống = đang bán |
| `createdAt`, `updatedAt` | Lúc tạo, lúc sửa |

## `ExtraItem` (`extra_items`): đồ bán thêm

Không xóa, chỉ ngừng bán. Có ghi nhật ký thay đổi.

| Cột | Nghĩa |
|---|---|
| `id` | UUID phiên bản 7 |
| `name` | Tên. Không trùng, không phân biệt chữ hoa |
| `price` | Giá, đồng |
| `stoppedAt` | Lúc ngừng bán. Trống = đang bán |
| `createdAt`, `updatedAt` | Lúc tạo, lúc sửa |

## `Zone` (`zones`): khu

Có ghi nhật ký thay đổi. Thứ tự khu tính theo số chỗ nhỏ nhất, khung nhìn khi phóng to tính theo vị trí các chỗ, nên không lưu.

| Cột | Nghĩa |
|---|---|
| `id` | UUID phiên bản 7 |
| `name` | Tên. Không trùng, không phân biệt chữ hoa |
| `labelX`, `labelY` | Vị trí tên khu trên khung vẽ 1600 × 960 |
| `createdAt`, `updatedAt` | Lúc tạo, lúc sửa |

## `SeatType` (`seat_types`): loại chỗ

Có ghi nhật ký thay đổi.

| Cột | Nghĩa |
|---|---|
| `id` | UUID phiên bản 7 |
| `name` | Tên. Không trùng, không phân biệt chữ hoa |
| `capacity` | Sức chứa, 1–10 người |
| `shape` | Hình vẽ trên sơ đồ |
| `createdAt`, `updatedAt` | Lúc tạo, lúc sửa |

## `Seat` (`seats`): chỗ ngồi

Không xóa, chỉ ngưng dùng (spec 06 BR-4). Có ghi nhật ký thay đổi, tên trong nhật ký là số chỗ.

| Cột | Nghĩa |
|---|---|
| `id` | UUID phiên bản 7 |
| `number` | Số chỗ 1–999, không trùng, kể cả với chỗ đã ngưng dùng. Kiểm khi kết thúc transaction, nên hai chỗ đổi số cho nhau được |
| `zoneId`, `seatTypeId` | Khu, loại chỗ |
| `rightSeatId` | Chỗ liền kề bên phải theo hướng người ngồi. Mỗi chỗ chỉ ở bên phải một chỗ |
| `x`, `y` | Vị trí trên khung vẽ 1600 × 960 |
| `rotation` | Góc quay, độ. 0 là bàn ở phía trên |
| `pausedAt`, `pauseReason` | Tạm ngưng từ lúc nào, vì sao. Cùng có hoặc cùng trống |
| `retiredAt` | Ngưng dùng từ lúc nào. Trống = đang dùng |
| `createdAt`, `updatedAt` | Lúc tạo, lúc sửa |

## `Booking` (`bookings`): lượt giữ chỗ

Chỉ lưu các mốc đã xảy ra. Trạng thái (sắp đến, trễ hẹn, vắng mặt) tính theo giờ khi đọc (spec 07 mục 3). Có ghi nhật ký thay đổi, tên trong nhật ký là giờ bắt đầu, không có tên khách.

| Cột | Nghĩa |
|---|---|
| `id` | UUID phiên bản 7 |
| `guestName` | Tên khách. Xóa trắng sau 90 ngày |
| `guestCount` | Số khách |
| `seatRequest`, `note` | Loại bàn, ghi chú, nguyên chữ khách yêu cầu. Ghi chú xóa trắng sau 90 ngày |
| `startsAt`, `endsAt` | Khung giờ giữ chỗ |
| `ticketTypeId`, `ticketName` | Combo, và tên combo chép lúc lưu |
| `total`, `deposit` | Tổng tiền, tiền cọc, đồng |
| `arrivedAt` | Lúc nhân viên đánh dấu khách đã đến |
| `closedAt`, `closing` | Lúc kết thúc và cách kết thúc. Cùng có hoặc cùng trống |
| `cancelReason` | Lý do hủy. Xóa trắng sau 90 ngày |
| `holding` | Còn giữ chỗ, luôn bằng `closedAt` trống (CHECK). Có cột này để `booking_seats` tham chiếu được |
| `createdAt`, `updatedAt` | Lúc tạo, lúc sửa |

## `BookingSeat` (`booking_seats`): chỗ của một lượt

Khóa chính: `bookingId` và `seatId`. Không ghi nhật ký riêng.

| Cột | Nghĩa |
|---|---|
| `bookingId`, `seatId` | Lượt giữ chỗ, chỗ ngồi |
| `startsAt`, `endsAt`, `holding` | Chép từ lượt giữ, database giữ khớp bằng khóa ngoại nhiều cột. Dùng cho ràng buộc `booking_seats_no_overlap`: một chỗ không có hai lượt còn giữ chồng giờ |

## `SecurityEvent` (`security_events`): nhật ký bảo mật

Giữ 180 ngày.

| Cột | Nghĩa |
|---|---|
| `id` | UUID phiên bản 7 |
| `type` | Sự kiện |
| `userId` | Tài khoản. Trống = email không có tài khoản |
| `reason` | Vì sao đăng nhập không thành công |
| `count` | Số lần giống nhau đã gộp |
| `groupKey` | Khóa gộp trong 10 phút, không trùng |
| `requestId` | Mã yêu cầu |
| `createdAt`, `lastAt` | Lần đầu, lần gần nhất |

## `IdempotencyKey` (`idempotency_keys`): chống tạo trùng

Giữ 1 ngày. Khóa chính: `userId` và `key`.

| Cột | Nghĩa |
|---|---|
| `userId` | Người gửi |
| `key` | Mã trình duyệt tạo cho mỗi lần gửi |
| `route` | Endpoint |
| `requestHash` | Bản băm nội dung, để phát hiện dùng lại mã cho nội dung khác |
| `response` | Câu trả lời lần đầu |
| `createdAt` | Lúc gửi |
