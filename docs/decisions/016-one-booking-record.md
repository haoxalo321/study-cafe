# ADR-016: Một bản ghi cho cả giữ chỗ và ngồi, trạng thái tính theo giờ

- Trạng thái: SUPERSEDED by ADR-018
- Ngày: 2027-01-01
- Dùng cho: [spec 07](../features/07-booking.md)

## Bối cảnh

Chủ dự án yêu cầu không nhầm lẫn và không có bàn kẹt mãi không kết thúc. API chạy trên Vercel Hobby: không có tiến trình chạy nền, việc định kỳ chỉ chạy một lần mỗi ngày.

Tài liệu sản phẩm dự kiến `SeatSession` (lượt ngồi) và "đặt chỗ trước" là hai thứ riêng.

## Quyết định

- Thêm module API `bookings` với bảng `bookings` và `booking_seats`. Khách đặt trước và khách vãng lai dùng chung, thay cho `SeatSession`.
- Database chặn chồng giờ bằng `EXCLUDE USING gist (seat_id WITH =, tstzrange(...) WITH &&)`, cần phần mở rộng `btree_gist`.
- Lưu các mốc đã xảy ra, không lưu trạng thái. Một hàm thuần nhận các mốc và giờ máy chủ, trả về trạng thái. API và web dùng chung hàm này ở `packages/shared`.
- Mốc tự động (vắng mặt, tự động kết thúc) được ghi ở lần thao tác kế tiếp trên chỗ đó, trong cùng transaction, và ở việc dọn hằng ngày.

## Phương án khác đã xét

- **Hai bảng riêng cho giữ chỗ và lượt ngồi:** một ràng buộc không kiểm được hai bảng, nên phần chống trùng phải viết bằng code và dễ sót khi hai người thao tác cùng lúc.
- **Lưu cột trạng thái và chạy việc định kỳ để đổi:** Hobby chỉ cho một lần mỗi ngày. Việc đó lỗi một lần là bàn kẹt.
- **Khóa dòng của chỗ rồi tự kiểm bằng code:** đúng nếu mọi nơi ghi đều nhớ khóa. Ràng buộc ở database đúng cả khi quên.
- **Dịch vụ hẹn giờ bên ngoài:** thêm tài khoản và một chỗ có thể hỏng, trong khi đọc theo giờ đã đủ.

## Hệ quả

- Lọc theo trạng thái ở danh sách phải đổi sang điều kiện theo giờ. Điều kiện này đặt cạnh hàm tính trạng thái và có test so hai bên.
- Prisma không mô tả được ràng buộc loại trừ, nên viết bằng SQL trong migration.
- Khi được duyệt: sửa mục 5, 7, 9 của `docs/00-PRODUCT.md` (giữ chỗ không còn ở "Để sau", lưu tên khách tối đa 90 ngày), `docs/05-GLOSSARY.md`, roadmap và `API_MODULES`.
