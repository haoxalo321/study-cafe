# Khảo sát: sơ đồ quán và giữ chỗ

- Ngày: 2027-01-01
- Dùng cho: [spec 06](../features/06-floor-plan.md), [spec 07](../features/07-booking.md), [ADR-016](../decisions/016-one-booking-record.md), [ADR-017](../decisions/017-drawn-floor-plan.md), [ADR-018](../decisions/018-advance-bookings-only.md)

## 1. Quán thật

Nguồn: ba ảnh chụp từ trên cao chủ dự án gửi và hai bài ảnh trên [kênh TikTok](brand-references.md). Ảnh có mặt khách nên không đưa vào repo.

Quán là một dãy nhà dài: phòng yên tĩnh ở một đầu, mặt tiền nhìn ra đường ở đầu kia. Cửa sổ chạy dọc một cạnh dài, cửa vào và dãy hông ở cạnh đối diện. Chủ dự án xác nhận hai điểm ngày 2027-01-01: mở cửa vào là thấy bục gỗ, và mặt tiền là bức tường cuối quán, có chỗ ngồi.

| Khu | Nhận ra từ ảnh | Trong bản vẽ |
|---|---|---|
| Sảnh | Mở cửa vào là thấy bục gỗ hai bậc và chữ PITSTOP trên tường. Bể cá nằm cạnh cửa | 2 bàn bệt |
| Dãy hông | Lối đi có vòm, một bên là bàn sát kính với ghế quầy đen, một bên là bàn sát kệ trắng | 4 ghế quầy, 5 ghế |
| Mặt tiền | Bàn dài chạy hết bề ngang, nhìn ra đường | 8 chỗ |
| Bàn dài | Một bàn gỗ lớn ngồi hai phía, đầu bàn sát vách cam sau quầy | 12 chỗ |
| Cửa sổ | Ba đoạn bàn, ngăn bằng cột cam: bên bàn dài, giữa, phòng yên tĩnh | 6, 5 và 6 chỗ |
| Phòng yên tĩnh | Hai cụm bàn vách ngăn trắng, ngồi hai phía | 12 chỗ |
| Không có chỗ ngồi | Quầy, xe đồ ăn vặt, kệ ly, tủ lạnh, máy đá | Vẽ nền |

- **Số chỗ từng khu và cách đánh số là ước lượng**, cộng lại vừa đủ 60. Camera không chụp hết mặt tiền và dãy hông.
- **Không ảnh nào có ghế đôi liền.** Nhiều khả năng "Ghế đôi" trong tin nhắn là hai chỗ cạnh nhau.

Bài khai trương ghi giờ mở cửa 7h30–24h mỗi ngày.

## 2. Tin xác nhận quán đang gửi khách

| Dòng | Ví dụ (tên khách đã đổi) | Rút ra |
|---|---|---|
| Tên khách | Minh An | Dòng đầu, không có nhãn |
| Ngày | `14h 18/12 - 18h 18/12` | Không có năm |
| Số khách | `2 người` | |
| Loại bàn | `Ghế đôi` | Giữ theo loại, tin không có số bàn |
| Tiền | `Tổng tiền: 50k - Cọc: 50k` | Khớp 2 × Combo 1 (25.000 đồng). Cọc đủ 100% |
| Combo | `( Combo 1 )` | Dòng riêng trong ngoặc |
| Note | `ghế đôi hướng ra mặt tiền` | Mong muốn về vị trí, viết tự do |

## 3. Phần mềm khác làm thế nào

