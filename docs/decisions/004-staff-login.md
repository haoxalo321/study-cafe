# ADR-004: Đăng nhập bằng tài khoản riêng, phiên lưu trong database

- Trạng thái: ACCEPTED (chủ dự án duyệt ngày 2027-01-01). ADR-007 thay phần tên đăng nhập và quên mật khẩu
- Ngày: 2027-01-01

## Bối cảnh

Chỉ chủ quán và vài nhân viên đăng nhập. Nhân viên có thể dùng chung một máy tính bảng ở quầy. Nhân viên nghỉ việc phải mất quyền ngay.

## Quyết định

- Chủ quán tạo tài khoản cho nhân viên. Không có trang tự đăng ký.
- Đăng nhập bằng tên đăng nhập và mật khẩu. Mật khẩu băm bằng Argon2id.
- Phiên là một mã ngẫu nhiên trong cookie `HttpOnly`, `Secure`, `SameSite=Lax`. Database chỉ lưu bản băm của mã. Khóa tài khoản thì xóa mọi phiên của tài khoản đó.
- Quyền kiểm ở máy chủ trong mọi thao tác. Ẩn nút trên giao diện không được coi là phân quyền.
- Giới hạn số lần đăng nhập sai, đếm trong database vì ứng dụng không có tiến trình chạy liên tục (ADR-002).
- Tài khoản chủ quán đầu tiên tạo bằng lệnh chạy một lần, không có mật khẩu mặc định trong code.

## Phương án khác đã xét

- **JWT không lưu phiên:** không thu hồi được ngay khi khóa tài khoản, trừ khi vẫn phải đọc database.
- **Đăng nhập bằng Google:** nhân viên dùng chung máy dễ để lại tài khoản cá nhân, và thêm một dịch vụ phải cấu hình.
- **Dùng chung tài khoản với Inter-Ship:** trái với ADR-001.
- **Thư viện đăng nhập có sẵn:** giảm phần tự viết. Tự viết hay dùng thư viện sẽ so sánh và chốt trong spec đăng nhập, miễn là giữ đúng các điểm ở mục Quyết định.

## Hệ quả

- Mỗi yêu cầu cần đăng nhập thì đọc database một lần.
- Quên mật khẩu: chủ quán đặt lại cho nhân viên. Chủ quán quên thì người quản trị kỹ thuật chạy một lệnh đặt lại. Chưa cần gửi email.
- Nếu tự viết, phần đăng nhập phải có bài test riêng và được soát bảo mật trước khi dùng thật.
