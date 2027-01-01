# Spec 07: Giữ chỗ

- Phiên bản: 0.3.0, cần [spec 06](06-floor-plan.md) trước
- Trạng thái: APPROVED, chủ dự án duyệt ngày 2027-01-01 với các giả định ở mục Câu hỏi mở
- Khảo sát: [floor-plan-and-booking](../research/floor-plan-and-booking.md). Quyết định: [ADR-018](../decisions/018-advance-bookings-only.md)

## 1. Mục tiêu

Nhân viên mở lên là biết **hôm nay ai giữ chỗ, mấy giờ, loại bàn gì, ghi chú gì**. Ghi nhận bằng cách dán tin xác nhận hoặc nhập thủ công.

**Không quản lý khách vãng lai.** Quán tự phục vụ, khách tự tìm chỗ nên hệ thống không biết chỗ nào đang có người ngồi và không được hiển thị như thể biết. Không có nhận khách vãng lai, đếm giờ, quá giờ, kết thúc lượt.

## 2. Phân quyền

| Quyền | Trong code | Chủ quán | Nhân viên |
|---|---|---|---|
| Xem lượt giữ chỗ | `BOOKING_VIEW` | Có | Có |
| Thêm, sửa, hủy, đánh dấu đã đến, vắng mặt | `BOOKING_UPDATE` | Có | Có |

## 3. Trạng thái

Chỉ lưu các **mốc đã xảy ra**. Trạng thái tính từ các mốc và giờ máy chủ, không lưu.

| Trạng thái | Khi nào |
|---|---|
| Đã giữ | Còn hơn 30 phút mới đến giờ |
| Sắp đến | Còn từ 30 phút trở xuống |
| Trễ hẹn | Qua giờ hẹn, chưa đánh dấu đã đến, còn trong hạn chờ |
| Đã đến | Nhân viên đánh dấu |
| Vắng mặt | Hết hạn chờ, hoặc nhân viên đánh dấu |
| Đã hủy | Nhân viên hủy, lý do không bắt buộc |

Không trạng thái nào cần người nhấn nút để thoát ra. Lượt nào cũng có giờ kết thúc, qua giờ đó thì chỗ tự hết bị giữ.

Việc làm được với một lượt, trước khi hết giờ đã giữ:

| Việc | Khi nào |
|---|---|
| Đánh dấu đã đến | Trong ngày hẹn, kể cả sau hạn chờ nếu chỗ chưa giữ cho người khác |
| Sửa, đổi chỗ | Chưa hủy. Khách vắng mặt xin đến muộn hơn thì sửa giờ |
| Đánh dấu vắng mặt | Khi trễ hẹn |
| Hủy | Khi khách chưa đến |
| Hoàn tác | Đã đến, vắng mặt, đã hủy, nếu lượt vẫn còn hạn giữ |

## 4. Luật

