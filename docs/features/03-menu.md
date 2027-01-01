# Spec 03: Menu

- Phiên bản: đề xuất 0.2.0, làm sau khi phát hành 0.1.0
- Trạng thái: DRAFT, chờ chủ dự án duyệt
- Khảo sát: [menu-and-theme](../research/menu-and-theme.md). Giao diện: [theme](../design/theme.md)

## 1. Mục tiêu

Chủ quán tự cập nhật món, giá và combo giờ. Nhân viên biết món nào đang bán và báo hết món ngay tại quầy.

## 2. Khái niệm

| Trên màn hình | Trong code | Nghĩa |
|---|---|---|
| Nhóm món | `MenuCategory` | Ví dụ: Trà Cozy, Ăn vặt |
| Món | `MenuItem` | Đồ uống, đồ ăn. Có thể không có giá bán lẻ |
| Combo giờ | `TicketType` | Giá, số giờ ngồi, số nước kèm theo và danh sách nước được chọn |

- "Combo giờ" thay cho tên hiển thị "Loại vé" trong tài liệu sản phẩm, vì quán gọi như vậy. Tên trong code giữ nguyên.
- "Combo mì + xúc xích" là một **món** bình thường có giá riêng. Hệ thống không quản lý kho nên không cần biết món đó gồm những gì.

## 3. Phân quyền

| Quyền | Trong code | Chủ quán | Nhân viên |
|---|---|---|---|
| Xem menu | `MENU_VIEW` | Có | Có |
| Báo hết món, bán lại | `MENU_AVAILABILITY_UPDATE` | Có | Có |
| Thêm, sửa, sắp xếp, ngừng bán nhóm, món, combo giờ | `MENU_UPDATE` | Có | Không |

Toast chỉ cho quản lý báo hết món. Ở đây nhân viên cũng làm được, vì chủ quán không phải lúc nào cũng có mặt tại quầy.

## 4. Luật

### Món và nhóm món

| Mã | Luật |
|---|---|
| BR-1 | Mỗi món thuộc một nhóm. Tên món không trùng trong cùng nhóm, tên nhóm không trùng nhau. Không phân biệt chữ hoa, chữ thường |
| BR-2 | Giá là số nguyên từ 0 đến 10.000.000 đồng. Để trống giá nghĩa là **chỉ bán kèm combo giờ** |
| BR-3 | Món không có giá và không thuộc combo giờ nào thì hiển thị "Chưa bán được" kèm lý do |
| BR-4 | Món và combo giờ không bị xóa, chỉ ngừng bán. Nhóm chỉ xóa được khi không còn món |
| BR-5 | Thứ tự nhóm, món, combo giờ do chủ quán sắp xếp |

### Hết món và ngừng bán

| | Hết món | Ngừng bán |
|---|---|---|
| Khi nào dùng | Tạm thời không còn hàng | Bỏ món khỏi menu |
| Ai làm | Chủ quán, nhân viên | Chủ quán |
| Hiển thị | Vẫn ở trên menu, có nhãn "Hết món" | Chỉ chủ quán thấy khi lọc "Ngừng bán" |
| Bán lại | Tự động hoặc nhấn "Bán lại" | Chủ quán nhấn "Bán lại" |

| Mã | Luật |
|---|---|
| BR-6 | Báo hết món có hai lựa chọn: **Hết hôm nay** (mặc định), tự bán lại lúc 0 giờ hôm sau theo giờ Việt Nam, và **Đến khi bán lại** |
| BR-7 | Trạng thái hết món được tính lúc đọc theo giờ máy chủ, không cần việc chạy định kỳ |
| BR-8 | Hết món áp dụng cho mọi combo giờ có món đó |
| BR-9 | Ngừng bán món cuối cùng đang bán của một combo giờ thì bị từ chối. Thông báo nêu tên combo |

### Combo giờ

| Mã | Luật |
|---|---|
| BR-10 | Tối đa 20 combo giờ. Có tên, giá, số phút ngồi (30 phút đến 24 giờ), số nước kèm theo (0 đến 5). Có nước kèm theo thì phải chọn ít nhất một món |
| BR-11 | Giá combo cố định, không đổi theo món nước được chọn |
| BR-12 | Một món có thể thuộc nhiều combo giờ |
| BR-13 | Mọi nước của combo đều hết thì combo có nhãn "Hết nước" |
| BR-14 | Đổi giá, số giờ hoặc danh sách nước không ảnh hưởng khách đang ngồi (BR-3 của tài liệu sản phẩm) |

### Chung

| Mã | Luật |
|---|---|
| BR-15 | Hai người cùng sửa một mục thì người lưu sau nhận thông báo đã có thay đổi và phải tải lại |
| BR-16 | Ghi lại ai đổi giá, lúc nào, giá cũ và giá mới |

## 5. Màn hình

Dùng lại component chung, không vẽ riêng. Quy định của từng khối: `.claude/rules/frontend.md`.

**Menu** là một mục trên menu bên, nhân viên và chủ quán dùng chung. Trang có hai thẻ danh sách (`ListCard`), combo giờ ở trên, món ở dưới.

| Khối | Món | Combo giờ |
|---|---|---|
| Thẻ trạng thái | Tất cả, Đang bán, Hết món, Ngừng bán. Mỗi thẻ kèm số lượng. Nhân viên không có thẻ "Ngừng bán" | Không có. Combo ngừng bán xếp cuối, chỉ chủ quán thấy |
| Thanh lọc | Ô tìm kiếm không cần gõ dấu, lọc theo nhóm, lọc theo combo | Không có |
| Cột | Tên món, nhóm, combo có món này, giá, trạng thái, thao tác | Tên, giá, số giờ, số nước, các nước được chọn, trạng thái, thao tác |
| Nút chữ trên dòng | "Báo hết" hoặc "Bán lại" | Không có |
| Menu ⋯ | "Báo hết đến khi bán lại". Chủ quán có thêm "Sửa", "Ngừng bán" | Chủ quán: "Sửa", "Ngừng bán" |
| Chân thẻ | Phân trang | Không có, tối đa 20 combo |

