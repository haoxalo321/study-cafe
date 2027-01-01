# ADR-017: Tự vẽ sơ đồ bằng SVG, chỗ ngồi lấy từ database

- Trạng thái: ACCEPTED, chủ dự án duyệt ngày 2027-01-01
- Ngày: 2027-01-01
- Dùng cho: [spec 06](../features/06-floor-plan.md)

## Bối cảnh

Sơ đồ phải đẹp, giống quán thật và được nhiều tính năng sau dùng lại. Quán có tối đa 60 chỗ. Dự án chưa có thư viện vẽ hay kéo thả.

## Quyết định

- Thêm module API `floor-plan` với ba bảng `zones`, `seat_types`, `seats`.
- Vẽ bằng SVG trong React, không thêm thư viện. Nền là một component tĩnh. Mỗi chỗ là một nút thật, có nhãn cho trình đọc màn hình.
- Component sơ đồ chỉ nhận danh sách chỗ, trạng thái của từng chỗ và hàm khi nhấn. Nó không gọi API và không biết đến giữ chỗ. Ghép với giữ chỗ ở tầng `app/`.
- Kéo chỗ khi chỉnh sơ đồ dùng sự kiện con trỏ có sẵn của trình duyệt, kèm phím mũi tên.

## Phương án khác đã xét

- **Canvas (Konva, PixiJS):** nhanh hơn khi có hàng nghìn hình, nhưng phải tự làm lại phần bàn phím và trình đọc màn hình. 60 chỗ không cần.
- **Dịch vụ sơ đồ chỗ ngồi có sẵn:** dành cho bán vé sự kiện, dữ liệu nằm ở bên ngoài.
- **Ảnh nền chụp thật:** mờ khi phóng to, không đổi màu theo theme, có mặt khách.
- **Trình chỉnh sửa cả tường và đồ đạc:** nhiều việc mà quán hiếm khi đổi bố cục. Làm sau nếu cần.

## Hệ quả

- Đổi vách, bàn lớn, quầy thì phải sửa code.
- Khi được duyệt: thêm module vào `API_MODULES`, thuật ngữ vào `docs/05-GLOSSARY.md`.
