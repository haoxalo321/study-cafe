# ADR-011: Ghi nhật ký thay đổi bằng trigger của database

- Trạng thái: ACCEPTED (chủ dự án yêu cầu ngày 2027-01-01)
- Ngày: 2027-01-01

## Bối cảnh

Quán cần biết ai đã sửa giá, khóa tài khoản, hủy hóa đơn. Ghi từ code thì chỗ nào quên gọi là mất dấu. Inter-Ship đã chạy ổn cách ghi bằng trigger.

## Quyết định

- Trigger `audit` ghi vào `audit_logs`, cùng transaction với thay đổi. Bật cho một bảng bằng `SELECT enable_audit('tên_bảng')` trong migration.
- Người thao tác và mã yêu cầu được gắn khi `TransactionPort.run` mở transaction. Ghi ngoài transaction đó thì nhật ký hiển thị "Hệ thống".
- Mặc định **không giữ giá trị** của cột chữ, chỉ ghi là đã đổi. Giữ giá trị của số, ngày, trạng thái và cột tên. Cột mật khẩu và ngôn ngữ không được ghi.
- Database không cho sửa nhật ký, không cho xóa dòng mới hơn 12 tháng.

## Phương án khác đã xét

- **Ghi trong từng command:** dễ quên, và không thấy thay đổi do SQL chạy tay.
- **Lưu nguyên bản ghi trước và sau:** giữ thừa dữ liệu cá nhân.

## Hệ quả

- Lệnh ghi vào bảng có nhật ký phải đi qua `TransactionPort.run`.
- Thêm cột thì gọi lại `enable_audit` và thêm tên cột vào tệp câu `audit-log.json`. Test e2e kiểm việc này.
