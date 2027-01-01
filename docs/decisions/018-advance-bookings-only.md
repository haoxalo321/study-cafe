# ADR-018: Chỉ quản lý khách giữ chỗ trước

- Trạng thái: ACCEPTED, chủ dự án duyệt ngày 2027-01-01. Thay [ADR-016](016-one-booking-record.md)
- Ngày: 2027-01-01
- Dùng cho: [spec 07](../features/07-booking.md)

## Bối cảnh

ADR-016 dùng một bản ghi cho cả khách giữ trước và khách vãng lai, với giả định nhân viên biết ai ngồi ở đâu. Chủ dự án cho biết quán tự phục vụ, khách tự tìm chỗ, và chốt: tính năng chỉ để nhân viên biết hôm nay ai đặt, mấy giờ, loại bàn gì. Khách bình thường không quản lý.

## Quyết định

- Module `bookings` chỉ lưu lượt giữ trước. Không ghi khách vãng lai, không đếm giờ ngồi.
- Giữ lại từ ADR-016: bảng `bookings` và `booking_seats`, ràng buộc loại trừ chống chồng giờ, trạng thái tính theo giờ bằng hàm dùng chung ở `packages/shared`.
- Bỏ: trạng thái đang dùng, quá giờ, tự động kết thúc, và việc quét lượt mở mỗi ngày.

## Phương án khác đã xét

- **Theo dõi mọi khách bằng thẻ số:** biết được số khách trong quán, nhưng thêm thao tác cho từng khách. Chủ dự án không cần.
- **Chỉ lưu danh sách, không gán số chỗ:** gọn hơn, nhưng không chặn được việc nhận quá số chỗ của một loại.

## Hệ quả

- Hệ thống không biết chỗ nào đang có người ngồi. Màn hình không được dùng chữ "Trống".
- Tính tiền theo giờ và doanh thu ở `docs/00-PRODUCT.md` chưa có dữ liệu để làm. Phần lượt ngồi chuyển sang "Để sau".
