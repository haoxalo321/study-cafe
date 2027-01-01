# ADR-001: Repo riêng, không chung với Inter-Ship

- Trạng thái: ACCEPTED (chủ dự án chọn ngày 2027-01-01)
- Ngày: 2027-01-01

## Bối cảnh

Ban đầu dự án định nằm trong repo Inter-Ship để dùng chung hạ tầng miễn phí, với điều kiện sau này tách hoặc bỏ được mà không ảnh hưởng dự án đó. Kiểm tra ngày 2027-01-01 cho thấy giới hạn miễn phí không buộc phải chung:

- [Vercel](https://vercel.com/docs/limits): gói Hobby cho 200 project.
- [Neon](https://neon.com/docs/introduction/plans): gói Free cho 100 project, mỗi project có 100 CU-giờ mỗi tháng và 1 GB riêng.
- [Render](https://render.com/docs/free): 750 giờ mỗi tháng, chung cho cả workspace. Một dịch vụ chạy liên tục trong tháng 31 ngày đã dùng 744 giờ.

## Quyết định

- Repo, project Vercel, project Neon và tài khoản người dùng đều riêng.
- Không import code từ Inter-Ship. Cần component nào thì chép sang, từ đó hai bản phát triển độc lập.
- Không chạy dịch vụ nào của dự án này trên workspace Render đang dùng cho Inter-Ship.

## Phương án đã loại

- **Thêm khu vực vào ứng dụng của Inter-Ship:** chung database, tài khoản và lần deploy. Muốn bỏ phải sửa code và database của dự án chính.
- **Thư mục tự chứa trong repo Inter-Ship:** tách được, nhưng vẫn phải sửa công cụ kiểm tra của repo đó và PR vẫn chạy một phần CI của nó.
- **Package giao diện dùng chung:** sửa một bên có thể làm hỏng bên kia, trái với mục đích tách.

## Hệ quả

- Bỏ dự án thì chỉ cần xóa repo, project Vercel và project Neon.
- Một số component bị trùng code. Sửa lỗi ở một bên không tự sang bên kia.
- Phải tự dựng CI, lint và quy tắc làm việc.
- Còn chung hạn mức GitHub Actions nếu repo private nằm trên cùng tài khoản ([cách tính](https://docs.github.com/en/billing/concepts/product-billing/github-actions)).
