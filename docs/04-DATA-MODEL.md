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
