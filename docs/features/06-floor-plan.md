# Spec 06: Sơ đồ quán

- Phiên bản: 0.3.0, cùng [spec 07](07-booking.md)
- Trạng thái: APPROVED, chủ dự án duyệt ngày 2027-01-01 với các giả định ở mục Câu hỏi mở
- Khảo sát: [floor-plan-and-booking](../research/floor-plan-and-booking.md). Quyết định: [ADR-017](../decisions/017-drawn-floor-plan.md)
- Bản vẽ thử: [sơ đồ](../design/floor-plan.svg), [màn hình](../design/floor-plan-screen.png). Màn hình vẽ theo bản cũ, còn các trạng thái đang dùng và quá giờ nay đã bỏ

## 1. Mục tiêu

Một sơ đồ giống quán thật, nhìn vào biết chỗ nào được giữ trước. Sơ đồ không cho biết chỗ nào đang có người ngồi. Mọi tính năng cần chọn hoặc xem chỗ ngồi đều dùng lại sơ đồ này.

## 2. Phân quyền

| Quyền | Trong code | Chủ quán | Nhân viên |
|---|---|---|---|
| Xem sơ đồ | `SEAT_VIEW` | Có | Có |
| Tạm ngưng, mở lại một chỗ | `SEAT_PAUSE` | Có | Có |
| Thêm, sửa, di chuyển, ngưng dùng chỗ | `SEAT_UPDATE` | Có | Không |

## 3. Luật

| Mã | Luật |
|---|---|
| BR-1 | Đơn vị nhỏ nhất là **chỗ**. Một chỗ có số, khu, loại, vị trí và hướng quay |
| BR-2 | Số chỗ là số nguyên 1–999, không trùng, kể cả với chỗ đã ngưng dùng |
| BR-3 | Loại chỗ có tên và sức chứa 1–10 người. Ví dụ ghế 1 người, bàn bệt 4 người |
| BR-4 | Không xóa chỗ, chỉ ngưng dùng. Chỗ ngưng dùng không hiển thị trên sơ đồ |
| BR-5 | Chỗ tạm ngưng (hỏng đèn, đang dọn) vẫn hiển thị, không giữ chỗ được. Bắt buộc ghi lý do |
| BR-6 | Chỗ còn lượt giữ chưa qua thì không tạm ngưng, không ngưng dùng được. Hệ thống báo còn bao nhiêu lượt phải đổi chỗ trước |
| BR-7 | Trạng thái luôn có màu **và** biểu tượng hoặc chữ. Trình đọc màn hình đọc đủ: số, loại, khu, trạng thái, giờ |
| BR-8 | Mọi thay đổi ở chỗ ngồi được ghi vào Nhật ký thay đổi |
| BR-9 | Hai chỗ ở cạnh nhau trên cùng một cạnh bàn thì đánh dấu là liền kề, để giữ chỗ cho khách đi cùng nhau |

## 4. Sơ đồ dùng lại được

Sơ đồ gồm ba lớp, không lớp nào biết đến việc giữ chỗ.

| Lớp | Nội dung | Nguồn |
|---|---|---|
| Nền | Tường, cửa, bàn, quầy, cây, bể cá, ánh đèn | Một tệp trong code |
| Chỗ ngồi | 60 chỗ, vị trí, hướng | Database, chủ quán tự sửa |
| Trạng thái | Màu, biểu tượng, giờ giữ | Tính năng đang dùng sơ đồ truyền vào |

Tính năng sau này chỉ thay lớp trạng thái: doanh thu theo chỗ, chỗ cần dọn, khách tự chọn chỗ bằng mã QR.

## 5. Màn hình

Sơ đồ hiển thị ở hai nơi: trang **Giữ chỗ** ([spec 07](07-booking.md), dùng hằng ngày) và trang **Sơ đồ quán** (xem và chỉnh sửa chỗ ngồi).

| Phần | Nội dung |
|---|---|
| Chú thích | Các trạng thái kèm số lượng, nhấn để chỉ làm nổi loại đó |
| Chọn khu | "Tất cả" và từng khu. Chọn khu thì phóng to khu đó |
| Sơ đồ | Nhấn một chỗ để xem và thao tác |
| Dạng danh sách | Thẻ thứ hai, cùng dữ liệu, dạng bảng lọc được theo khu |
| Nút "Chỉnh sửa sơ đồ", chỉ chủ quán | Kéo chỗ hoặc dùng phím mũi tên, thêm chỗ, đổi số, loại, khu. Có "Lưu" và "Bỏ thay đổi". Khu và loại chỗ thì lưu ngay khi thêm hoặc sửa. Chỗ đã ngưng dùng thì dùng lại được |

