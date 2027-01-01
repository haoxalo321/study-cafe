# Spec 10: Trang chủ

- Phiên bản: 0.4.0
- Trạng thái: APPROVED (chủ dự án duyệt ngày 2027-01-01)
- Khảo sát: [home-page](../research/home-page.md)

## 1. Mục tiêu

Mở phần mềm lên là biết ngay khách nào cần đón, hôm nay giờ nào đông và mấy ngày tới ra sao. Chủ quán thấy thêm việc quản trị còn dở.

## 2. Phân quyền

| Phần | Trong code | Chủ quán | Nhân viên |
|---|---|---|---|
| Khách cần đón, số liệu, biểu đồ, 7 ngày tới | `BOOKING_VIEW` | Có | Có |
| Nút "Giữ chỗ", "Đánh dấu đã đến" | `BOOKING_UPDATE` | Có | Có |
| Cần kiểm tra: email | `LOG_VIEW` | Có | Không |
| Cần kiểm tra: tài khoản | `ACCOUNT_VIEW` | Có | Không |

## 3. Luật

| Mã | Luật |
|---|---|
| BR-1 | Trang chủ ở địa chỉ `/`, là mục đầu tiên trên menu và là trang mở ra sau khi đăng nhập. Giữ chỗ chuyển sang `/bookings` |
| BR-2 | Địa chỉ cũ có ngày hoặc biểu mẫu (`/?date=…`) tự chuyển sang `/bookings` kèm đủ tham số |
| BR-3 | **Khách cần đón** gồm lượt trễ hẹn còn được giữ chỗ và lượt sẽ đến trong 30 phút, theo giờ hẹn. Trạng thái tính bằng cùng một hàm với trang Giữ chỗ nên hai trang không bao giờ khác nhau |
| BR-4 | Hiển thị nhiều nhất 5 lượt. Nhiều hơn thì có "Xem tất cả {n} lượt". Không có lượt nào thì ghi lượt kế tiếp trong ngày |
| BR-5 | Đánh dấu đã đến ngay tại trang chủ, có hỏi lại và hoàn tác như trang Giữ chỗ. Nhấn vào dòng thì mở hộp chi tiết đã có |
| BR-6 | Số lượt và số khách hôm nay: chưa đến, đã đến, vắng mặt và đã hủy, tất cả. Ba nhóm đầu cộng lại bằng "tất cả" |
| BR-7 | Chỗ được giữ theo giờ: với mỗi giờ từ lúc mở cửa đến lúc đóng cửa, đếm số chỗ khác nhau có lượt giữ trong giờ đó. Không tính lượt vắng mặt và đã hủy |
| BR-8 | 7 ngày tới, không gồm hôm nay: số lượt và số khách chưa hủy. Nhấn vào ngày thì mở trang Giữ chỗ đúng ngày đó |
| BR-9 | **Cần kiểm tra** chỉ hiện khi có việc. Gồm: email lần gửi mới nhất bị lỗi mà còn gửi lại được, tài khoản chưa đặt mật khẩu. Mỗi dòng mở đúng danh sách đã lọc |
| BR-10 | Không hiển thị doanh thu, tổng tiền cọc, và không ghi số chỗ "còn trống": hệ thống chưa có các dữ liệu này |

## 4. Màn hình

Thứ tự từ trên xuống, việc cần làm ngay nằm trước số liệu:

1. Đường dẫn trang "Trang chủ", nhãn vai trò, "Xin chào, {tên}", nút **Giữ chỗ**.
2. Khách cần đón.
3. Dải bốn số của hôm nay.
4. Chỗ được giữ theo giờ, và 7 ngày tới nằm cạnh nhau. Màn hẹp thì xếp dọc.
5. Cần kiểm tra (chủ quán).

