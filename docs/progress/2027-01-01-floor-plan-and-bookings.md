# 2027-01-01: Sơ đồ quán và giữ chỗ

- Spec: [06](../features/06-floor-plan.md), [07](../features/07-booking.md), [ADR-017](../decisions/017-drawn-floor-plan.md), [ADR-018](../decisions/018-advance-bookings-only.md)
- Đã xong: trang Sơ đồ quán (xem, tạm ngưng, chủ quán chỉnh sửa). Trang Giữ chỗ thay Trang chủ, gồm danh sách trong ngày, sơ đồ, nhập từ tin nhắn, nhập thủ công, sửa, đổi chỗ, đã đến, vắng mặt, hủy, hoàn tác, sao chép tin.
- Chống trùng chỗ ở ba lớp: sơ đồ làm mờ chỗ đã giữ, API khóa và kiểm lại, database từ chối bằng ràng buộc loại trừ. Lượt nào cũng tự hết giữ theo giờ, không cần việc chạy nền.
- Kiểm: 212 unit test, 113 test API, 63 test giao diện, `pnpm lint`, `pnpm typecheck` đều qua. 10.000 thao tác ngẫu nhiên từ hai máy không lần nào chồng giờ. Xem tay ở 375, 820, 1280, 1440px.
- Danh sách ngày đông khách: mỗi lượt một hàng chia cột, nhóm đã xong gập sẵn. 60 lượt còn 3–4 màn hình, trước là 10. Đánh dấu đã đến có hỏi lại và hoàn tác được.
- Đọc tin: giờ viết sai không còn bị bỏ qua làm lệch giờ bắt đầu, kết thúc. Hiểu "8h tối", "2h chiều". Dòng viết nhầm có gợi ý sửa.
- Rời trang khi đang nhập dở: hộp thoại của ứng dụng thay hộp của trình duyệt (Intern `main` cũng đang dùng hộp của trình duyệt). Màn hình thêm, sửa nằm trên địa chỉ trang, có đường dẫn và nút Quay lại.
- Nhấn vào một lượt để xem chi tiết: tiền còn lại, giờ giữ chỗ đến, lúc lưu, lúc hủy. Làm được mọi việc của lượt ngay trong hộp.
- Soát 8 tiêu chí: gom ô nhập tiền, hộp hỏi bỏ thay đổi, hằng số thời gian về chỗ dùng chung. Trạng thái và cách đọc tin chỉ viết một lần cho web và API. Trang để không 5 phút thì ngừng hỏi máy chủ để database trên Neon được ngủ.
- **Vướng:** chưa có bảng test case theo skill `test-spec` và chưa có người mới dùng thử cho spec 06, 07, nên hai spec còn `APPROVED`.
- **Vướng:** số chỗ từng khu, hạn chờ, giờ mở cửa đang theo giả định ở mục Câu hỏi mở của hai spec.
- Bước tiếp theo: phát hành cùng Bảng giá, menu mới và trang đăng nhập.