| Nguồn | Cách làm | Học theo |
|---|---|---|
| [Toast Tables](https://support.toasttab.com/en/article/Using-Toast-Tables-Waitlist) | Sơ đồ là màn hình chính, mỗi bàn có thanh đếm ngược. Khách vãng lai xếp thẳng trên sơ đồ. Có trạng thái đến trễ và không đến. Khôi phục được lượt đánh dấu nhầm | Đếm ngược trên từng chỗ, khách vãng lai, trạng thái "Trễ hẹn", nút hoàn tác |
| Toast Tables | Lượt tự chuyển sang xong khi bàn được đánh dấu trống. Tài liệu không nói gì về lượt bị quên | Phải tự thiết kế phần chống kẹt |
| [Sapo, đặt bàn](https://www.sapo.vn/blog/dat-ban-nha-hang) | Nêu hai lỗi hay gặp: hai nhóm khách bị xếp trùng bàn, ca sau không biết khách đã cọc. Hủy lịch thì xử lý riêng khoản cọc | Chặn trùng ở database, tiền cọc hiển thị ngay trên lượt |
| [Sapo, ứng dụng đặt bàn](https://www.sapo.vn/blog/app-dat-ban-nha-hang) | Khuyên xác nhận không quá 3 bước, giữ bàn tối đa 15 phút sau giờ đặt | Số bước, thời gian chờ khách |
| [Microsoft Places](https://learn.microsoft.com/microsoft-365/places/enable-auto-release) | Không check-in thì tự trả phòng | Tự trả chỗ khi khách không đến |
| [Odoo](https://www.odoo.com/documentation/17.0/vi/applications/sales/point_of_sale/restaurant/floors_tables.html) | Sơ đồ theo tầng, có trình chỉnh sửa | Chủ quán tự sửa chỗ ngồi |

Không tìm được hướng dẫn công khai của KiotViet, iPOS. Không tìm được quy định tự kết thúc lượt của phòng học Hàn Quốc.

### Câu chữ của Inter-Ship

Đọc từ `origin/main` ngày 2027-01-01, các màn hình phỏng vấn, chấm công, nhập danh sách sinh viên.

| Cách viết | Ví dụ ở Inter-Ship |
|---|---|
| Nút và tiêu đề: động từ kèm đối tượng, cùng một động từ với thông báo | "Hủy buổi phỏng vấn", "Đã hủy buổi phỏng vấn" |
| Nhập dữ liệu có sẵn: "Nhập từ…" | "Nhập từ Excel" |
| Hẹn mà không đến: "vắng mặt" | "Đánh dấu vắng mặt" |
| Hộp xác nhận nói hệ quả bằng "sẽ" | "Buổi phỏng vấn sẽ kết thúc với trạng thái vắng mặt." |
| Lỗi: việc không được, rồi hướng xử lý | "Không ghi được giờ. Vui lòng kiểm tra kết nối mạng và thử lại." |
| Cảnh báo trùng giờ | "Bạn có buổi phỏng vấn khác gần giờ này. Vui lòng kiểm tra lịch trước khi xác nhận." |

### Gọi tên

Ngành nhà hàng gọi là "đặt bàn". Quán này bán **từng chỗ** ở bàn chung và tin nhắn của quán viết "giữ bàn". Chọn **"Giữ chỗ"**: đúng với bàn dài 12 người ngồi riêng, và gần cách quán đang nói.

## 4. Vì sao bàn hay bị kẹt

| Nguyên nhân | Cách chặn |
|---|---|
| Trạng thái "đang dùng" lưu vào database, quên đổi lại thì sai mãi | Không lưu trạng thái. Tính từ giờ và các mốc đã ghi |
| Chờ một việc chạy nền để kết thúc, việc đó lỗi thì kẹt | Đọc ra đã đúng, không cần việc chạy nền |
| Lượt mở không có giờ kết thúc | Giờ kết thúc bắt buộc có ở database |
| Hai nhân viên cùng thao tác | Database từ chối người sau |

[Vercel Hobby](https://vercel.com/docs/cron-jobs/usage-and-pricing) chỉ chạy việc định kỳ một lần mỗi ngày, nên cách "chờ việc chạy nền" không dùng được ở đây.

## 5. Kiểm thử kỹ thuật

- Ràng buộc `EXCLUDE USING gist` của PostgreSQL 16, chạy thử trong transaction rồi hoàn tác: 14–18h và 18–22h cùng chỗ thì nhận, 17–19h bị từ chối, kết thúc sớm lúc 16h thì đặt được 16–18h.
- Neon có phần mở rộng [`btree_gist`](https://neon.com/docs/extensions/pg-extensions). Chưa chạy thử trên Neon thật.
- Neon miễn phí [100 CU-giờ mỗi tháng](https://neon.com/docs/introduction/plans), ngủ sau 5 phút không có truy vấn. Ở mức 0,25 CU là khoảng 13 giờ thức mỗi ngày, ít hơn 16,5 giờ quán mở cửa. Sơ đồ không được hỏi máy chủ liên tục khi không ai dùng.

## 6. Khách tự chọn chỗ ngồi

Chủ dự án cho biết ngày 2027-01-01: khách tự tìm chỗ, nhân viên không biết ai đang ngồi ở đâu, chỉ biết giờ nào có khách đã giữ chỗ. Spec 07 bản đầu giả định ngược lại nên đã viết lại.

### Quán đang có sẵn thẻ số

Ảnh ở quầy có ít nhất 5 thẻ số dựng đứng cạnh máy tính, đọc rõ số 11. Trên bàn của một khách ở phòng yên tĩnh có một vật giống thẻ đó. **Suy luận, chưa hỏi quán:** khách nhận thẻ ở quầy, mang về chỗ ngồi và trả lại khi về.

### Nơi khác làm thế nào

| Nguồn | Cách làm | Đọc từ đâu |
|---|---|---|
| [봄날의서재, Hàn Quốc](https://xn--i20bz8u47cn9hbma.com/use) | Chỉ đổi chỗ được qua máy tự phục vụ | Trang gốc |
| [Thư viện ĐH Bang Ohio](https://library.osu.edu/reserve-seats) | Quét mã QR ở chỗ ngồi khi đến và khi về. Không nhận chỗ sau 15 phút thì hủy. Có nơi chỉ nhận giữ trước, có nơi ngồi tự do | Trang gốc, viết từ năm 2020 |
| [Thư viện ĐH Innsbruck](https://www.uibk.ac.at/en/university-and-state-library/for-orientation/learning-and-reading-rooms/faqs-reading-place-reservation/) | Khách không giữ trước chọn chỗ ở máy tự phục vụ. Không nhận chỗ sau 30 phút thì hủy | Trang gốc |
| [Acrelec](https://acrelec.com/table-service) | Khách tự ngồi, nhân viên tìm khách bằng thiết bị định vị | Trang gốc, là trang quảng cáo |
| [ĐH Edinburgh](https://information-services.ed.ac.uk/students/study-space/studybreakscheme) | Thẻ giấy trên bàn ghi giờ rời đi và giờ quay lại | Tóm tắt kết quả tìm kiếm |

Nơi nào biết chính xác từng chỗ thì đều bắt khách tự khai, bằng máy hoặc mã QR. Không tìm được nguồn nào nói về quán Việt Nam dùng thẻ số, và không có trang nào nêu cách xử lý khi khách quên báo về.

### So sánh

| Cách | Biết được gì | Điểm yếu |
|---|---|---|
| Nhân viên hỏi và chọn chỗ cho từng khách | Từng chỗ | Trái với tự phục vụ. Khách đổi chỗ là sai |
| Máy chọn chỗ ở cửa | Từng chỗ | Tốn thiết bị, khách phải chọn trước khi xem chỗ |
| Mã QR ở 60 chỗ | Từng chỗ, nếu khách chịu quét | Khách quên quét lúc về |
| Cảm biến, camera | Từng chỗ | Tốn tiền, đụng quyền riêng tư |
| **Thẻ số theo lượt khách** | Ai đang ở trong quán, đến mấy giờ, còn bao nhiêu chỗ | Không biết ngồi chỗ nào |

### Kết luận

**Chủ dự án chốt ngày 2027-01-01: không quản lý khách vãng lai, chỉ cần biết ai giữ chỗ, mấy giờ, loại bàn gì** ([ADR-018](../decisions/018-advance-bookings-only.md)). Phần dưới là đề xuất trước đó, không làm.

- Theo dõi **lượt khách bằng thẻ số**, không theo dõi chỗ ngồi của khách vãng lai. Số chỗ là tùy chọn, ghi khi biết.
- Trả thẻ là kết thúc lượt. Phát lại thẻ đang có lượt mở nghĩa là khách cũ đã trả thẻ, nên hệ thống kết thúc lượt cũ.
- Chỗ giữ trước được gán số và đặt **biển có giờ** ("Đã giữ từ 14:00"). Trước giờ đó khách khác vẫn ngồi được.
- Tin xác nhận chỉ hứa loại chỗ, nên chỗ đã gán mà đang có người thì đổi sang chỗ tương đương.
