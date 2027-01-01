# Tài liệu sản phẩm: PITSTOP

- Trạng thái: DRAFT, chờ chủ dự án duyệt
- Ngày: 2027-01-01
- Tên sản phẩm: PITSTOP, chủ dự án chốt ngày 01/01/2027. Tên tạm trước đó là "Study Cafe", repo và Vercel vẫn giữ `study-cafe`.
- Câu giới thiệu hiển thị cho người dùng: "Quản lý không gian làm việc". Không dùng "quán cà phê học bài".

Mục ghi **(giả định)** chưa được quán xác nhận. Câu trả lời ở mục 10 có thể làm thay đổi các mục đó.

## 1. Sản phẩm là gì

Ứng dụng web giúp không gian làm việc và học tập tính tiền theo giờ biết chỗ nào đang trống, khách đã ngồi bao lâu và phải trả bao nhiêu.

Đây là **dự án luyện tập**, không phục vụ quán đang kinh doanh và không thu tiền thật (chủ dự án chốt ngày 2027-01-01). Dữ liệu trong hệ thống là dữ liệu mẫu.

Khác với phần mềm bán hàng cho quán cafe thông thường, đơn vị bán chính ở đây là **thời gian ngồi**, không phải ly nước.

### Vấn đề cần giải quyết

- Ghi giờ vào, giờ ra bằng tay dễ sai khi quán đông.
- Khách ngồi quá thời gian của combo mà nhân viên không biết.
- Mỗi nhân viên tính phần vượt giờ một kiểu.
- Cuối ca khó đối chiếu tiền thu với số lượt khách.

## 2. Khảo sát

