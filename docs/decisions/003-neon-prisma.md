# ADR-003: PostgreSQL trên Neon, dùng Prisma

- Trạng thái: ACCEPTED (chủ dự án duyệt ngày 2027-01-01)
- Ngày: 2027-01-01

## Bối cảnh

Dữ liệu có quan hệ rõ và liên quan đến tiền. Cần database chặn được việc hai khách nhận cùng một chỗ, kể cả khi hai nhân viên thao tác cùng lúc.

## Quyết định

- PostgreSQL trên một project Neon riêng, gói Free, vùng Singapore. Hạn mức tính theo từng project nên không dùng chung giờ chạy với Inter-Ship, và một bên hết giờ thì bên kia không bị dừng.
- Truy cập bằng Prisma. Ứng dụng dùng chuỗi kết nối pooled, migration dùng chuỗi direct, theo [hướng dẫn của Prisma cho Neon](https://www.prisma.io/docs/orm/overview/databases/neon).
- BR-1 được giữ bằng unique index một phần: mỗi chỗ chỉ có một lượt ngồi chưa kết thúc. Không chỉ kiểm trong code.
- Tiền lưu kiểu số nguyên. Mốc thời gian lưu kèm múi giờ (`timestamptz`).
- Máy dev dùng PostgreSQL trong Docker, không dùng chung database với bản đang chạy.

## Giới hạn của gói Free

Theo [trang gói của Neon](https://neon.com/docs/introduction/plans):

| Giới hạn | Ảnh hưởng |
|---|---|
| 100 CU-giờ mỗi tháng | Hết thì database dừng đến kỳ sau |
| Ngủ sau 5 phút không hoạt động, không tắt được | Lần mở đầu tiên chậm hơn |
| 1 GB dữ liệu | Khi đầy, thao tác ghi cần thêm chỗ sẽ lỗi |
| Khôi phục về thời điểm trước: tối đa 6 giờ | Không đủ làm bản sao lưu cho dữ liệu tiền |

Ước tính: ở mức 0,25 CU, mở quán 15 giờ mỗi ngày trong 31 ngày và database thức suốt giờ mở cửa thì dùng khoảng 116 CU-giờ, **vượt mức miễn phí**. Dự án luyện tập chỉ chạy lúc code và demo nên dự kiến không tới mức này. Nhịp tải lại sơ đồ vẫn phải để database được ngủ khi không có ai thao tác. Đo lại sau khi deploy.

## Phương án khác đã xét

- **Chung project Neon với Inter-Ship:** ăn vào CU-giờ của dự án kia, trái với ADR-001.
- **PostgreSQL miễn phí của Render:** hết hạn sau 30 ngày, sau đó dữ liệu bị xóa ([tài liệu](https://render.com/docs/free)).
- **SQLite:** hàm trên Vercel không có ổ đĩa lâu dài để lưu tệp dữ liệu.

## Hệ quả

- Phải có sao lưu riêng trước khi dùng thật.
- Dùng PostgreSQL chuẩn, nên chuyển sang nhà cung cấp khác bằng cách xuất và nhập dữ liệu.
- Phiên bản Prisma và adapter chốt khi dựng khung. Hướng dẫn đã đọc viết cho Prisma 6, cần đọc lại theo phiên bản sẽ dùng.
