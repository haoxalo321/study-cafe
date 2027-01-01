# Tài liệu sản phẩm: PITSTOP

- Trạng thái: DRAFT, chờ chủ dự án duyệt
- Ngày: 2027-01-01
- Tên sản phẩm: PITSTOP, chủ dự án chốt ngày 01/01/2027. Tên tạm trước đó là "Study Cafe", repo và Vercel vẫn giữ `study-cafe`.
- Câu giới thiệu hiển thị cho người dùng: "Quản lý không gian làm việc". Không dùng "quán cà phê học bài".

Mục ghi **(giả định)** chưa được quán xác nhận. Câu trả lời ở mục 10 có thể làm thay đổi các mục đó.

## 1. Sản phẩm là gì

Ứng dụng web giúp không gian làm việc và học tập biết **hôm nay ai giữ chỗ, mấy giờ, chỗ nào**, và tra giá tại quầy.

Đây là **dự án luyện tập**, không phục vụ quán đang kinh doanh và không thu tiền thật (chủ dự án chốt ngày 2027-01-01). Dữ liệu trong hệ thống là dữ liệu mẫu.

Khác với phần mềm bán hàng cho quán cafe thông thường, đơn vị bán chính ở đây là **thời gian ngồi**, không phải ly nước.

### Vấn đề cần giải quyết

- Lượt giữ chỗ nằm rải rác trong tin nhắn, nhân viên trong ca không thấy hết.
- Dễ nhận trùng chỗ, hoặc nhận quá số chỗ của một loại.
- Chỗ giữ cho khách không đến bị bỏ không.

Các vấn đề về tính giờ và đối chiếu tiền để sau, xem mục 5.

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
| Chủ quán (`OWNER`) | Cài đặt sơ đồ chỗ ngồi, bảng giá, tài khoản nhân viên. Làm được mọi việc của nhân viên |
| Nhân viên (`STAFF`) | Ghi nhận lượt giữ chỗ, đón khách, đổi chỗ, tra giá |

Quán tự phục vụ: khách tự lấy đồ uống kèm combo, nhân viên không pha chế (chủ dự án cho biết ngày 2027-01-01). Khách cũng tự tìm chỗ ngồi, nên hệ thống không biết chỗ nào đang có người ngồi và không quản lý khách vãng lai ([ADR-018](decisions/018-advance-bookings-only.md)). Hệ thống không quản lý từng món nước.

Khách không có tài khoản ở bản đầu **(giả định)**. Một hệ thống phục vụ một quán, một địa điểm **(giả định)**.

## 4. Luồng chính

1. Khách nhắn tin giữ chỗ. Nhân viên trả lời bằng tin xác nhận theo mẫu của quán.
2. Nhân viên dán tin đó vào hệ thống. Hệ thống điền sẵn nội dung và gợi ý chỗ.
3. Trong ca, nhân viên mở trang Giữ chỗ để biết ai sắp đến và ngồi ở đâu.
4. Khách đến, nhân viên nhấn "Đánh dấu đã đến". Khách không đến thì chỗ tự được trả lại khi hết hạn chờ.

## 5. Phạm vi

Phiên bản phát hành đầu tiên (0.1.0) chỉ có phần tài khoản và nền kỹ thuật, xem [roadmap](01-ROADMAP.md). Các chức năng của quán làm ở những phiên bản sau.

### Bản đầu dùng được tại quán

| Nhóm | Chức năng |
|---|---|
| Tài khoản | Đăng nhập, đăng xuất. Chủ quán thêm và khóa tài khoản nhân viên |
| Sơ đồ quán | Khu, loại chỗ, chỗ ngồi vẽ giống quán thật. Tạm ngưng một chỗ |
| Giữ chỗ | Ghi nhận bằng cách dán tin nhắn hoặc nhập thủ công. Chống trùng chỗ, trạng thái tự đổi theo giờ |
| Bảng giá | Combo giờ: tên, thời lượng, giá, số đồ uống kèm. Đồ bán thêm: tên, giá |

### Để sau, theo thứ tự đề xuất

1. Lượt ngồi, tính phần vượt giờ, phiếu tính tiền, doanh thu. Cần cách để biết khách đến và về lúc nào
2. Gói giờ trả trước và hồ sơ khách quen
3. Khách tự giữ chỗ, tự check-in bằng mã QR
4. Ca làm, bàn giao tiền giữa ca

### Không làm

