# ADR-012: Lưu tệp ở kho tương thích S3

- Trạng thái: ACCEPTED (chủ dự án yêu cầu ngày 2027-01-01)
- Ngày: 2027-01-01

## Bối cảnh

Ổ đĩa trên Vercel không giữ tệp giữa các lần chạy. Ảnh món (spec 03) sẽ cần chỗ lưu.

## Quyết định

- Ứng dụng gọi port `FileStorage`. Chọn nơi lưu bằng `FILE_STORAGE_DRIVER`:

| Giá trị | Dùng khi |
|---|---|
| `disabled` | Chưa có kho, mặc định |
| `local` | Máy dev và bài test, thư mục `apps/api/.storage`. Bị từ chối ở production |
| `s3` | Chạy thật, kho bất kỳ có giao thức S3, ví dụ Cloudflare R2 |

- Thư viện `@aws-sdk/client-s3`.
- Loại tệp xét bằng nội dung, không tin phần đuôi. Ảnh tối đa 4 MB, vì [Vercel giới hạn 4,5 MB mỗi request](https://vercel.com/docs/functions/limitations#request-body-size).
- Khóa của tệp do máy chủ đặt, không dùng tên người dùng gửi.

## Phương án khác đã xét

- **Lưu trong PostgreSQL:** tốn dung lượng miễn phí của Neon.
- **Vercel Blob:** chỉ dùng được trên Vercel.

## Hệ quả

- Chưa có tính năng nào tải tệp lên, nên phần `s3` mới được kiểm bằng kho giả lập, **chưa chạy với kho thật**.
- Trước khi bật ở bản chạy thật, chủ dự án tạo kho và khóa truy cập.
