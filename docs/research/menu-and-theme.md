# Khảo sát: thực đơn và hệ màu

- Ngày: 2027-01-01
- Dùng cho: [spec 03](../features/03-price-list.md), [theme](../design/theme.md)
- Quán tự phục vụ nên spec 03 chỉ lấy phần **giá**. Phần nhóm món và báo hết món ở mục 2 giữ lại để tham khảo.

## 1. Menu mẫu chủ dự án gửi

| Nhóm | Nội dung |
|---|---|
| Combo 1 | 25.000 đồng / 4 giờ, kèm 1 nước, chọn trong 12 món: 3 Nescafé, 7 trà Cozy, trà bí đao, trà sữa truyền thống Tea Mix |
| Combo 2 | 30.000 đồng / 4 giờ, kèm 1 nước, chọn trong 6 món: 4 cafe Cộng, sữa Milo, trà sữa trân châu trắng |
| Ăn vặt | 9 món bán lẻ từ 10.000 đến 25.000 đồng, trong đó có "Combo mì + xúc xích" 25.000 đồng |

- Đồ uống **không có giá bán lẻ**. Giá nằm ở combo giờ.
- "Combo" có hai nghĩa: combo giờ ngồi kèm nước và combo hai món ăn.
- Ảnh không ghi cách tính khi quá 4 giờ.

## 2. Các hệ thống lớn làm thực đơn thế nào

| Hệ thống | Cấu trúc | Combo | Hết món |
|---|---|---|---|
| [Square](https://squareup.com/help/us/en/article/6425-managing-items-with-square-for-restaurants) | Nhóm → món → cỡ, phần thêm | [Giá riêng, gồm các nhóm lựa chọn, mỗi nhóm có số món phải chọn](https://squareup.com/help/us/en/article/8558-create-and-sell-combos) | Nhấn giữ món ngay trên màn hình bán hàng. Tự bán lại khi hết ngày kinh doanh, hoặc theo giờ tự đặt |
| [Toast](https://doc.toasttab.com/doc/platformguide/adminMenuHierarchy.html) | Menu → nhóm → món → nhóm tùy chọn → tùy chọn | Chưa tìm được tài liệu chính thức | [Chuyển trạng thái trên máy bán hàng, cần mã của quản lý. Không tự bán lại](https://support.toasttab.com/en/article/86-an-Item) |
| [Odoo](https://www.odoo.com/documentation/17.0/applications/sales/point_of_sale/combos.html) | Nhóm → sản phẩm | Giá cố định, không đổi theo món được chọn. Lựa chọn có thể có phụ thu | Chưa tra |
| [Sapo FnB](https://www.sapo.vn/cap-nhat-tinh-nang/ma-mat-hang-bat-tat-kenh-ban-tai-nha-hang) | Nhóm → mặt hàng | Có, chưa đọc được hướng dẫn chi tiết | Bỏ chọn "Bán tại nhà hàng" thì món ẩn khỏi menu, không bị xóa |

Không tìm được hướng dẫn công khai về hết món của iPOS và KiotViet.

### Rút ra

| Học theo | Lý do |
|---|---|
| Combo có giá riêng và danh sách món được chọn (Square, Odoo) | Khớp đúng menu mẫu |
| Báo hết món ngay trên danh sách, có tự bán lại (Square) | Nhân viên làm trong lúc đông khách. Không tự bán lại thì hôm sau dễ quên |
| Tách "hết món" và "ngừng bán" (Sapo ẩn món, Square báo hết) | Hết món là tạm thời, vẫn hiển thị. Ngừng bán là bỏ khỏi menu |
| Chỉ hai cấp: nhóm → món | Menu mẫu có 27 món. Nhiều cấp như Toast là thừa |

| Chưa học theo | Lý do |
|---|---|
| Cỡ, topping, phần thêm | Menu mẫu không có |
| Đếm số lượng còn lại | Sản phẩm không quản lý kho |
| Giá theo kênh bán, theo giờ | Một quán, một kênh |

## 3. Màu

- [Red Hat](https://ux.redhat.com/foundations/color/usage) có màu nhận diện là đỏ nên dùng đỏ cam riêng cho lỗi, và khuyên dùng màu nhận diện làm điểm nhấn, không phủ mảng lớn.
- [Shopify Polaris](https://polaris-react.shopify.com/design/colors/palettes-and-roles) đặt màu theo vai trò, màu nhận diện chỉ dẫn đến việc chính. Trang gốc đã chuyển địa chỉ, ý này lấy từ tóm tắt kết quả tìm kiếm.
- [NN/g](https://www.nngroup.com/articles/menu-design/): không giấu điều hướng trên màn hình lớn, đánh dấu vị trí đang xem, vùng chạm đủ lớn.
- Baymard có nghiên cứu về đặt món ăn nhưng phần chi tiết phải trả phí, chưa đọc được.
