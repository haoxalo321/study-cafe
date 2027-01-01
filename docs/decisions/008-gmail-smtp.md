# ADR-008: Gửi email bằng Gmail qua SMTP

- Trạng thái: ACCEPTED (chủ dự án duyệt ngày 2027-01-01)
- Ngày: 2027-01-01

## Bối cảnh

Dự án chưa có tên miền riêng và cần gửi miễn phí cho địa chỉ bất kỳ. Lượng thư rất ít: lời mời, lấy lại mật khẩu, báo đổi mật khẩu.

| Cách | Miễn phí | Vướng |
|---|---|---|
| Gmail SMTP | Khoảng [500 thư mỗi ngày](https://support.google.com/mail/answer/22839) | Cần bật xác minh 2 bước và [mật khẩu ứng dụng](https://support.google.com/accounts/answer/185833) |
| Resend | [100 thư mỗi ngày](https://resend.com/pricing) | [Phải xác minh tên miền](https://resend.com/docs/dashboard/domains/introduction) |
| Tài khoản Brevo của Inter-Ship | Chung hạn mức với Inter-Ship | Hết thư thì ảnh hưởng dự án kia, trái với ADR-001 |

## Quyết định

- Một tài khoản Gmail riêng cho dự án, gửi qua cổng 465. [Vercel chỉ chặn cổng 25](https://vercel.com/kb/guide/sending-emails-from-an-application-on-vercel).
- Ứng dụng gọi qua một port `EmailSender`. Gmail là một adapter dùng thư viện `nodemailer`. Có tên miền thì đổi sang Resend bằng adapter khác.
- Gửi xong mới trả lời request, vì Vercel tạm dừng việc còn dở sau khi trả lời.
- Ghi kết quả mỗi thư vào database: loại, người nhận, trạng thái, lỗi. Không ghi nội dung và liên kết.
- Máy dev và bài test không gửi thư thật.

## Hệ quả

- Người dùng chờ thêm thời gian gửi thư. Cần giới hạn thời gian kết nối để không treo.
- Thư có thể vào mục Spam.
- Đổi mật khẩu tài khoản Google thì mật khẩu ứng dụng bị thu hồi, phải tạo lại.
- Vercel khuyên dùng dịch vụ gửi qua HTTP cho bản chạy thật. Xem lại quyết định này khi có tên miền.
