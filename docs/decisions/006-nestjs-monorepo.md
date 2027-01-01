# ADR-006: Monorepo Next.js và NestJS theo bộ khung Inter-Ship, cả hai chạy trên Vercel

- Trạng thái: ACCEPTED (chủ dự án duyệt ngày 2027-01-01). Thay ADR-002
- Ngày: 2027-01-01

## Bối cảnh

ADR-002 chọn một ứng dụng Next.js vì Render không đủ giờ cho API thứ hai. Sau đó có hai điểm mới:

- Chủ dự án muốn quy tắc kiến trúc giống bộ khung Inter-Ship, vốn viết cho NestJS.
- [Vercel chạy được NestJS](https://vercel.com/docs/frameworks/backend/nestjs) dưới dạng một Function, nên API không cần Render.

## Quyết định

```
apps/web          Next.js (App Router), project Vercel thứ nhất
apps/api          NestJS, project Vercel thứ hai
packages/shared   schema zod, enum, mã lỗi, đường dẫn API
```

- API theo Clean Architecture: mỗi module có `domain`, `application`, `infrastructure`, `presentation`. Phụ thuộc chỉ hướng vào trong.
- Trình duyệt chỉ gọi địa chỉ web. Web chuyển tiếp `/api/v1/*` sang API, nên cookie cùng địa chỉ và không cần CORS.
- Giữ nguyên các điểm khác của ADR-002: gói Hobby và điều kiện phi thương mại, vùng Singapore, Tailwind CSS và shadcn/ui, không có tiến trình chạy liên tục.
- Chép từ Inter-Ship rồi cắt gọn, không import (ADR-001).

| Mang sang | Không mang sang |
|---|---|
| Khung 4 tầng, port và adapter, quy tắc module | Nhiều trường, Row Level Security |
| Công cụ kiểm kiến trúc, magic string, migration | Redis, số đo, tiến trình worker |
| Quy tắc backend, frontend, database, test, câu chữ | Nhiều ngôn ngữ, bật tắt tính năng |
| Khuôn lỗi và phản hồi API, log theo mã request | Lưu tệp, AI, nhật ký thay đổi dữ liệu |
| Các component giao diện dùng chung | Màn hình và nghiệp vụ thực tập |

## Phương án khác đã xét

- **Giữ ADR-002, chỉ mang quy tắc sang:** một nơi deploy, ít cấu hình hơn. Nhưng phải viết lại công cụ kiểm tra, quy tắc backend và phần đăng nhập cho Next.js.
- **NestJS trên Render:** không còn giờ miễn phí (ADR-001).

## Hệ quả

- Có hai project Vercel cần cấu hình.
- Chưa thử NestJS 12 cùng Prisma và Argon2 trên Vercel. **Việc đầu tiên khi code là deploy thử một API tối giản có đọc database.** Không chạy được thì quay lại ADR-002.
- Lần gọi đầu sau khi nghỉ sẽ chậm hơn, do cả API và database cùng khởi động. Đo ở bước deploy thử.
- Bộ nhớ trong tiến trình không dùng chung giữa các request. Dữ liệu cần nhớ, như số lần đăng nhập sai, phải nằm trong database.