- Hóa đơn điện tử kết nối cơ quan thuế (mục 9)
- Cổng thanh toán trực tuyến: hệ thống chỉ ghi nhận tiền đã thu
- Kho nguyên liệu, lương nhân viên
- Nhiều quán trên một hệ thống
- Ứng dụng điện thoại riêng: web phải dùng được trên điện thoại và máy tính bảng

## 6. Luật nghiệp vụ

Luật của từng tính năng đã làm nằm trong spec. Trừ BR-6 và BR-9, các luật dưới đây dành cho phần lượt ngồi và tính tiền ở mục "Để sau".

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
| Lượt giữ chỗ | `Booking` | Khách giữ trước một hoặc nhiều chỗ trong một khung giờ |
| Nhân viên | `StaffUser` | Tài khoản đăng nhập, gồm cả chủ quán |

Danh sách đủ ở [thuật ngữ](05-GLOSSARY.md).

## 8. Yêu cầu chung

- Ghi nhận một tin xác nhận đúng mẫu trong tối đa 3 thao tác: mở, dán, lưu.
- Mất mạng thì báo rõ thao tác chưa được lưu. Gửi lại không tạo hai lượt.
- Trạng thái chỗ ngồi không chỉ phân biệt bằng màu, phải có chữ hoặc biểu tượng.
- Ghi lại ai làm và làm lúc nào với: giữ chỗ, hủy, đánh dấu đã đến, sửa sơ đồ, đổi giá.
- Có cách xuất dữ liệu ra khỏi hệ thống trước khi dùng thật.

## 9. Ràng buộc pháp lý cần kiểm tra

Dự án luyện tập không thu tiền thật nên chưa phải xử lý các mục này. Giữ lại để kiểm tra nếu sau này đưa vào quán thật.

- **Hóa đơn:** phiếu tính tiền của hệ thống không phải hóa đơn điện tử. Các bài tư vấn thuế năm 2026 nêu ngưỡng 1 tỷ đồng doanh thu mỗi năm thì hộ kinh doanh phải dùng hóa đơn điện tử ([ví dụ](https://phuthanhtax.vn/nguong-doanh-thu-1-ty-va-quy-dinh-moi-ve-hoa-don-dien-tu/)), nhưng các nguồn ghi số nghị định khác nhau. Cần hỏi kế toán hoặc cơ quan thuế, không dựa vào tài liệu này.
- **Dữ liệu khách:** chỉ lưu tên và ghi chú của khách giữ chỗ, xóa trắng sau 90 ngày. Không lưu số điện thoại. Khi làm hồ sơ khách quen thì phải kiểm tra quy định về dữ liệu cá nhân trước.

## 10. Câu hỏi cần chủ dự án trả lời

Đã trả lời:

| # | Câu hỏi | Trả lời | Ngày |
|---|---|---|---|
| 1 | Quán kinh doanh thật, hay đây là dự án luyện tập? | Dự án luyện tập, dùng gói Vercel miễn phí (ADR-002) | 2027-01-01 |
| 2 | Có quản lý khách vãng lai không? | Không, chỉ khách giữ chỗ trước (ADR-018) | 2027-01-01 |

Số chỗ từng khu, giờ mở cửa, hạn chờ: xem câu hỏi mở ở spec [06](features/06-floor-plan.md) và [07](features/07-booking.md).

Chưa trả lời:

| # | Câu hỏi | Đang giả định | Ảnh hưởng |
|---|---|---|---|
| 3 | Tính tiền theo combo giờ, theo giờ thực tế, theo lượt hay theo đồ uống? | Combo giờ kèm đồ uống (khớp với menu mẫu) | Bảng giá, mục 5 và BR-4 |
| 4 | Thu tiền lúc khách vào hay lúc khách về? | Lúc khách về | Luồng chính, phiếu tính tiền |
| 5 | Vượt giờ tính thế nào, có phút miễn phí không? | Có, theo khung | BR-4 |
| 6 | Ai dùng, trên thiết bị gì? | Chủ quán và nhân viên, máy tính bảng ở quầy | Giao diện |
| 7 | Khách có được ra ngoài rồi quay lại không? | Được, giờ vẫn tính | Lượt ngồi |

## 11. Bản đầu dùng được tại quán coi là xong khi

- Chủ quán tự cài đặt được sơ đồ và bảng giá, không cần lập trình viên.
- Một nhân viên mới làm được trọn luồng ở mục 4 mà không cần hướng dẫn.
- Không có cách nào tạo ra hai lượt giữ cùng một chỗ trong cùng khung giờ.