| Trường hợp | Hiển thị |
|---|---|
| Không có khách cần đón | Hiện không có khách trễ hẹn hoặc sắp đến. Lượt tiếp theo lúc {giờ}, {tên}. |
| Hôm nay không còn lượt nào | Hôm nay không còn lượt giữ chỗ nào chưa đến. |
| Hôm nay chưa có lượt giữ | Biểu đồ thay bằng câu "Chưa có lượt giữ chỗ nào trong ngày này." |
| Mọi lượt hôm nay đã vắng mặt hoặc hủy | Biểu đồ thay bằng câu "Hôm nay không có chỗ nào đang được giữ." |
| Quán chưa có sơ đồ | Cùng khối hướng dẫn tạo sơ đồ với trang Giữ chỗ |
| Một phần tải lỗi | Chỉ phần đó báo lỗi kèm nút Thử lại, các phần khác vẫn dùng được |

Dùng lại: `PageHeader` (`eyebrow`), `SectionCard`, `MetricStrip`, `ColumnChart`, `TodoRow`, `MoreLink`, `BookingRow`, `BookingDetailDialog`. Không tạo khối mới nếu một khối đã có làm được.

Cập nhật: dùng chung dữ liệu hôm nay với trang Giữ chỗ, hỏi lại mỗi 60 giây khi có người dùng trong 5 phút gần nhất. Không thêm nhịp hỏi nào khác, để database còn được ngủ.

| Nhãn | Tiếng Anh |
|---|---|
| Trang chủ | Home |
| Khách cần đón | Guests to welcome |
| Chưa đến, Đã đến | Not arrived, Arrived |
| Vắng mặt, đã hủy | No-show, cancelled |
| Tất cả hôm nay | All today |
| Chỗ được giữ theo giờ | Booked seats by hour |
| 7 ngày tới | Next 7 days |
| Cần kiểm tra | Needs review |
| Email chưa gửi được | Emails not delivered |
| Tài khoản chưa đặt mật khẩu | Accounts without a password |

## 5. API

| Method | Path | Quyền |
|---|---|---|
| GET | `bookings?date` (đã có) | `BOOKING_VIEW` |
| GET | `bookings/daily-totals?from&days` trả ngày, số lượt, số khách. Tối đa 31 ngày | `BOOKING_VIEW` |
| GET | `email-logs`, `accounts` (đã có), thêm bộ lọc email "cần gửi lại" | Như hiện nay |

Số liệu hôm nay và biểu đồ tính ở trình duyệt từ dữ liệu của ngày, không gọi thêm API.

## 6. Dữ liệu

Không thêm bảng, không thêm cột. Đếm khi đọc.

## 7. Nghiệm thu

- [ ] Đăng nhập xong vào Trang chủ. Liên kết cũ `/?date=…` mở đúng ngày ở trang Giữ chỗ.
- [ ] Khách trễ hẹn và sắp đến có ở trang chủ, đánh dấu đã đến thì số liệu đổi ngay, hoàn tác được, trang Giữ chỗ khớp.
- [ ] Lượt chưa cọc quá 15 phút tự rời khỏi "Khách cần đón" và chuyển sang nhóm vắng mặt.
- [ ] Hai lượt sát nhau trên một chỗ (14–18 giờ, 18–22 giờ) không bị đếm hai lần ở cùng một giờ.
- [ ] Nhân viên không thấy "Cần kiểm tra", và API từ chối nếu gọi thẳng.
- [ ] Mọi con số khớp danh sách mở ra từ nó.
- [ ] Dùng được ở 375, 1000, 1440px, tiếng Việt và tiếng Anh.

## 8. Ngoài phạm vi

Doanh thu, việc cần làm của nhân viên (spec 08, sau này nằm ngay dưới "Khách cần đón"), thông báo, người dùng tự sắp xếp các khối, biểu đồ theo tháng.

## 9. Câu hỏi mở

| # | Câu hỏi | Giả định đang dùng |
|---|---|---|
| 1 | Trang Giữ chỗ hay Trang chủ mở ra sau khi đăng nhập? | Trang chủ, cho cả hai vai trò |
| 2 | Nhân viên có được xem 7 ngày tới và biểu đồ không? | Có, vì họ đã xem được các ngày đó ở trang Giữ chỗ |
