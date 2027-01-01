# ADR-015: Module bảng giá, lịch sử giá đọc từ nhật ký thay đổi

- Trạng thái: ACCEPTED (theo [spec 03](../features/03-price-list.md) bản rút gọn, chủ dự án duyệt ngày 2027-01-01)
- Ngày: 2027-01-01

## Bối cảnh

Quán tự phục vụ: khách tự lấy nước kèm combo. Hệ thống chỉ cần biết những gì làm thay đổi số tiền khách phải trả. Tài liệu sản phẩm yêu cầu ghi lại ai đổi giá và lúc nào.

## Quyết định

- Thêm module API `price-list` với hai bảng độc lập: `ticket_types` (combo giờ) và `extra_items` (đồ bán thêm).
- Không có bảng lịch sử giá. Giá cũ, giá mới, người đổi và thời điểm nằm ở `audit_logs` do trigger ghi (ADR-011).
- Lượt ngồi và phiếu tính tiền sau này **chép** giá tại lúc dùng, không đọc lại từ nhật ký.
- API trả đủ danh sách một lần. Sắp xếp theo tên làm ở API, vì database so chữ theo mã ký tự nên đặt "Bánh" sau "Bento".

## Phương án khác đã xét

- **Một bảng chung có cột loại:** thời gian ngồi và số nước kèm theo chỉ có nghĩa với combo giờ, nên phải để trống ở đồ bán thêm và database không bắt buộc được.
- **Quản lý từng món nước, nhóm món, báo hết món:** đã làm thử rồi bỏ. Quán tự phục vụ không dùng đến, nhân viên phải cập nhật thêm mà tiền không đổi.
- **Phân trang và tìm kiếm ở API:** với vài trăm mục thì không nhanh hơn đáng kể, mà mỗi lần gõ phải gọi API và chờ mạng. Trình duyệt đã có đủ danh sách nên lọc ngay tại chỗ.
- **Bảng lịch sử giá riêng:** trùng dữ liệu với nhật ký thay đổi.

## Hệ quả

- Nhật ký thay đổi giữ 24 tháng nên lịch sử giá cũng chỉ có 24 tháng.
- Danh sách dài khoảng 1.000 mục trở lên (ước tính 140 KB chưa nén mỗi lần mở trang) thì phải chuyển sang phân trang và sắp xếp ở database bằng collation tiếng Việt.
