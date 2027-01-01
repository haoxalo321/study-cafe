# Câu chữ giao diện (áp dụng cho web, lỗi API, thông báo, email)

> Chép từ Inter-Ship, bỏ phần riêng của trường học. Máy kiểm một phần: luật `ui-wording` trong `scripts/check-patterns.mjs`, xét cả `apps/web/messages/vi`.

## Quy trình trước khi đặt một câu mới

1. **Tìm trong repo** xem việc tương tự đang gọi là gì → dùng lại đúng chữ đó.
2. Chưa có → **tra phần mềm đang dùng ngoài thị trường** (bản tiếng Việt của Google, Microsoft, MISA, TopCV, Odoo, Nextcloud…) xem họ gọi việc đó là gì. Không tự nghĩ ra câu.
3. Đọc to câu lên. Nghe như giải thích cơ chế, như ra lệnh hoặc như văn nói → viết lại.

## Nút và tiêu đề

- **Động từ + đối tượng**, 1–4 chữ: "Lưu", "Thêm tài khoản", "Xuất Excel". Nói **việc người dùng muốn**, không nói cơ chế.
- Cùng một việc thì tiêu đề, nút và thông báo dùng cùng một động từ: "Khóa tài khoản" → "Đã khóa tài khoản".

| Không viết | Viết |
|---|---|
| Gửi link đặt lại mật khẩu | Lấy lại mật khẩu |
| Về trang đăng nhập | Quay lại đăng nhập |
| Vì sao? | Xem chi tiết |
| Gỡ, Vô hiệu hóa | Xóa, Khóa tài khoản |

## Câu hướng dẫn, thông báo, lỗi

- Nhờ người dùng làm gì: **"Vui lòng + động từ"**. Không viết "Bạn vui lòng"; "Mời bạn" chỉ dùng khi thật sự mời, ví dụ email mời vào quán.
- Lỗi: nói **việc gì không được**, rồi **làm gì tiếp**: "Không tải được trang này. Vui lòng thử lại."
- Giới hạn quyền: "Bạn chỉ có thể…", "Chỉ chủ quán mới có thể…". Không viết cụt "Chỉ X làm được".
- Sắp xảy ra: dùng "sẽ": "Nhân viên sẽ nhận được email." Không viết "Nhân viên được báo".
- **Mỗi câu một ý, kết thúc bằng dấu chấm.** Không nối vế bằng dấu "—", ";", "→" hay "=".
- Đủ câu, không viết kiểu ghi chú ("giá chỉ xem được" → "Bạn chỉ có thể xem giá.").

## Từ thống nhất

| Không dùng | Dùng |
|---|---|
| link | liên kết |
| file | tệp |
| bấm | nhấn |
| thư (thư điện tử) | email |
| loại vé, gói giờ | combo giờ |
| user, tài khoản người dùng | tài khoản |
| disable, vô hiệu hóa | khóa |
| hiện (hiện ra) | hiển thị |
| tới (gửi tới, chưa tới) | đến |
| mọi (trong nút, ô chọn tất cả) | tất cả |
| máy này | thiết bị này |
| tab | thẻ |
| request | yêu cầu |

Giữ nguyên: combo, Wi-Fi, mã QR, email.

## Ngoại lệ được phép

- Dấu "–" trong khoảng số, khoảng ngày; "—" đứng một mình = ô trống.
- "→" khi hiện thay đổi trạng thái từ A sang B.
- Log và lỗi chỉ lập trình viên thấy.
