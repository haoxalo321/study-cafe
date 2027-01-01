# Spec 03: Bảng giá

- Phiên bản: 0.3.0
- Trạng thái: APPROVED, chủ dự án duyệt bản rút gọn và ô tìm kiếm ngày 2027-01-01
- Khảo sát: [menu-and-theme](../research/menu-and-theme.md). Giao diện: [theme](../design/theme.md). Quyết định: [ADR-015](../decisions/015-price-list-module.md)

## 1. Mục tiêu

Chủ quán tự cập nhật combo giờ và giá đồ bán thêm. Nhân viên tra giá tại quầy. Đây là dữ liệu đầu vào cho check-in và tính tiền.

## 2. Phạm vi

Quán tự phục vụ: khách tự lấy nước kèm combo và tự thấy còn món nào. Hệ thống chỉ quản lý những gì làm thay đổi **số tiền khách phải trả**.

| Trên màn hình | Trong code | Nghĩa |
|---|---|---|
| Combo giờ | `TicketType` | Giá, thời gian ngồi, số nước kèm theo và một dòng mô tả |
| Đồ bán thêm | `ExtraItem` | Đồ ăn, đồ uống tính tiền riêng |

- "Combo giờ" thay cho tên hiển thị "Loại vé" trong tài liệu sản phẩm, vì quán gọi như vậy. Tên trong code giữ nguyên.
- "Combo mì + xúc xích" là một **đồ bán thêm** bình thường có giá riêng.

**Bản duyệt đầu tiên** của spec này quản lý từng món nước, nhóm món và báo hết món. Chủ dự án bỏ các phần đó ngày 2027-01-01 vì không hợp với quán tự phục vụ.

## 3. Phân quyền

| Quyền | Trong code | Chủ quán | Nhân viên |
|---|---|---|---|
| Xem bảng giá | `PRICE_VIEW` | Có | Có |
| Thêm, sửa, ngừng bán, bán lại | `PRICE_UPDATE` | Có | Không |

## 4. Luật

| Mã | Luật |
|---|---|
| BR-1 | Tên không trùng trong cùng danh sách, kể cả mục đã ngừng bán. Không phân biệt chữ hoa, chữ thường |
| BR-2 | Giá là số nguyên từ 0 đến 10.000.000 đồng, bắt buộc nhập |
| BR-3 | Combo giờ có thời gian ngồi từ 30 phút đến 24 giờ, số nước kèm theo từ 0 đến 5, mô tả tối đa 200 ký tự và được để trống |
| BR-4 | Không xóa, chỉ ngừng bán. Mục ngừng bán xếp cuối danh sách và chỉ chủ quán thấy |
| BR-5 | Combo giờ xếp theo giá rồi theo tên. Đồ bán thêm xếp theo tên |
| BR-6 | Đổi giá, thời gian ngồi không ảnh hưởng khách đang ngồi (BR-3 của tài liệu sản phẩm) |
| BR-7 | Hai người cùng sửa một mục thì người lưu sau nhận thông báo đã có thay đổi và phải tải lại |
| BR-8 | Ghi lại ai đổi giá, lúc nào, giá cũ và giá mới. Xem ở Nhật ký thay đổi |
| BR-9 | Tìm đồ bán thêm theo một phần của tên, không phân biệt dấu và chữ hoa. Chủ quán tìm được cả mục đã ngừng bán |

## 5. Màn hình

**Bảng giá** là một mục trên menu bên, nhân viên và chủ quán dùng chung. Trang có hai thẻ danh sách (`ListCard`): combo giờ ở trên, đồ bán thêm ở dưới. Dùng lại component chung.

| Khối | Combo giờ | Đồ bán thêm |
|---|---|---|
| Cột | Tên kèm mô tả, thời gian ngồi, nước kèm theo, giá, trạng thái | Tên, giá, trạng thái |
| Nút ở đầu thẻ, chỉ chủ quán | "Thêm combo" | "Thêm món" |
| Ô tìm ở đầu thẻ | Không có | "Tìm theo tên món", chỉ hiển thị khi danh sách dài hơn một trang (20 dòng) |
| Menu ⋯, chỉ chủ quán | "Sửa", "Ngừng bán" hoặc "Bán lại" | Như bên trái |
| Chân thẻ | Phân trang khi dài hơn một trang | Như bên trái |

- Cột trạng thái chỉ chủ quán thấy, vì nhân viên chỉ nhận mục đang bán. Trên điện thoại chỉ hiển thị khi mục đã ngừng bán.
- "Ngừng bán" có hộp xác nhận.
- Dưới 768px mỗi dòng hiển thị thành một thẻ.
- Form thêm, sửa nằm trong hộp thoại, hỏi lại khi đóng lúc chưa lưu. Ô giá tự thêm dấu ngăn hàng nghìn.

