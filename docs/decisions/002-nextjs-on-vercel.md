# ADR-002: Một ứng dụng Next.js gồm cả giao diện và API, chạy trên Vercel

- Trạng thái: ACCEPTED (chủ dự án chốt ngày 2027-01-01)
- Ngày: 2027-01-01

## Bối cảnh

Sản phẩm nhỏ, ít người dùng cùng lúc, cần chi phí thấp. Render không còn đủ giờ miễn phí cho một API thứ hai chạy liên tục (ADR-001).

## Quyết định

- Một ứng dụng Next.js (App Router, TypeScript). Giao diện và API cùng một lần deploy.
- Luật nghiệp vụ, nhất là phần tính tiền, viết thành TypeScript thuần trong thư mục riêng, không phụ thuộc Next.js hay database. Trang và API chỉ gọi vào đó.
- Giao diện dùng Tailwind CSS và shadcn/ui.
- Chạy trên gói Hobby (miễn phí) của Vercel.
- Hàm chạy ở vùng Singapore, cùng vùng với database.
- Chưa dùng tác vụ nền. Trạng thái "sắp hết giờ" và "quá giờ" tính từ giờ vào mỗi lần đọc, không cần tiến trình đổi trạng thái.

## Điều kiện dùng gói miễn phí

[Điều khoản Vercel](https://vercel.com/legal/terms) chỉ cho dùng gói Hobby vào mục đích cá nhân hoặc phi thương mại. Đây là dự án luyện tập nên dùng được.

Nếu sau này đưa vào quán kinh doanh thật, phải chuyển sang gói trả phí hoặc nơi chạy khác **trước khi** sử dụng, và ghi bằng ADR mới.

## Phương án khác đã xét

- **Next.js và NestJS tách riêng:** ranh giới rõ hơn, nhưng thêm một nơi chạy và một lần deploy. Chưa cần ở quy mô này.
- **API trên workspace Render hiện có:** hết giờ miễn phí thì Render dừng mọi dịch vụ miễn phí trong workspace đến đầu tháng sau, gồm cả Inter-Ship.

## Hệ quả

- Chỉ có một nơi deploy, không cần cấu hình CORS.
- Không có tiến trình chạy liên tục. Khi cần việc nền thì phải viết ADR mới.
- Nhân viên khác thao tác thì sơ đồ không tự đổi ngay, nên phải tải lại định kỳ. Nhịp tải chốt trong spec, vì tải liên tục làm database không ngủ (ADR-003).
- Chuyển sang nơi khác thì phần nghiệp vụ giữ nguyên, phần deploy phải làm lại.
