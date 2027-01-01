# Spec 08: Việc cần làm

- Phiên bản: để sau, chưa chọn
- Trạng thái: DRAFT, chủ dự án để lại cho phiên bản sau (2027-01-01)
- Khảo sát: [daily-tasks](../research/daily-tasks.md). Quyết định: [ADR-019](../decisions/019-daily-tasks.md)

## 1. Mục tiêu

Nhân viên mở lên là biết **bây giờ phải làm gì**, việc nào đã có người làm. Chủ quán đặt việc một lần, hệ thống tự nhắc lại mỗi ngày.

## 2. Hai loại việc

| Loại | Ví dụ | Ai thêm |
|---|---|---|
| Việc định kỳ | Kiểm tra nhà vệ sinh lúc 14:00 mỗi ngày | Chủ quán |
| Việc một lần | Thay bóng đèn chỗ 12 | Chủ quán, nhân viên. Dùng cả khi bàn giao cho ca sau |

## 3. Phân quyền

| Quyền | Trong code | Chủ quán | Nhân viên |
|---|---|---|---|
| Xem việc | `TASK_VIEW` | Có | Có |
| Đánh dấu hoàn thành, thêm việc một lần | `TASK_COMPLETE` | Có | Có |
| Thêm, sửa, ngừng việc định kỳ, xóa việc của người khác | `TASK_UPDATE` | Có | Không |

## 4. Luật

| Mã | Luật |
|---|---|
| BR-1 | Việc có tên 1–100 ký tự, ghi chú không bắt buộc đến 300 ký tự, và giờ cần xong không bắt buộc |
| BR-2 | Việc định kỳ lặp vào các thứ được chọn, ít nhất một thứ. Không cần ai tạo lại |
| BR-3 | Ngày làm việc tính từ 4:00 đến 4:00 hôm sau. Việc đóng quán làm lúc 0:20 vẫn thuộc ngày hôm trước |
| BR-4 | Việc là của cả quán, không giao riêng cho ai. Người đánh dấu được ghi tên và giờ |
| BR-5 | Qua giờ cần xong mà chưa làm thì là "Quá giờ". Từ 60 phút trước giờ đó là "Cần làm ngay". Còn lại là "Trong ngày" |
| BR-6 | Hết ngày mà chưa làm: việc định kỳ ghi "Chưa làm" ở ngày đó và hôm sau có lượt mới. Việc một lần **chuyển tiếp sang hôm sau** kèm ngày giao, cho đến khi xong hoặc bị xóa |
| BR-7 | Hai người cùng đánh dấu một việc: người nhanh hơn được ghi tên, người sau thấy tên người đó, không báo lỗi |
| BR-8 | Hoàn tác được trong cùng ngày làm việc, bởi người đã đánh dấu hoặc chủ quán |
| BR-9 | Ngày đã qua chỉ xem được |
| BR-10 | Sửa hoặc ngừng việc định kỳ có hiệu lực từ hôm nay. Ngày trước giữ nguyên nội dung lúc đó |
| BR-11 | Nhân viên sửa, xóa được việc một lần do mình thêm khi chưa ai làm. Chủ quán sửa, xóa được mọi việc |
| BR-12 | Tối đa 100 việc định kỳ đang dùng. Gửi lại do mạng chậm không tạo hai việc |

## 5. Màn hình

Mục **Việc cần làm** đứng thứ hai trên menu, sau Giữ chỗ. Cạnh tên có **số việc quá giờ và cần làm ngay**, nhân viên đang ở trang nào cũng thấy.

### Hôm nay

| Phần | Nội dung |
|---|---|
| Đầu trang | Chuyển ngày, "Đã xong 5 trong 12 việc", nút "Thêm việc" |
| Nhóm | Quá giờ, Cần làm ngay, Trong ngày, Đã xong. Nhóm "Đã xong" gập sẵn |
| Một việc | Ô đánh dấu lớn bên trái, giờ cần xong, tên, ghi chú. Việc đã xong có tên người làm và giờ |
| Sau khi đánh dấu | Việc chuyển xuống "Đã xong", thông báo có nút "Hoàn tác" trong 10 giây. Hoàn tác được cả ở chính việc đó |

Đánh dấu không mở hộp hỏi lại, khác với "Đánh dấu đã đến" ở Giữ chỗ. Ô đánh dấu là thao tác quen thuộc, bỏ dấu là trở về như cũ, và mỗi ngày nhân viên làm hơn chục lần.

### Việc định kỳ, chỉ chủ quán

Thẻ thứ hai: danh sách tên, giờ, các thứ lặp lại, nút "Thêm việc định kỳ", "Sửa", "Ngừng lặp lại". Lần đầu chưa có việc nào thì có nút "Dùng danh sách mẫu":

| Giờ | Việc mẫu |
|---|---|
| 7:30 | Bật đèn, máy lạnh, kiểm tra Wi-Fi |
| 7:30 | Kiểm tra bàn ghế, đèn bàn, ổ cắm |
| 7:30 | Chuẩn bị nước, ly, đá ở quầy tự phục vụ |
| 7:30 | Xem các lượt giữ chỗ trong ngày |
| 10:00, 14:00, 18:00, 21:00 | Kiểm tra nhà vệ sinh |
| 12:00, 17:00, 21:00 | Dọn bàn trống, bổ sung nước và ly |
| 0:30 | Lau dọn, đổ rác, rửa dụng cụ |
| 0:30 | Kiểm tra đồ bán thêm, ghi lại món sắp hết |
| 0:30 | Tắt thiết bị, khóa cửa |

Việc làm nhiều lần trong ngày được tạo thành nhiều việc, mỗi việc một giờ.