| Mã | Luật |
|---|---|
| BR-1 | Lượt nào cũng có giờ bắt đầu và giờ kết thúc, trong giờ mở cửa 7:30–24:00 của cùng một ngày. Giữ trước tối đa 60 ngày. Lượt lưu xong là hết hạn chờ ngay thì từ chối |
| BR-2 | Hạn chờ: chưa cọc là **15 phút** sau giờ hẹn, đã cọc là đến hết giờ đã giữ. Hết hạn thì lượt thành "Vắng mặt" và chỗ được giữ cho người khác |
| BR-3 | BR-2 đúng ngay khi đọc, không cần việc chạy nền. Chỗ của lượt vắng mặt được trả ở lần lưu kế tiếp cần đến chỗ đó, trong cùng transaction |
| BR-4 | Mỗi lượt được gán số chỗ, hệ thống gợi ý sẵn và nhân viên đổi được. Nhờ vậy quán không nhận quá số chỗ của một loại |
| BR-5 | Một chỗ không có hai lượt giữ chồng giờ. Database từ chối, kể cả hai nhân viên lưu cùng lúc. Hai lượt sát nhau (14–18h, 18–22h) thì được |
| BR-6 | Lượt nhiều chỗ: giữ được tất cả hoặc không giữ chỗ nào |
| BR-7 | Gửi lại do mạng chậm hoặc nhấn hai lần chỉ tạo một lượt |
| BR-8 | Cùng tên, cùng giờ bắt đầu với lượt đã có thì cảnh báo trước khi lưu |
| BR-9 | Hai người cùng sửa một lượt thì người lưu sau phải tải lại |
| BR-10 | Tổng sức chứa các chỗ phải đủ số khách |
| BR-11 | Chọn combo thì giờ kết thúc và tổng tiền tự điền, sửa được. Tên combo được chép vào lượt lúc lưu. Tổng tiền và tiền cọc bắt buộc nhập, là 0 hoặc từ 1.000 đồng. Tiền cọc không lớn hơn tổng tiền |
| BR-12 | Khách đến mà chỗ đã giữ đang có người ngồi: nhân viên đổi sang chỗ khác, giờ giữ nguyên |
| BR-13 | Đánh dấu nhầm đã đến, vắng mặt, hủy thì hoàn tác được đến hết giờ đã giữ, nếu chỗ chưa giữ cho người khác |
| BR-14 | Sơ đồ chỉ nói về lượt giữ. Chỗ không có lượt giữ ghi là "Không có lượt giữ", **không ghi "Trống"** |

## 5. Nhập từ tin nhắn

Tin dùng đúng mẫu quán đang gửi:

```text
Minh An
Shop xác nhận giữ bàn cho bạn như sau:
📅 Ngày: 14h 18/12 - 18h 18/12
👥 Số khách: 2 người
🏡 Loại bàn: Ghế đôi
💰 Tổng tiền: 50k - Cọc: 50k
( Combo 1 )
Note : ghế đôi hướng ra mặt tiền
```

| Mã | Luật |
|---|---|
| BR-15 | Dán xong hệ thống đọc ngay, điền vào biểu mẫu và gợi ý chỗ. Đủ thông tin thì chỉ còn **một lần nhấn "Lưu giữ chỗ"**. Không tự lưu |
| BR-15a | Nút "Sao chép tin mẫu" luôn có ở cạnh ô dán tin. Ô còn trống thì hiển thị tin mẫu. Nội dung chưa đúng mẫu thì hiển thị lại tin mẫu để đối chiếu, chỉ báo khi đã ngừng gõ 1 giây |
| BR-16 | Chấp nhận: thiếu biểu tượng, sai thứ tự dòng, không dấu, khác hoa thường, thừa khoảng trắng |
| BR-17 | Giờ: `14h`, `14h30`, `14:30`, và `24h` hoặc `0h` ngày hôm sau cho giờ đóng cửa. Có buổi đi kèm thì tính theo buổi: `8h tối` là 20:00. `8h toi` không dấu có thể là "tối" hoặc "tới" nên để trống. Tiền: `50k`, `50.000`, `50000đ`, `1tr2` |
| BR-18 | Không có năm: chọn năm để ngày rơi vào hôm nay đến 60 ngày tới. Không có năm nào hợp thì báo lỗi ở ô ngày, không đoán |
| BR-19 | Chỗ nào không chắc thì để trống và chỉ rõ dòng chưa đọc được. Ví dụ `Cọc: 50` không rõ là 50 đồng hay 50 nghìn |
| BR-19a | Dòng chưa đọc được mà đoán được ý thì hiển thị dòng đã sửa, in đậm phần thay đổi, kèm nút "Sửa theo gợi ý". Không tự sửa. Mỗi dòng nhiều nhất một gợi ý, và chỉ gợi ý khi đọc lại dòng đó đủ thông tin. Ví dụ `14h030` → `14h30`, `Cọc: 50` → `Cọc: 50k`, `14h - 6h` → `14h - 18h` |
| BR-20 | Tổng tiền trong tin khác giá combo × số khách thì cảnh báo cả hai số, giữ số trong tin |
| BR-21 | Dán hai tin một lúc thì từ chối, yêu cầu dán từng tin |
| BR-22 | Lượt nào cũng có nút "Sao chép tin xác nhận", tạo đúng mẫu trên. Dán lại tin đó phải ra đúng nội dung ban đầu |

