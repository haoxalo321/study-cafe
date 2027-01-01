# 2027-01-01: Bảng giá

- Spec: [03](../features/03-price-list.md), [ADR-015](../decisions/015-price-list-module.md)
- Đã xong: API và màn hình Bảng giá gồm combo giờ, đồ bán thêm. Thêm, sửa, ngừng bán, bán lại. Lịch sử giá xem ở nhật ký thay đổi. Đồ bán thêm dài hơn 20 món thì có ô tìm không dấu.
- Đã bỏ: quản lý từng món nước, nhóm món, báo hết món. Quán tự phục vụ nên không cần.
- Kiểm: 34 unit test, 70 test API, 38 test giao diện, `pnpm lint`, `pnpm typecheck` đều qua. Xem tay ở 375, 1024, 1440px và thử mở menu, sửa, đóng hộp thoại bằng bàn phím.
- Soát 8 tiêu chí (luật ở PR `chore/quality-gate`): gom hai repository trùng nhau thành một, đặt tên cho số mặc định của form, sửa con trỏ ở ô giá bị nhảy khi gõ nhanh. Hai controller giữ riêng vì đường dẫn và schema nằm trong decorator.
- Hiệu năng: đo trên bản build, CPU giảm 4 lần. Lật trang khoảng 40 ms, gõ tìm dưới 20 ms mỗi phím, 1.000 món bằng 30 món. Chưa đo API với 1.000 dòng trong database.
- **Vướng:** danh sách tài khoản xếp tên theo mã ký tự của database nên tên có dấu đứng sai chỗ. Chưa sửa vì ngoài phạm vi.
- **Vướng:** bản chạy thật chưa có bảng giá. Chủ quán phải tự nhập 2 combo và 9 món sau khi phát hành.
- Bước tiếp theo: spec chỗ ngồi và lượt ngồi, cần chốt câu 2–7 ở mục 10 của tài liệu sản phẩm.
