# Khảo sát: việc cần làm của nhân viên

- Ngày: 2027-01-01
- Dùng cho: [spec 08](../features/08-daily-tasks.md), [ADR-019](../decisions/019-daily-tasks.md)

## 1. Phần mềm giao việc cho cửa hàng

| Phần mềm | Ghi nhận được |
|---|---|
| [Homebase](https://joinhomebase.com/blog/restaurant-task-management-app) | Giao việc cho người, vai trò hoặc bộ phận. Lặp lại theo lịch. Xem được ai hoàn thành và lúc nào. Nhân viên ghi chú được vào việc |
| [Connecteam](https://joinhomebase.com/blog/restaurant-task-management-app) | Giao việc theo người, vai trò, bộ phận. Danh sách kiểm tra có chụp ảnh. Theo bài của Homebase |
| [Jolt](https://joinhomebase.com/blog/restaurant-task-management-app) | Theo dõi hoàn thành theo từng nhân viên. Theo bài của Homebase |
| [7shifts](https://7shifts.com/task-management-ppc) | Việc gắn với ca, có báo cáo hoàn thành. Trang hướng dẫn từ chối đọc tự động, chỉ xem được đoạn trích khi tìm kiếm |

Bài của Homebase là bài quảng cáo so sánh, nên phần nói về Connecteam và Jolt chỉ để tham khảo. Chưa tìm được tài liệu tính năng của Base, MISA AMIS, iPOS về danh sách việc theo ca.

## 2. Công việc thường có ở quán cà phê

Theo [Sapo](https://www.sapo.vn/blog/nhan-vien-phuc-vu-quan-cafe), danh sách nên chia theo đầu ca, trong ca, cuối ca, và nhân viên xác nhận sau mỗi ca:

| Lúc | Việc |
|---|---|
| Đầu ca | Kiểm tra bàn ghế, nhà vệ sinh, dụng cụ, nguyên liệu. Nhận tiền đầu ca |
| Trong ca | Dọn ly và bàn khi khách về, giữ sạch khu vực |
| Cuối ca | Lau dọn, đổ rác, rửa dụng cụ, kiểm kê, bàn giao, đếm tiền, tắt thiết bị, khóa cửa |

Việc ghi món và phục vụ tại bàn không áp dụng, vì quán tự phục vụ.

## 3. Rút ra

| Học theo | Lý do |
|---|---|
| Việc lặp lại theo lịch (Homebase) | Phần lớn việc ở quán giống nhau mỗi ngày, không ai phải nhập lại |
| Ghi ai làm, lúc nào (Homebase, Jolt, Sapo) | Chủ quán biết việc đã làm mà không phải hỏi |
| Thêm được việc lẻ | Bàn giao giữa hai ca: đèn hỏng, hết giấy |

| Chưa học theo | Lý do |
|---|---|
| Gắn việc với ca, giao cho từng người | Hệ thống chưa có lịch làm việc nên không biết ai đang trong ca |
| Bắt buộc chụp ảnh | Thêm thao tác cho từng việc, tốn chỗ lưu. Cần thì làm sau |
| Nhiều danh sách, nhiều dạng câu hỏi | Quán một chi nhánh, khoảng chục việc mỗi ngày |

## 4. Điểm riêng của quán

- Quán đóng cửa lúc 24:00, việc dọn dẹp cuối ngày làm **sau nửa đêm**. Đổi ngày đúng 0:00 thì việc đóng quán bị tính sang hôm sau.
- Chủ dự án từng nhấn nhầm "Đã đến" và không thấy cách quay lại. Đánh dấu hoàn thành phải hoàn tác được ngay.