Loại bàn và ghi chú được giữ **nguyên chữ khách yêu cầu**. Để gợi ý chỗ: "Ghế đôi" là hai chỗ liền kề, "Ghế đơn" là một chỗ, tên khác được so với tên loại chỗ. Ghi chú có tên khu ("mặt tiền") thì ưu tiên khu đó, khu đó hết chỗ thì gợi ý khu khác và báo rõ. Loại bàn và ghi chú viết trên một dòng để tin sao chép luôn đọc lại được.

Chỗ gợi ý đổi theo nội dung đang nhập cho đến khi nhân viên tự chọn. Lần nhấn đầu trên sơ đồ thay cho chỗ gợi ý, các lần sau thêm vào.

## 6. Màn hình

**Giữ chỗ** ở địa chỉ `/bookings`, là mục thứ hai trên menu bên, sau Trang chủ (spec 10). Mở sẵn ngày hôm nay, chuyển ngày được.

| Phần | Nội dung |
|---|---|
| Danh sách theo giờ | Giờ, tên khách, số khách, loại bàn, ghi chú, số chỗ, tiền cọc, trạng thái. Lượt sắp đến và trễ hẹn nằm trên cùng. Mỗi lượt là một hàng chia cột, khi hẹp thì xếp dọc, không phải mở ra mới thấy nội dung. Trạng thái đã có ở tiêu đề nhóm thì không lặp lại. Nhóm "Đã đến" và "Vắng mặt, đã hủy" gập sẵn khi trong ngày còn lượt chưa đến |
| Chi tiết một lượt | Nhấn vào dòng để mở hộp chi tiết: trạng thái, ngày giờ, chỗ và khu, số khách, loại bàn, ghi chú, combo, tổng tiền, tiền cọc, còn lại, giữ chỗ đến mấy giờ, lúc khách đến, lúc hủy và lý do, lúc lưu. Các việc làm được với lượt nằm ở chân hộp. "Xem trên sơ đồ" đóng hộp và làm nổi các chỗ đó |
| Sơ đồ | Các chỗ có lượt giữ trong ngày, ghi giờ ngay trên chỗ. Nhấn số chỗ ở danh sách thì chỗ đó nổi lên, và ngược lại. Màn hẹp thì chuyển sang thẻ sơ đồ |
| Nút "Giữ chỗ" | Biểu mẫu thay cho danh sách, sơ đồ bên cạnh dùng để chọn chỗ. Hai thẻ "Nhập từ tin nhắn", "Nhập thủ công", chung nội dung. Chọn giờ thì sơ đồ làm mờ các chỗ đã giữ trong khung giờ đó. Biểu mẫu có địa chỉ riêng, có đường dẫn trang và nút "Quay lại". Rời đi khi đang nhập dở thì hỏi "Bỏ thay đổi chưa lưu?" |
| Một lượt | Một nút chính "Đánh dấu đã đến", nằm trong menu khi dòng hẹp và khách chưa đến giờ. Hỏi lại kèm tên, giờ, chỗ trước khi lưu. Nhấn nhầm thì nhấn "Hoàn tác" ở thông báo hoặc ở chính lượt đó. Trạng thái chỉ có biểu tượng và chữ, không có khung, để không nhầm với nút. Menu ⋯ "Sửa", "Đổi chỗ", "Sao chép tin xác nhận", "Đánh dấu vắng mặt", "Hủy giữ chỗ". Chỉ hiển thị việc làm được lúc đó |
| Ô tìm | Tìm theo tên, không phân biệt dấu, hoặc đúng số chỗ ("12", "chỗ 12"). Đang tìm thì mở hết các nhóm |