| Nguồn | Ghi nhận | Độ tin cậy |
|---|---|---|
| [Láng Study Space, Hà Nội](https://www.sapo.vn/khach-hang-sapo-fnb/lang-study-space-toi-uu-van-hanh-cung-sapo) | Combo giờ kèm đồ uống, tính thêm khi vượt giờ. Có khu cafe, khu yên tĩnh, phòng họp. Khó khăn lớn nhất là canh giờ thủ công khi đông | Bài giới thiệu khách hàng của Sapo, không phải đánh giá độc lập |
| [Một quán tại TP.HCM](https://znews.vn/cong-xuong-hoc-bai-lam-viec-tai-tphcm-ban-khong-gian-theo-gio-post1616455.html) | 40.000 đồng / 3 giờ, 55.000 đồng / 4 giờ, kèm một đồ uống. Ở lâu hơn thì gia hạn và trả thêm | Lấy từ tóm tắt kết quả tìm kiếm, chưa đối chiếu bài gốc |
| Menu mẫu chủ dự án gửi | Combo 25.000 đồng và 30.000 đồng / 4 giờ, kèm một nước. Ăn vặt bán lẻ. Xem [khảo sát menu](research/menu-and-theme.md) | Ảnh menu, chưa hỏi quán |

- Chưa tìm được bảng giá gói tháng của quán nào, nên gói trả trước chưa có căn cứ thực tế.
- Nhiều quán khác chỉ tính tiền theo đồ uống và không giới hạn giờ. Quán kiểu đó không cần phần lớn sản phẩm này.
- Chưa phỏng vấn chủ quán hay nhân viên nào.

## 3. Người dùng

| Vai trò | Việc chính |
|---|---|
| Chủ quán (`OWNER`) | Cài đặt sơ đồ chỗ ngồi, bảng giá, tài khoản nhân viên. Xem doanh thu. Làm được mọi việc của nhân viên |
| Nhân viên (`STAFF`) | Check-in, đổi chỗ, check-out, thu tiền |

Quán tự phục vụ: khách tự lấy đồ uống kèm combo, nhân viên không pha chế (chủ dự án cho biết ngày 2027-01-01). Hệ thống không quản lý từng món nước.

Khách không có tài khoản ở bản đầu **(giả định)**. Một hệ thống phục vụ một quán, một địa điểm **(giả định)**.

## 4. Luồng chính

1. Khách đến quầy. Nhân viên xem sơ đồ, chọn chỗ trống và loại vé.
2. Hệ thống ghi giờ vào theo đồng hồ máy chủ. Chỗ chuyển sang "Đang dùng".
3. Sắp hết thời gian của vé, chỗ đó đổi trạng thái trên sơ đồ để nhân viên nhắc khách.
4. Khách về. Nhân viên chọn check-out. Hệ thống tính tiền và hiển thị từng khoản.
5. Nhân viên xác nhận đã thu tiền mặt hoặc chuyển khoản. Chỗ trở lại "Trống".

Quán thu tiền vé lúc khách vào hay lúc khách về là câu hỏi 3 ở mục 10. Luồng trên viết theo cách thu lúc về.

## 5. Phạm vi

Phiên bản phát hành đầu tiên (0.1.0) chỉ có phần tài khoản và nền kỹ thuật, xem [roadmap](01-ROADMAP.md). Các chức năng của quán làm ở những phiên bản sau.

### Bản đầu dùng được tại quán

| Nhóm | Chức năng |
|---|---|
| Tài khoản | Đăng nhập, đăng xuất. Chủ quán thêm và khóa tài khoản nhân viên |
| Chỗ ngồi | Khu vực, chỗ ngồi. Sơ đồ theo khu với trạng thái: trống, đang dùng, sắp hết giờ, quá giờ, tạm ngưng |
| Bảng giá | Combo giờ: tên, thời lượng, giá, số đồ uống kèm. Đồ bán thêm: tên, giá. Cách tính phần vượt giờ |
| Lượt ngồi | Check-in, đổi chỗ, check-out, hủy lượt kèm lý do |
| Tính tiền | Phiếu tính tiền theo từng khoản, ghi nhận tiền mặt hoặc chuyển khoản |
| Doanh thu | Tổng thu và số lượt theo ngày, chia theo cách thanh toán |

### Để sau, theo thứ tự đề xuất

1. Gói giờ trả trước và hồ sơ khách quen
2. Ghi đồ bán thêm vào phiếu tính tiền
3. Đặt chỗ trước
4. Ca làm, bàn giao tiền giữa ca
5. Khách tự check-in bằng mã QR

### Không làm

- Hóa đơn điện tử kết nối cơ quan thuế (mục 9)
- Cổng thanh toán trực tuyến: hệ thống chỉ ghi nhận tiền đã thu
- Kho nguyên liệu, lương nhân viên
- Nhiều quán trên một hệ thống
- Ứng dụng điện thoại riêng: web phải dùng được trên điện thoại và máy tính bảng

## 6. Luật nghiệp vụ

| Mã | Luật |
|---|---|
| BR-1 | Một chỗ có tối đa một lượt ngồi đang mở. Hai nhân viên chọn cùng một chỗ cùng lúc thì chỉ một người thành công |
| BR-2 | Giờ vào, giờ ra lấy theo máy chủ, không theo thiết bị của nhân viên |
| BR-3 | Giá và cách tính được chép vào lượt ngồi lúc check-in. Đổi bảng giá không ảnh hưởng khách đang ngồi |
| BR-4 | Vượt giờ trong khoảng miễn phí thì không tính thêm. Quá khoảng đó thì tính từ lúc hết vé, làm tròn lên theo từng khung **(giả định)** |
| BR-5 | Đổi chỗ không làm mất giờ đã ngồi và không đổi loại vé **(giả định)** |
| BR-6 | Tiền là số nguyên, đơn vị đồng. Không dùng số thập phân |
| BR-7 | Phiếu đã thu tiền thì không sửa, không xóa. Sai thì hủy phiếu kèm lý do rồi lập phiếu mới |
| BR-8 | Chỉ chủ quán được hủy phiếu đã thu tiền **(giả định)** |
| BR-9 | Loại vé, chỗ ngồi, tài khoản đã phát sinh dữ liệu thì ngưng dùng, không xóa |
| BR-10 | "Ngày" trong báo cáo tính theo giờ Việt Nam (`Asia/Ho_Chi_Minh`), theo lúc thu tiền |

### Ví dụ cho BR-4

Số dưới đây chỉ để minh họa cách tính: vé 3 giờ giá 40.000 đồng, miễn phí 10 phút đầu, khung 30 phút giá 10.000 đồng.

| Khách ngồi | Vượt | Số khung | Tổng tiền |
|---|---|---|---|
| 2 giờ 50 phút | 0 phút | 0 | 40.000 đồng |
| 3 giờ 08 phút | 8 phút | 0 | 40.000 đồng |
| 3 giờ 15 phút | 15 phút | 1 | 50.000 đồng |
| 3 giờ 40 phút | 40 phút | 2 | 60.000 đồng |

## 7. Thuật ngữ

| Tiếng Việt | Trong code | Nghĩa |
|---|---|---|
| Khu vực | `Zone` | Nhóm chỗ ngồi, ví dụ khu yên tĩnh |
| Chỗ ngồi | `Seat` | Đơn vị nhỏ nhất nhận khách |
| Loại vé, trên màn hình là "Combo giờ" | `TicketType` | Thời lượng, giá và đồ uống kèm |
| Lượt ngồi | `SeatSession` | Từ lúc check-in đến lúc check-out |
| Phiếu tính tiền | `Bill` | Các khoản phải trả của một lượt ngồi |
| Khoản thu | `Payment` | Số tiền đã nhận, cách thanh toán, người thu |
| Nhân viên | `StaffUser` | Tài khoản đăng nhập, gồm cả chủ quán |

Cột và kiểu dữ liệu sẽ chốt trong spec, không chốt ở tài liệu này.

## 8. Yêu cầu chung

- Check-in xong trong tối đa 3 lần nhấn tính từ sơ đồ.
- Mất mạng thì báo rõ thao tác chưa được lưu. Gửi lại không tạo hai lượt ngồi.
- Trạng thái chỗ ngồi không chỉ phân biệt bằng màu, phải có chữ hoặc biểu tượng.
- Ghi lại ai làm và làm lúc nào với: check-in, check-out, hủy lượt, thu tiền, hủy phiếu, đổi giá.
- Có cách xuất dữ liệu ra khỏi hệ thống trước khi dùng thật.

## 9. Ràng buộc pháp lý cần kiểm tra

Dự án luyện tập không thu tiền thật nên chưa phải xử lý các mục này. Giữ lại để kiểm tra nếu sau này đưa vào quán thật.

- **Hóa đơn:** phiếu tính tiền của hệ thống không phải hóa đơn điện tử. Các bài tư vấn thuế năm 2026 nêu ngưỡng 1 tỷ đồng doanh thu mỗi năm thì hộ kinh doanh phải dùng hóa đơn điện tử ([ví dụ](https://phuthanhtax.vn/nguong-doanh-thu-1-ty-va-quy-dinh-moi-ve-hoa-don-dien-tu/)), nhưng các nguồn ghi số nghị định khác nhau. Cần hỏi kế toán hoặc cơ quan thuế, không dựa vào tài liệu này.
- **Dữ liệu khách:** bản đầu không lưu tên, số điện thoại của khách. Khi làm hồ sơ khách quen thì phải kiểm tra quy định về dữ liệu cá nhân trước.

## 10. Câu hỏi cần chủ dự án trả lời

Đã trả lời:

| # | Câu hỏi | Trả lời | Ngày |
|---|---|---|---|
| 1 | Quán kinh doanh thật, hay đây là dự án luyện tập? | Dự án luyện tập, dùng gói Vercel miễn phí (ADR-002) | 2027-01-01 |

Chưa trả lời:

| # | Câu hỏi | Đang giả định | Ảnh hưởng |
|---|---|---|---|
| 2 | Tính tiền theo combo giờ, theo giờ thực tế, theo lượt hay theo đồ uống? | Combo giờ kèm đồ uống (khớp với menu mẫu) | Bảng giá, mục 5 và BR-4 |
| 3 | Thu tiền lúc khách vào hay lúc khách về? | Lúc khách về | Luồng chính, phiếu tính tiền |
| 4 | Vượt giờ tính thế nào, có phút miễn phí không? | Có, theo khung | BR-4 |
| 5 | Có bao nhiêu chỗ, mấy khu, có phòng họp thuê nguyên phòng không? | Chỉ bán từng chỗ | Sơ đồ chỗ ngồi, `Seat` |
| 6 | Ai dùng, trên thiết bị gì? | Chủ quán và nhân viên, máy tính bảng ở quầy | Giao diện |
| 7 | Khách có được ra ngoài rồi quay lại không? | Được, giờ vẫn tính | Lượt ngồi |

## 11. Bản đầu dùng được tại quán coi là xong khi

- Chủ quán tự cài đặt được sơ đồ và bảng giá, không cần lập trình viên.
- Một nhân viên mới làm được trọn luồng ở mục 4 mà không cần hướng dẫn.
- Các trường hợp tính tiền đã chốt đều có bài test.
- Tổng tiền trong báo cáo ngày khớp với tổng các khoản thu của ngày đó.