- Vùng nhấn của mỗi chỗ rộng hơn hình vẽ. Khi phóng to một khu, vùng nhấn tối thiểu 44px.
- Khi kéo, chỗ tự thẳng hàng với chỗ gần đó. Phím mũi tên dời 10 đơn vị, giữ Shift thì 1 đơn vị. Tên khu cũng dời được.
- Chỗ được chọn ở nơi khác mà nằm ngoài phần đang xem thì sơ đồ chuyển khu hoặc cuộn đến chỗ đó.
- Mọi cỡ màn hình đều mở sẵn "Tất cả khu", để không bỏ sót lượt giữ ở khu khác. Dưới 768px sơ đồ không thu nhỏ hết vào màn hình mà cuộn ngang được, số chỗ vẫn đọc được. Chọn khu để phóng to, nhấn một loại ở chú thích thì sơ đồ cuộn đến các chỗ thuộc loại đó.
- Bàn phím: Tab vào sơ đồ, phím mũi tên sang chỗ gần nhất theo hướng đó, Enter để mở.
- Lần đầu chưa có chỗ nào: chủ quán thấy "Chưa có chỗ ngồi nào." và nút "Dùng sơ đồ mẫu", tạo 60 chỗ như bản vẽ rồi tự sửa.
- Tắt mọi chuyển động khi người dùng bật giảm chuyển động.

### Câu chữ

| Chỗ dùng | Tiếng Việt | Tiếng Anh |
|---|---|---|
| Menu, tiêu đề trang | Sơ đồ quán | Floor plan |
| Nút | Chỉnh sửa sơ đồ | Edit floor plan |
| Nút | Tạm ngưng chỗ {số}, Mở lại chỗ {số} | Pause seat {số}, Reopen seat {số} |
| Thông báo | Đã tạm ngưng chỗ {số} | Seat {số} paused |
| Trống dữ liệu | Chưa có chỗ ngồi nào. Vui lòng dùng sơ đồ mẫu hoặc thêm chỗ ngồi. | No seats yet. Use the sample floor plan or add seats. |
| Lỗi BR-6 | Chỗ {số} còn {n} lượt giữ chỗ chưa kết thúc. Vui lòng đổi chỗ cho các lượt này trước. | Theo tệp câu của API |
| Trạng thái | Đang mở, Tạm ngưng | Open, Paused |

## 6. API

| Method | Path | Quyền |
|---|---|---|
| GET | `floor-plan` (khu, loại chỗ, chỗ ngồi) | `SEAT_VIEW` |
| POST | `floor-plan/sample` (chỉ khi chưa có chỗ nào) | `SEAT_UPDATE` |
| PUT | `floor-plan/seats` (lưu cả lần chỉnh trong một transaction) | `SEAT_UPDATE` |
| POST, PATCH | `zones`, `zones/:id`, `seat-types`, `seat-types/:id` | `SEAT_UPDATE` |
| POST | `seats/:id/pause`, `seats/:id/resume` | `SEAT_PAUSE` |

## 7. Dữ liệu

| Bảng | Cột chính | Giữ bao lâu |
|---|---|---|
| `zones` | tên, vị trí của tên trên sơ đồ. Thứ tự và khung nhìn tính từ các chỗ trong khu | Mãi |
| `seat_types` | tên, sức chứa, hình vẽ | Mãi |
| `seats` | số, khu, loại, chỗ liền kề bên phải, x, y, góc quay, tạm ngưng từ lúc nào và lý do, ngưng dùng từ lúc nào | Mãi |

Vị trí tính theo khung vẽ 1600 × 960, không theo điểm ảnh màn hình.

## 8. Nghiệm thu

- [ ] Chủ dự án nhìn sơ đồ và nhận ra đúng quán, đúng số chỗ từng khu.
- [x] Quán 60 chỗ và quán giả 200 chỗ: mở và cập nhật mượt trên máy tính bảng (CPU giảm 4 lần).
- [x] Hai chủ quán cùng chỉnh sơ đồ: người lưu sau nhận thông báo, không ghi đè.
- [x] Nhân viên gọi thẳng API sửa chỗ thì nhận 403.
- [x] Dùng được trọn vẹn bằng bàn phím, ở 375, 820, 1440px.
- [x] In đen trắng vẫn phân biệt được các trạng thái.

## 9. Ngoài phạm vi

- Kéo thả tường, bàn, quầy, cây: đổi bố cục lớn thì sửa tệp nền trong code.
- Nhiều tầng, nhiều chi nhánh.
- Sơ đồ 3D.

## 10. Câu hỏi mở

| # | Câu hỏi | Đang giả định |
|---|---|---|
| 1 | "60 bàn" là 60 chỗ ngồi hay 60 bàn? Từng khu có bao nhiêu? | 60 chỗ bán được, chia như bản vẽ |
| 2 | Quán đã đánh số chưa? Trong ảnh có bảng số ở quầy | Chưa, dùng số 1–60 như bản vẽ |
| 3 | Có những loại chỗ nào? | Ghế, ghế quầy, bàn vách ngăn, bàn bệt (tối đa 4 người) |