- Màn hình rộng: danh sách bên trái, sơ đồ bên phải. Dưới 1280px: hai thẻ "Danh sách", "Sơ đồ".
- Dưới sơ đồ có dòng: "Sơ đồ chỉ hiển thị chỗ được giữ trước."
- Mất mạng: báo rõ chưa lưu, giữ nguyên nội dung đang nhập.
- Cập nhật giữa các máy: hỏi máy chủ mỗi 60 giây khi trang đang mở và có người dùng trong 5 phút gần nhất, và ngay khi quay lại trang. Không cập nhật được thì báo nội dung đang xem được tải lúc nào.

### Câu chữ

Viết theo `.claude/rules/ui-wording.md`. Chữ trong ngoặc nhọn là giá trị thay vào.

| Nhãn, nút | Tiếng Anh |
|---|---|
| Giữ chỗ | Bookings (menu), Book a seat (nút) |
| Nhập từ tin nhắn, Nhập thủ công | From message, Enter manually |
| Lưu giữ chỗ | Save booking |
| Đánh dấu đã đến | Mark as arrived |
| Đã đến (trạng thái) | Arrived |
| Đổi chỗ, Hủy giữ chỗ, Đánh dấu vắng mặt | Change seat, Cancel booking, Mark as no-show |
| Sao chép tin xác nhận, Hoàn tác | Copy confirmation, Undo |
| Đã giữ, Sắp đến, Trễ hẹn | Booked, Arriving soon, Late |
| Vắng mặt, Đã hủy, Không có lượt giữ | No-show, Cancelled, No booking |

| Tình huống | Câu hiển thị |
|---|---|
| Đọc đủ tin | Đã nhập đủ thông tin từ tin nhắn. Vui lòng kiểm tra trước khi lưu. |
| Đọc thiếu | Chưa xác định được {ô}. Vui lòng nhập bổ sung. |
| Không đúng mẫu | Nội dung chưa đúng mẫu tin xác nhận. Vui lòng nhập theo tin mẫu bên dưới hoặc chọn Nhập thủ công. |
| Hai tin một lúc | Nội dung có nhiều hơn một lượt giữ chỗ. Vui lòng nhập từng tin nhắn. |
| Lệch tiền | Tổng tiền trong tin nhắn là {a}, theo bảng giá là {b}. Vui lòng kiểm tra lại. |
| Trùng lượt | {khách} đã có lượt giữ chỗ lúc {giờ}. Vui lòng kiểm tra trước khi lưu. |
| Vướng giờ | Chỗ {số} đã có lượt giữ từ {giờ} đến {giờ}. Vui lòng chọn chỗ khác hoặc đổi giờ. |
| Hết chỗ phù hợp | Không còn chỗ phù hợp trong khung giờ này. Vui lòng đổi loại bàn hoặc đổi giờ. |
| Đánh dấu vắng mặt | Lượt giữ chỗ sẽ kết thúc với trạng thái vắng mặt. Chỗ {số} có thể giữ cho khách khác. |
| Thông báo sau thao tác | Đã lưu giữ chỗ. Đã ghi nhận khách đến. Đã hủy giữ chỗ. |
| Mất mạng | Chưa lưu được lượt giữ chỗ. Vui lòng kiểm tra kết nối mạng và thử lại. |
| Chưa có dữ liệu | Chưa có lượt giữ chỗ nào trong ngày này. |

## 7. API

| Method | Path | Quyền |
|---|---|---|
| GET | `bookings?date` (đủ lượt trong ngày, kèm giờ máy chủ) | `BOOKING_VIEW` |
| POST | `bookings` (có `Idempotency-Key`) | `BOOKING_UPDATE` |
| PATCH | `bookings/:id` (gồm đổi chỗ, đổi giờ) | `BOOKING_UPDATE` |
| POST | `bookings/:id/arrive`, `/cancel`, `/no-show`, `/reopen` | `BOOKING_UPDATE` |

Hàm đọc tin nằm ở `packages/shared`, chạy trên trình duyệt. API không tin kết quả đọc, kiểm lại toàn bộ như nhập thủ công.