- Nút ở đầu trang, chỉ chủ quán thấy: "Thêm món". Menu ⋯ có "Thêm combo", "Quản lý nhóm món".
- Nhấn "Báo hết" một lần là món hết trong hôm nay. Thông báo có nút "Hoàn tác".
- "Ngừng bán" có hộp xác nhận.
- Dưới 768px mỗi dòng hiển thị thành một thẻ, nút "Báo hết" luôn nhìn thấy.

**Hộp thoại** (`GuardedDialog`, hỏi lại khi đóng lúc chưa lưu):

- Thêm, sửa món: tên, nhóm, giá bán lẻ, các combo có món này.
- Thêm, sửa combo giờ: tên, giá, số giờ, số nước, danh sách nước chọn theo nhóm.
- Quản lý nhóm món: thêm, đổi tên, sắp xếp, xóa nhóm trống.

| Trạng thái | Hiển thị |
|---|---|
| Chưa có món | "Chưa có món nào." Chủ quán có nút "Thêm món" |
| Lọc không thấy | "Không tìm thấy món phù hợp." và nút "Xóa bộ lọc" |
| Đang tải | Khung chờ của bảng |
| Lưu lỗi, mất mạng | Trả lại trạng thái cũ và báo "Chưa lưu được. Vui lòng thử lại." |

## 6. API

| Method | Path | Quyền |
|---|---|---|
| GET | `menu/categories`, `menu/ticket-types` | `MENU_VIEW` |
| GET | `menu/items`, `menu/items/counts` | `MENU_VIEW`. Có phân trang, lọc, số lượng theo trạng thái |
| POST, PATCH, DELETE | `menu/categories`, `menu/categories/:id` | `MENU_UPDATE` |
| POST, PATCH | `menu/items`, `menu/items/:id` | `MENU_UPDATE` |
| POST | `menu/items/:id/stop-selling`, `menu/items/:id/resume-selling` | `MENU_UPDATE` |
| PUT, DELETE | `menu/items/:id/sold-out` | `MENU_AVAILABILITY_UPDATE` |
| POST, PATCH | `menu/ticket-types`, `menu/ticket-types/:id` | `MENU_UPDATE` |
| POST | `menu/ticket-types/:id/stop-selling`, `menu/ticket-types/:id/resume-selling` | `MENU_UPDATE` |
| PUT | `menu/order` | `MENU_UPDATE` |

## 7. Dữ liệu

| Bảng | Cột chính | Giữ bao lâu |
|---|---|---|
| `menu_categories` | tên, thứ tự | Mãi |
| `menu_items` | nhóm, tên, giá (để trống được), đang bán hay ngừng, hết từ lúc nào, tự bán lại lúc nào, thứ tự | Mãi |
| `ticket_types` | tên, giá, số phút, số nước, đang bán hay ngừng, thứ tự | Mãi |
| `ticket_type_items` | combo giờ, món | Theo combo giờ |
| `price_changes` | món hoặc combo giờ, giá cũ, giá mới, người đổi, lúc đổi | 2 năm, dọn cùng việc chạy mỗi ngày ở spec 01 |

Dữ liệu mẫu gồm 27 món và 2 combo giờ của menu mẫu, không kèm tên quán và logo.

## 8. Nghiệm thu

- [ ] Nhập đủ menu mẫu: 27 món, 2 combo giờ, không món nào báo "Chưa bán được".
- [ ] Nhân viên báo hết "Trà đào cozy" bằng một lần nhấn. Món có nhãn "Hết món" ở nhóm và ở Combo 1.
- [ ] Qua 0 giờ hôm sau món tự bán lại. Món chọn "Đến khi bán lại" thì vẫn hết.
- [ ] Nhân viên gọi thẳng API sửa giá thì nhận 403.
- [ ] Ngừng bán món cuối cùng của một combo thì bị từ chối, thông báo nêu tên combo.
- [ ] Gõ "tra dao" tìm thấy "Trà đào cozy".
- [ ] Hai chủ quán cùng sửa một món thì người lưu sau không ghi đè.
- [ ] Dùng được trọn trang bằng bàn phím và ở màn hình rộng 375px.

## 9. Ngoài phạm vi

- Gọi món và tính tiền: thuộc spec lượt ngồi và tính tiền.
- Cách tính khi quá giờ của combo: thuộc spec bảng giá.
- Cỡ, topping, kho, giá theo giờ.
- Ảnh món: cần nơi lưu tệp, chưa có quyết định kiến trúc.
- Trang menu cho khách xem bằng mã QR.

## 10. Câu hỏi mở

Chưa trả lời thì làm theo cột "Đang giả định".

| # | Câu hỏi | Đang giả định |
|---|---|---|
| 1 | Khách muốn thêm một ly nước ngoài combo thì tính bao nhiêu? | Chưa bán được. Chủ quán điền giá bán lẻ cho món đó thì bán được |
| 2 | Quán có mở qua 0 giờ không? | Không. Nếu có thì giờ tự bán lại phải lùi đến lúc đóng cửa |
| 3 | Khách Combo 2 có được chọn nước của Combo 1 không? | Không, mỗi combo một danh sách như menu mẫu |
