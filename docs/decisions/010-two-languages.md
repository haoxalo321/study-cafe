# ADR-010: Tiếng Việt và tiếng Anh ngay từ đầu

- Trạng thái: ACCEPTED (chủ dự án yêu cầu ngày 2027-01-01)
- Ngày: 2027-01-01

## Bối cảnh

ADR-009 chỉ chép cơ chế tệp câu, chưa làm tiếng Anh. Chủ dự án yêu cầu có nhiều ngôn ngữ từ đầu, vì thêm vào sau thì phải sửa lại mọi màn hình.

## Quyết định

- Hai ngôn ngữ: `vi` (gốc, mặc định) và `en`. Áp dụng cho web, lỗi API và email.
- Không đoán ngôn ngữ theo trình duyệt. Người chưa chọn thì thấy tiếng Việt.
- Địa chỉ trang không có mã ngôn ngữ. Lựa chọn nằm ở cookie `locale`. Người đã đăng nhập thì lưu thêm vào tài khoản, để thiết bị khác và email dùng theo.
- Email viết bằng ngôn ngữ của người nhận.
- Câu thiếu bản dịch thì hiển thị câu tiếng Việt. Máy kiểm đủ câu ở cả hai ngôn ngữ (`scripts/check-i18n.mjs`).

Thay dòng "Câu chữ" trong bảng của ADR-009.

## Phương án khác đã xét

- **Mã ngôn ngữ trên địa chỉ (`/en/accounts`):** cần cho trang công khai trên máy tìm kiếm. Ứng dụng này phải đăng nhập mới dùng được.

## Hệ quả

- Câu mới phải viết đủ hai bản trong cùng thay đổi.
- Tên món, ghi chú và dữ liệu do quán nhập không được dịch.