## 8. Dữ liệu

| Bảng | Cột chính | Giữ bao lâu |
|---|---|---|
| `bookings` | tên khách, số khách, loại bàn khách yêu cầu, ghi chú, giờ bắt đầu, giờ kết thúc, combo và tên combo chép lúc lưu, tổng tiền, tiền cọc, lúc khách đến, lúc đóng, cách đóng, lý do hủy | Tên khách và ghi chú xóa trắng sau **90 ngày** |
| `booking_seats` | lượt, chỗ, giữ từ lúc nào, đến lúc nào, còn giữ hay không | Theo lượt |

- Ràng buộc loại trừ trên `booking_seats` theo chỗ và khoảng giờ, cho BR-5.
- Không lưu số điện thoại. Quán liên lạc với khách ở nơi đã nhắn tin.
- Tên khách ở cột `guest_name`. Nhật ký thay đổi mặc định che cột này, loại bàn, ghi chú và lý do (ADR-011). Có test giữ điều này. Đổi chỗ không có trong nhật ký.

## 9. Kiểm thử

| Nhóm | Nội dung |
|---|---|
| Ranh giới giờ | Từng mốc ở mục 3, kiểm trước 1 giây, đúng lúc, sau 1 giây. Dùng đồng hồ giả |
| Không nhấn gì | Bỏ mặc một lượt: hết hạn chờ thì chỗ giữ được cho người khác, khi không có việc chạy nền nào |
| Cùng lúc | 20 yêu cầu giữ cùng một chỗ gửi một lúc: đúng 1 thành công. Hai nhóm tranh nhau các chỗ đan xen: không nhóm nào giữ được một nửa |
| Ngẫu nhiên | 10.000 chuỗi thao tác ngẫu nhiên, sau mỗi bước không chỗ nào chồng giờ |
| Đọc tin | Ít nhất 40 tin mẫu, gồm tin thiếu dòng, sai thứ tự, không dấu, ngày 29/2, cuối năm, hai tin dính nhau. Tạo tin rồi đọc lại phải ra nội dung ban đầu |
| Giao diện | Dán tin, nhập thủ công, sửa, đổi chỗ, đã đến, hoàn tác, mất mạng giữa chừng, hai trình duyệt cùng lúc |

## 10. Nghiệm thu

- [x] Mở trang là thấy ngay khách giữ chỗ hôm nay theo giờ, kèm loại bàn và ghi chú.
- [x] Dán tin mẫu ở mục 5: đúng tất cả các ô, gợi ý hai chỗ liền kề ở mặt tiền, một lần nhấn là lưu.
- [x] Hai máy giữ cùng chỗ cùng giờ: một máy thành công, máy kia thấy số chỗ bị vướng.
- [x] Khách chưa cọc không đến: sau 15 phút lượt ghi "Vắng mặt", không ai nhấn gì.
- [x] Không chỗ nào trên màn hình khiến người xem hiểu nhầm là chỗ đó đang trống thật.
- [x] Tất cả nhóm ở mục 9 đạt.

## 11. Ngoài phạm vi

- Khách vãng lai, đếm giờ ngồi, tính tiền, doanh thu.
- Khách tự giữ chỗ trên mạng, tự gửi tin nhắn cho khách, đọc tin thẳng từ Zalo, Facebook.
- Giữ chỗ lặp lại hằng tuần.

## 12. Câu hỏi mở

| # | Câu hỏi | Đang giả định |
|---|---|---|
| 1 | "Ghế đôi" là hai chỗ cạnh nhau hay một ghế liền cho hai người? | Hai chỗ cạnh nhau, vì ảnh chỉ thấy ghế đơn |
| 2 | Khách trễ hẹn thì giữ chỗ bao lâu? | Chưa cọc 15 phút, đã cọc giữ hết giờ đã đặt |
| 3 | Quán mở cửa 7:30–24:00 mỗi ngày? | Đúng như bài khai trương |
