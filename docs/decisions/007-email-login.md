# ADR-007: Đăng nhập bằng email, đặt mật khẩu qua liên kết

- Trạng thái: ACCEPTED (chủ dự án duyệt ngày 2027-01-01). Thay phần tên đăng nhập và quên mật khẩu của ADR-004
- Ngày: 2027-01-01

## Bối cảnh

ADR-004 chọn tên đăng nhập và không gửi email. Bản phát hành đầu cần gửi được email, nên lý do đó không còn.

## Quyết định

- Đăng nhập bằng email và mật khẩu. Email không phân biệt chữ hoa, chữ thường.
- Chủ quán tạo tài khoản, người nhận tự đặt mật khẩu qua liên kết trong email. Không ai thấy mật khẩu của người khác.
- Quên mật khẩu thì tự lấy lại qua email.
- Mã trong liên kết là chuỗi ngẫu nhiên, dùng một lần, có hạn. Database chỉ lưu bản băm.
- Mỗi vai trò ứng với một danh sách quyền cố định trong code. Máy chủ kiểm **quyền**, không so tên vai trò ở từng chỗ.
- Các điểm còn lại của ADR-004 giữ nguyên: phiên lưu trong database, Argon2id, không có trang tự đăng ký.

## Phương án khác đã xét

- **Vai trò tự tạo, quyền chỉnh trên giao diện:** linh hoạt, nhưng chỉ có hai vai trò và chưa có nhu cầu.
- **Hiện mật khẩu tạm cho chủ quán:** dùng được khi email lỗi, nhưng mật khẩu đi qua tay người khác.

## Hệ quả

- Nhân viên phải có email. Email lỗi thì người mới chưa vào được, nên cần trạng thái gửi và nút gửi lại.
