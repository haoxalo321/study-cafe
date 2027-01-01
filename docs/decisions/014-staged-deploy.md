# ADR-014: Deploy bằng Vercel CLI từ GitHub Actions, thử ở địa chỉ tạm trước

- Trạng thái: ACCEPTED (chủ dự án yêu cầu làm CI và deploy tự động ngày 2027-01-01)
- Ngày: 2027-01-01

## Bối cảnh

ADR-005 chốt GitHub Actions kiểm và deploy, [spec 02](../features/02-foundation.md) yêu cầu một bước đỏ thì bản mới không lên tên miền chính. ADR-005 chưa nói làm bằng cách nào.

## Quyết định

- Hai project Vercel, `study-cafe-api` và `study-cafe-manager`, **không** nối với Git. Chỉ GitHub Actions deploy, và chỉ từ `main`.
- Thứ tự: migrate Neon → API → web. Với mỗi phần: [tạo bản production không gắn tên miền](https://vercel.com/docs/cli/deploying-from-cli) → smoke test trên địa chỉ tạm → chuyển tên miền chính, không build lại.
- Secret nằm trong environment `production` của GitHub, chỉ nhánh `main` đọc được. PR từ repo khác không đọc được.
- Phiên bản và ghi chú phát hành làm như Inter-Ship: mỗi PR một mẩu ghi chú, `pnpm release` gộp thành phiên bản.

## Phương án khác đã xét

- **Nối Vercel với GitHub, chờ check `Release gate`** (cách của Inter-Ship): không cần token, nhưng API và web lên cùng lúc và chỉ thử được sau khi đã lên tên miền chính.
- **Tự merge khi có LGTM trên PR** (Inter-Ship có): cần thêm một token có quyền ghi vào repo. Để sau, hiện merge tay.
- **Bỏ qua bài kiểm khi code không đổi** (Inter-Ship có): repo công khai không tốn phút chạy, nên luôn chạy đủ cho đơn giản.

## Hệ quả

- GitHub giữ một token Vercel. Token có quyền trên cả team, gồm project của Inter-Ship, nên phải đặt hạn dùng và thay khi lộ.
- Mỗi project cần một khóa để smoke test đi qua lớp bảo vệ địa chỉ tạm của Vercel.
- API lên rồi mà web đỏ thì API mới chạy với web cũ. Vì vậy không bỏ hay đổi nghĩa trường API trong cùng một lần phát hành với web.
- Bản thử dùng database thật. Smoke test chỉ đăng nhập, đọc và đăng xuất.
