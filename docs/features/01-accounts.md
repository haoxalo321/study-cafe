# Spec 01: Tài khoản, vai trò và phân quyền

- Phiên bản: 0.1.0
- Trạng thái: APPROVED (chủ dự án duyệt ngày 2027-01-01)
- Quyết định liên quan: ADR-004, ADR-007, ADR-008

## 1. Mục tiêu

Chủ quán tự tạo tài khoản cho nhân viên, mỗi người chỉ làm được việc thuộc vai trò của mình, và ai quên mật khẩu thì tự lấy lại được.

## 2. Phân quyền

| Quyền | Trong code | Chủ quán | Nhân viên |
|---|---|---|---|
| Xem danh sách tài khoản | `ACCOUNT_VIEW` | Có | Không |
| Thêm tài khoản, gửi lại lời mời | `ACCOUNT_CREATE` | Có | Không |
| Sửa họ tên, vai trò | `ACCOUNT_UPDATE` | Có | Không |
| Khóa, mở khóa | `ACCOUNT_LOCK` | Có | Không |

Xem thông tin của mình, đổi mật khẩu của mình và đăng xuất: ai đăng nhập cũng làm được.

## 3. Luật

| Mã | Luật |
|---|---|
| BR-1 | Tài khoản có họ tên, email, vai trò (`OWNER`, `STAFF`) và trạng thái (`INVITED`, `ACTIVE`, `LOCKED`). Email không trùng, không phân biệt chữ hoa, chữ thường |
| BR-2 | Tạo tài khoản thì gửi email có liên kết đặt mật khẩu, dùng một lần trong 72 giờ. Đặt xong thì tài khoản thành `ACTIVE` |
| BR-3 | Gửi lại lời mời làm liên kết cũ hết tác dụng |
| BR-4 | Gửi email lỗi thì tài khoản vẫn được tạo, danh sách hiển thị "Chưa gửi được email" và nút "Gửi lại" |
| BR-5 | Quên mật khẩu: liên kết dùng một lần trong 30 phút, tối đa 3 email mỗi giờ cho một tài khoản |
| BR-6 | Trang quên mật khẩu luôn trả lời cùng một câu, dù email có tài khoản hay không |
| BR-7 | Mật khẩu từ 8 đến 128 ký tự |
| BR-8 | Đổi hoặc đặt lại mật khẩu thì mọi phiên khác bị đăng xuất, chủ tài khoản nhận email báo |
| BR-9 | Sai mật khẩu 5 lần trong 15 phút cho một email thì email đó phải chờ 15 phút. Vẫn lấy lại mật khẩu được |
| BR-10 | Sai email và sai mật khẩu nhận cùng một câu báo lỗi |
| BR-11 | Phiên có hạn 7 ngày. Khóa tài khoản thì mọi phiên của tài khoản đó hết hiệu lực ngay |
| BR-12 | Không tự khóa và không tự đổi vai trò của mình |
| BR-13 | Luôn còn ít nhất một chủ quán đang hoạt động, kể cả khi hai người thao tác cùng lúc |
| BR-14 | Không xóa tài khoản, chỉ khóa |
| BR-15 | Thiếu quyền thì API trả 403. API nào không khai báo quyền thì bị từ chối mặc định |

## 4. Màn hình

- **Đăng nhập**, **Quên mật khẩu**, **Đặt mật khẩu**.
- **Trang chủ:** lời chào và vai trò. Chưa có nội dung nghiệp vụ.
- **Tài khoản** (chủ quán): danh sách có tìm theo tên, email, lọc theo vai trò, trạng thái. Thêm, sửa, khóa, mở khóa, gửi lại lời mời.
- **Tài khoản của tôi:** xem thông tin, đổi mật khẩu, đăng xuất.

Dùng được trên điện thoại và máy tính bảng. Nhân viên không thấy mục "Tài khoản" trên menu.

## 5. API

| Method | Path | Ai gọi |
|---|---|---|
| POST | `auth/login`, `auth/forgot-password`, `auth/set-password` | Không cần đăng nhập |
| POST | `auth/logout`, `auth/change-password` | Đã đăng nhập |
| GET | `auth/me` | Đã đăng nhập |
| POST | `auth/set-password/check` | Không cần đăng nhập, xem liên kết còn dùng được không |
| GET | `accounts/counts` | `ACCOUNT_VIEW` |
| GET, POST | `accounts` | `ACCOUNT_VIEW`, `ACCOUNT_CREATE` |
| PATCH | `accounts/:id` | `ACCOUNT_UPDATE` |
| POST | `accounts/:id/lock`, `accounts/:id/unlock` | `ACCOUNT_LOCK` |
| POST | `accounts/:id/resend-invitation` | `ACCOUNT_CREATE` |

## 6. Dữ liệu

| Bảng | Nội dung | Giữ bao lâu |
|---|---|---|
| `staff_users` | Tài khoản | Mãi |
| `sessions` | Bản băm mã phiên, hạn dùng | Xóa khi hết hạn |
| `password_tokens` | Bản băm mã liên kết, mục đích, hạn dùng | Xóa sau khi dùng hoặc hết hạn |
| `login_attempts` | Lần đăng nhập sai theo email | 1 ngày |
| `email_logs` | Loại thư, người nhận, trạng thái, lỗi | 90 ngày |

Dữ liệu quá hạn được dọn bằng một việc chạy mỗi ngày của Vercel Cron. Mã quá hạn bị từ chối ngay cả khi chưa được dọn.

Thư quên mật khẩu được gửi **sau khi** đã trả lời, khác ADR-008: nếu chờ gửi xong thì thời gian phản hồi cho biết email nào có tài khoản (BR-6). Trên Vercel dùng `waitUntil` để việc gửi không bị dừng giữa chừng.

## 7. Nghiệm thu

- [ ] Chủ quán tạo tài khoản, nhân viên nhận email thật, đặt mật khẩu và đăng nhập được.
- [ ] Liên kết đã dùng hoặc quá hạn thì không dùng được, trang chỉ cách nhận liên kết mới.
- [ ] Nhân viên gọi thẳng API tài khoản thì nhận 403.
- [ ] Khóa tài khoản đang đăng nhập thì thao tác kế tiếp của người đó bị từ chối.
- [ ] Hai chủ quán khóa nhau cùng lúc thì vẫn còn một người hoạt động.
- [ ] Email không có tài khoản và email có tài khoản nhận cùng câu trả lời ở trang quên mật khẩu.
- [ ] Máy chủ gửi thư lỗi thì tài khoản vẫn được tạo và gửi lại được.

## 8. Ngoài phạm vi

Tự đăng ký, đăng nhập bằng Google, đăng nhập 2 lớp, vai trò tự tạo, ảnh đại diện, đổi email.
