# Theme giao diện

- Trạng thái: DRAFT, chờ chủ dự án duyệt
- Ngày: 2027-01-01
- Khảo sát: [docs/research/menu-and-theme.md](../research/menu-and-theme.md)

Màu lấy từ ảnh menu mẫu chủ dự án gửi: nền đất nung, chữ kem, sọc đỏ và kem. Logo PITSTOP vẽ lại dạng SVG ở `apps/web/src/components/layout/logo`, chủ dự án đồng ý đưa lên repo công khai.

## 1. Nguyên tắc

1. **Đất nung là màu nhận diện và màu của việc chính.** Mỗi vùng màn hình chỉ có một nút đất nung.
2. **Nền kem, thẻ trắng ở vùng làm việc.** Nền đất nung phủ kín chỉ dùng cho menu bên và trang đăng nhập, vì nhân viên nhìn màn hình làm việc cả ca.
3. **Việc nguy hiểm không chỉ phân biệt bằng màu.** Đỏ báo lỗi gần với đất nung, tương phản giữa hai màu chỉ 1,27:1. Nút nguy hiểm luôn có biểu tượng, chữ nói rõ việc và bước xác nhận.
4. **Trạng thái luôn có chữ**, không dùng chấm màu đứng một mình.
5. Component chỉ dùng tên biến, không viết mã màu.

## 2. Màu

Tên biến theo shadcn/ui (ADR-006).

| Biến | Mã màu | Dùng cho |
|---|---|---|
| `--primary`, `--sidebar` | `#8B3B22` | Nút chính, liên kết, menu bên |
| `--sidebar-primary` | trắng 12% | Nền của mục đang mở trên menu bên |
| `--sidebar-heading` | `#F6C98A` | Nhãn nhóm và vạch của mục đang mở trên menu bên |
| `--primary-hover` | `#6F2E1A` | Nút chính khi rê chuột |
| `--sidebar-accent` | trắng 6% | Mục menu bên khi rê chuột |
| `--primary-foreground` | `#FFFFFF` | Chữ trên nút chính |
| `--sidebar-foreground` | `#F3E6D6` | Chữ trên menu bên |
| `--accent` | `#F6E4DA` | Nền của lựa chọn đang bật, dòng đang rê chuột |
| `--accent-foreground` | `#6F2E1A` | Chữ trên `--accent` |
| `--canvas` | `#FAF5EE` | Nền trang |
| `--background`, `--card`, `--popover` | `#FFFFFF` | Thẻ, ô nhập, hộp thoại |
| `--muted`, `--secondary` | `#F5EDE3` | Đầu bảng, nút phụ |
| `--foreground` | `#2E1510` | Chữ chính |
| `--muted-foreground` | `#6E5A4E` | Chữ phụ |
| `--border` | `#E6DACB` | Đường kẻ trang trí |
| `--input` | `#948070` | Viền ô nhập, công tắc đang tắt |
| `--ring` | `#8B3B22` | Viền khi chọn bằng bàn phím |
| `--destructive` | `#C01F33` | Lỗi, việc nguy hiểm |
| `--destructive-soft` | `#FDE8EC` | Nền thông báo lỗi |
| `--success` / `--success-soft` | `#1F6B45` / `#E4F2EA` | Đang bán, thành công |
| `--warning` / `--warning-soft` | `#855000` / `#FDF0D5` | Hết món, sắp hết giờ |
| `--info` / `--info-soft` | `#1F5C7A` / `#E3EFF5` | Đang chờ, thông tin |

### Tương phản đã đo (WCAG 2)

Chữ cần ít nhất 4,5:1. Viền ô nhập cần ít nhất 3:1.

| Cặp màu | Tỷ lệ |
|---|---|
| Chữ chính trên nền trang / trên thẻ | 15,73 / 17,06 |
| Chữ phụ trên nền trang / trên thẻ / trên `--accent` | 5,98 / 6,49 / 5,26 |
| Chữ chính / chữ phụ trên `--muted` | 14,71 / 5,60 |
| `--accent-foreground` trên `--accent` | 8,18 |
| Trắng trên đất nung / trên đất nung đậm | 7,65 / 10,09 |
| Kem trên đất nung | 6,23 |
| Nhãn nhóm trên menu bên / chữ trắng trên mục đang mở / vạch của mục đang mở | 4,97 / 5,74 / 3,73 |
| Đất nung trên nền trang / trên `--accent` | 7,05 / 6,20 |
| Viền ô nhập trên thẻ / trên nền trang | 3,76 / 3,47 |
| Đỏ trên thẻ / trên nền đỏ nhạt | 6,03 / 5,14 |
| Xanh trên nền xanh nhạt | 5,60 |
| Vàng nâu trên nền vàng nhạt | 5,92 |
| Xanh dương trên nền xanh dương nhạt | 6,25 |

Không dùng `--border` làm viền duy nhất của ô nhập.

## 3. Chữ

Đang dùng **Inter** cho mọi chữ, font chép từ Inter-Ship và tự lưu trong repo.

Đề xuất, chờ duyệt vì phải tải thêm tệp font:

| Dùng cho | Font | Ghi chú |
|---|---|---|
| Tiêu đề trang, giá combo | Dela Gothic One | Nét dày, gần với chữ trên menu mẫu. Không dùng dưới 20px |
| Còn lại | Be Vietnam Pro 400, 500, 600, 700 | |

- Cả hai font đều có bộ chữ tiếng Việt trên Google Fonts (đã kiểm ngày 2027-01-01). Tự lưu bằng `next/font`, trình duyệt không gọi sang Google.
- Dela Gothic One không có ký hiệu ₫, nên ký hiệu này luôn dùng Be Vietnam Pro.
- Giá dùng số có độ rộng đều (`tabular-nums`), căn phải, viết `25.000 ₫`.

## 4. Hình khối

Kích thước, bố cục và hình khối lấy theo Inter-Ship (ADR-009), chỉ màu là của PITSTOP. Chủ dự án chốt ngày 2027-01-01.

| Thành phần | Quy định |
|---|---|
| Bo góc | Gốc `--radius` 0,875rem. Nút bo tròn hai đầu. Ô nhập 12px. Thẻ khoảng 20px |
| Bóng | Hộp thoại, menu thả xuống, và thẻ nhấn được khi rê chuột. Thẻ thường dùng đường kẻ |
| Thẻ nhấn được khi rê chuột | Nhấc 2px, có bóng, viền `--border-hover`. Tắt khi người dùng bật giảm chuyển động |
| Tiêu đề trang | Gạch dưới 48 × 4px, ba màu: đất nung, vàng, nâu đậm |
| Ô biểu tượng | Lục giác, cùng dáng với logo |
| Sọc chéo đất nung và kem | Trang đăng nhập, trang lỗi, và một vạch 4px ở mép trên màn hình làm việc như Inter-Ship. Không dùng ở bảng, biểu mẫu |
| Trang đăng nhập | Cột trái là tranh không gian quán (`components/layout/scene/workspace.svg`), câu thương hiệu đặt trên mảng tường trống. Màn hẹp còn một dải tranh phía trên. Tranh chỉ để trang trí, chuyển động chậm và tắt khi người dùng bật giảm chuyển động |
| Vùng chạm | Xem `.claude/rules/frontend.md` |

## 5. Chưa làm

- Giao diện tối.
- Đổi màu theo từng quán.