- Dùng lại từ Giữ chỗ: thanh chuyển ngày, nhóm gập được, hàng chia cột, cập nhật mỗi 60 giây khi có người dùng. Phần nào dùng ở hai nơi thì chuyển thành khối chung.
- Điện thoại: ô đánh dấu và vùng nhấn tối thiểu 44px.
- Mất mạng: dấu trở về như cũ và báo chưa lưu.

### Câu chữ

| Chỗ dùng | Tiếng Việt | Tiếng Anh |
|---|---|---|
| Menu, tiêu đề | Việc cần làm | To do |
| Thẻ | Hôm nay, Việc định kỳ | Today, Recurring tasks |
| Nhóm | Quá giờ, Cần làm ngay, Trong ngày, Đã xong | Overdue, Due soon, Later today, Done |
| Nút | Thêm việc, Thêm việc định kỳ, Ngừng lặp lại | Add task, Add recurring task, Stop repeating |
| Việc đã xong | {tên} hoàn thành lúc {giờ} | Completed by {tên} at {giờ} |
| Thông báo | Đã hoàn thành: {việc} | Completed: {việc} |
| Việc chuyển tiếp | Giao ngày {ngày} | Added on {ngày} |
| Trống | Hôm nay chưa có việc nào. | No tasks for today. |
| Xong hết | Đã hoàn thành tất cả việc hôm nay. | All tasks for today are done. |
| Mất mạng | Chưa lưu được. Vui lòng kiểm tra kết nối mạng và thử lại. | Not saved. Please check your connection and try again. |

## 6. API

| Method | Path | Quyền |
|---|---|---|
| GET | `tasks?date` (việc của một ngày, kèm giờ máy chủ) | `TASK_VIEW` |
| POST | `tasks` (việc một lần, có `Idempotency-Key`) | `TASK_COMPLETE` |
| PATCH, DELETE | `tasks/:id` (việc một lần) | `TASK_COMPLETE`, kiểm thêm BR-11 |
| POST | `tasks/:id/complete`, `tasks/:id/reopen` | `TASK_COMPLETE` |
| GET, POST | `recurring-tasks` | `TASK_UPDATE` |
| POST | `recurring-tasks/sample` (chỉ khi chưa có việc nào) | `TASK_UPDATE` |
| PATCH | `recurring-tasks/:id` | `TASK_UPDATE` |
| POST | `recurring-tasks/:id/stop` | `TASK_UPDATE` |

Số trên menu lấy từ cùng câu trả lời `GET tasks`, không có endpoint riêng.

## 7. Dữ liệu

| Bảng | Cột chính | Giữ bao lâu |
|---|---|---|
| `tasks` | tên, ghi chú, giờ cần xong (phút, 4:00 đến 3:59 hôm sau), các thứ lặp lại (trống = việc một lần), từ ngày, đến ngày, người thêm | Việc một lần đã xong: 180 ngày. Việc định kỳ: mãi |
| `task_completions` | việc, ngày làm việc, người làm, lúc làm. Khóa chính: việc và ngày | 180 ngày |

- Thêm, sửa, ngừng việc được ghi vào Nhật ký thay đổi. Hoàn thành thì không, vì bảng đã có người làm và giờ.
- Tên việc và ghi chú không dành cho thông tin khách.

## 8. Kiểm thử

| Nhóm | Nội dung |
|---|---|
| Ngày làm việc | 3:59, 4:00, 23:59, 0:20, cuối tháng, cuối năm |
| Trạng thái | Trước 60 phút, đúng giờ, sau 1 giây. Dùng đồng hồ giả |
| Lịch lặp | Đủ bảy thứ, sửa lịch giữa tuần, ngừng rồi xem lại ngày cũ |
| Cùng lúc | 20 lần đánh dấu một việc gửi một lúc: đúng một lần được ghi |
| Chuyển tiếp | Việc một lần bỏ quên 3 ngày vẫn hiển thị, không nhân đôi |
| Quyền | Nhân viên gọi thẳng API sửa việc định kỳ thì nhận 403 |
| Giao diện | Đánh dấu, hoàn tác, mất mạng, hai trình duyệt, bàn phím, ở 375, 820, 1440px |

## 9. Nghiệm thu

- [ ] Nhân viên mới mở trang là biết việc cần làm ngay, không cần hỏi.
- [ ] Việc định kỳ tự có lại vào hôm sau khi không ai làm gì.
- [ ] Đánh dấu nhầm thì trở về như cũ trong một lần nhấn.
- [ ] Việc đóng quán làm lúc 0:20 được tính đúng ngày.
- [ ] Chủ quán xem lại ngày hôm qua biết việc nào chưa làm, việc nào ai làm.

## 10. Ngoài phạm vi

- Lịch làm việc, chia ca, chấm công, giao việc cho từng người.
- Chụp ảnh xác nhận, chấm điểm nhân viên, báo cáo theo tháng.
- Gửi email hoặc thông báo ra ngoài ứng dụng.
- Việc nhiều bước, việc con.

## 11. Câu hỏi mở

| # | Câu hỏi | Đang giả định |
|---|---|---|
| 1 | Nhân viên dùng chung một tài khoản ở quầy, hay mỗi người một tài khoản? | Mỗi người một tài khoản. Dùng chung thì tên người làm không có ý nghĩa |
| 2 | Có cần giao việc cho đúng một người không? | Không, ai trong ca cũng làm được |
| 3 | Nhân viên có được tự thêm việc một lần không? | Có, để bàn giao cho ca sau |
| 4 | Danh sách mẫu ở mục 5 có đúng việc của quán không? | Đúng phần lớn, chủ quán tự sửa sau |
