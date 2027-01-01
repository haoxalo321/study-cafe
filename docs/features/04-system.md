# Spec 04: Tính năng hệ thống

- Phiên bản: 0.1.0
- Trạng thái: APPROVED (chủ dự án yêu cầu làm luôn ngày 2027-01-01)
- Quyết định liên quan: ADR-010, ADR-011, ADR-012
- Khảo sát: các tính năng hệ thống đang chạy ở Inter-Ship, mục 7

## 1. Mục tiêu

Những phần mà tính năng nào của quán cũng cần được làm sẵn trong khung: biết ai đã làm gì, lưu được tệp, không tạo trùng, dữ liệu cũ tự được dọn.

## 2. Phân quyền

| Quyền | Trong code | Chủ quán | Nhân viên |
|---|---|---|---|
| Xem nhật ký thay đổi, nhật ký bảo mật | `LOG_VIEW` | Có | Không |

Đổi ngôn ngữ của mình: ai đăng nhập cũng làm được.

## 3. Luật

| Mã | Luật |
|---|---|
| BR-1 | Thêm, sửa, xóa ở bảng có bật nhật ký đều được ghi: ai làm, lúc nào, mục nào đổi, giá trị trước và sau |
| BR-2 | Không giữ giá trị của email và thông tin riêng tư khác, chỉ ghi là đã đổi. Không ghi gì về mật khẩu |
| BR-3 | Không ai sửa được nhật ký thay đổi, không xóa được dòng mới hơn 12 tháng, kể cả bằng SQL |
| BR-4 | Nhật ký bảo mật ghi: đăng nhập, đăng nhập không thành công, đổi mật khẩu, nhập sai mật khẩu hiện tại, đặt mật khẩu qua email |
| BR-5 | Các lần đăng nhập không thành công giống nhau trong 10 phút gộp thành một dòng có số lần |
| BR-6 | Email không có tài khoản thì không ghi lại địa chỉ đã nhập |
| BR-7 | Dữ liệu quá hạn được dọn mỗi ngày theo bảng ở mục 6. Chỉ người gọi có `CRON_SECRET` mới chạy được việc dọn |
| BR-8 | Endpoint có `@Idempotent()`: gửi lại cùng một yêu cầu thì nhận lại câu trả lời cũ, không tạo thêm bản ghi |
| BR-9 | Ảnh tải lên phải đúng là JPEG, PNG hoặc WebP theo nội dung tệp, tối đa 4 MB |
| BR-10 | Ngôn ngữ đã chọn lưu vào tài khoản, áp dụng cho giao diện, câu báo lỗi và email |

## 4. Màn hình

- **Nhật ký thay đổi:** danh sách, tìm theo tên đối tượng hoặc người thực hiện, lọc theo loại dữ liệu, thao tác, người thực hiện, khoảng ngày. Trang chi tiết có giá trị trước và sau.
- **Nhật ký bảo mật:** danh sách, tìm theo tên, email, lọc theo sự kiện, khoảng ngày.
- **Ngôn ngữ:** ở menu tài khoản, trang "Tài khoản của tôi" và các trang chưa đăng nhập.

## 5. API

| Method | Path | Quyền |
|---|---|---|
| GET | `audit-logs`, `audit-logs/:id` | `LOG_VIEW` |
| GET | `security-logs` | `LOG_VIEW` |
| PATCH | `auth/locale` | Đã đăng nhập |
| GET | `jobs/retention` | `CRON_SECRET`, Vercel Cron gọi lúc 3 giờ sáng giờ Việt Nam |

## 6. Dữ liệu

| Bảng | Nội dung | Giữ bao lâu |
|---|---|---|
| `audit_logs` | Nhật ký thay đổi | 24 tháng |
| `security_events` | Nhật ký bảo mật | 180 ngày |
| `idempotency_keys` | Khóa chống tạo trùng và câu trả lời lần đầu | 1 ngày |

Việc dọn hằng ngày áp dụng cả cho các bảng ở [spec 01](01-accounts.md) mục 6.

## 7. Khảo sát Inter-Ship

| Tính năng | Study Cafe | Lý do |
|---|---|---|
| Nhật ký thay đổi, nhật ký bảo mật | Đã làm | |
| Lưu tệp S3 hoặc ổ đĩa | Đã làm phần khung | Chưa có màn hình nào tải tệp |
| Chống tạo trùng | Đã làm phần khung | Dùng khi có hóa đơn |
| Dọn dữ liệu cũ | Đã làm | Đổi từ tiến trình nền sang Vercel Cron |
| Nhiều ngôn ngữ | Đã làm | |
| Sửa trùng nhau thì báo | Có từ bước chép khung | |
| Thông báo trong ứng dụng | Để sau | Chưa có việc gì cần báo |
| Nhập, xuất Excel, PDF | Để sau | Làm cùng báo cáo doanh thu, in hóa đơn |
| Redis, tiến trình nền, số đo Prometheus | Bỏ | Không chạy được trên Vercel miễn phí |
| Nhiều trường, bật tắt tính năng, trợ lý AI | Bỏ | Một quán, không có nhu cầu |

## 8. Nghiệm thu

- [x] Đổi tên một tài khoản thì nhật ký thay đổi ghi đúng người sửa.
- [x] Nhân viên mở trang nhật ký hoặc gọi thẳng API thì bị từ chối.
- [x] Đăng nhập sai thì nhật ký bảo mật có dòng của tài khoản đó.
- [x] Sửa nhật ký thay đổi bằng SQL thì database từ chối.
- [x] Chọn tiếng Anh thì thiết bị khác và email của tài khoản đó cũng dùng tiếng Anh.
- [ ] Tải một ảnh lên kho S3 thật.
- [ ] Vercel Cron gọi được việc dọn dữ liệu trên bản chạy thật.

## 9. Ngoài phạm vi

Xuất nhật ký ra tệp, cảnh báo khi có đăng nhập lạ, khôi phục giá trị cũ từ nhật ký.