| Trạng thái | Hiển thị |
|---|---|
| Chưa có dữ liệu | "Chưa có combo giờ nào." và "Chưa có món nào." |
| Tìm không thấy | Câu "không có kết quả" chung của bảng |
| Đang tải, tải lỗi | Khung chờ và câu lỗi chung của bảng |
| Lưu lỗi | Giữ nguyên nội dung đang nhập, báo lỗi ở ô liên quan hoặc bằng thông báo |

## 6. API

| Method | Path | Quyền |
|---|---|---|
| GET | `ticket-types`, `extra-items` | `PRICE_VIEW` |
| POST, PATCH | `ticket-types`, `ticket-types/:id` | `PRICE_UPDATE` |
| POST, PATCH | `extra-items`, `extra-items/:id` | `PRICE_UPDATE` |
| POST | `ticket-types/:id/stop-selling`, `ticket-types/:id/resume-selling` | `PRICE_UPDATE` |
| POST | `extra-items/:id/stop-selling`, `extra-items/:id/resume-selling` | `PRICE_UPDATE` |

Hai danh sách trả đủ một lần vì mỗi quán chỉ có vài chục mục. Tìm kiếm và phân trang làm ở trình duyệt. Lên hàng nghìn mục thì chuyển sang phân trang ở API ([ADR-015](../decisions/015-price-list-module.md)).

## 7. Dữ liệu

| Bảng | Cột chính | Giữ bao lâu |
|---|---|---|
| `ticket_types` | tên, mô tả, giá, số phút, số nước, ngừng bán từ lúc nào | Mãi |
| `extra_items` | tên, giá, ngừng bán từ lúc nào | Mãi |

Lịch sử đổi giá nằm ở `audit_logs` (ADR-011), không có bảng riêng.

### Dữ liệu mẫu

Chép từ ảnh menu chủ dự án gửi. Ở máy dev có sẵn sau `pnpm db:seed`. Lên bản chạy thật bằng `pnpm seed:shop --remote`, chỉ thêm khi bảng giá còn trống, sau đó chủ quán tự sửa.

| Combo giờ | Giá | Giờ ngồi | Nước kèm | Mô tả |
|---|---|---|---|---|
| Combo 1 | 25.000 đồng | 4 giờ | 1 | Nescafé, Trà Cozy, các loại trà khác |
| Combo 2 | 30.000 đồng | 4 giờ | 1 | Cà phê Cộng, sữa milo, trà sữa |

| Đồ bán thêm | Giá |
|---|---|
| Bento, Xúc xích | 10.000 đồng |
| Bánh cua, Nui sấy, Bánh que | 15.000 đồng |
| Red bull, Mì ly | 20.000 đồng |
| Bánh gấu, Combo mì + xúc xích | 25.000 đồng |

## 8. Nghiệm thu

- [x] Có đủ 2 combo giờ và 9 đồ bán thêm của menu mẫu, đúng giá.
- [x] Chủ quán đổi giá, nhật ký thay đổi có giá cũ, giá mới và người đổi.
- [x] Nhân viên chỉ thấy mục đang bán và không có nút sửa. Gọi thẳng API sửa giá thì nhận 403.
- [x] Trùng tên, khác chữ hoa: bị từ chối, lỗi nằm ở ô tên.
- [x] Hai chủ quán cùng sửa một mục thì người lưu sau không ghi đè.
- [x] Danh sách dài hơn 20 món: gõ "banh" ra "Bánh cua", tìm được món nằm ở trang sau, xóa từ khóa thì về đủ danh sách.
- [x] Dùng được trọn trang bằng bàn phím và ở màn hình rộng 375px.

## 9. Ngoài phạm vi

- Từng món nước, nhóm món, báo hết món, kho, ảnh món.
- Ghi đồ bán thêm vào phiếu và tính tiền: spec lượt ngồi và tính tiền.
- Cách tính khi quá giờ của combo: làm cùng spec lượt ngồi, cần chốt câu 4 của tài liệu sản phẩm.
- Bảng giá cho khách xem bằng mã QR.

## 10. Giả định

| # | Giả định | Sai thì ảnh hưởng gì |
|---|---|---|
| 1 | Khách tự lấy nước kèm combo, nhân viên không pha | Cần lại danh sách nước và báo hết món |
| 2 | Đồ bán thêm tính tiền riêng như trong ảnh menu | Bỏ được bảng đồ bán thêm |
