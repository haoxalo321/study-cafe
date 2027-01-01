# ADR-009: Chép nguyên bộ khung Inter-Ship rồi chỉnh theo quán cafe

- Trạng thái: ACCEPTED (chủ dự án yêu cầu ngày 2027-01-01)
- Ngày: 2027-01-01

## Bối cảnh

ADR-006 chỉ mang sang một phần bộ khung. Sau đó chủ dự án yêu cầu: bê nguyên bộ kiến trúc và quy tắc của Inter-Ship, cả API, web, tài liệu, rồi tùy chỉnh theo hướng của dự án mới.

## Quyết định

Chép khung, component dùng chung, quy tắc, quy trình và công cụ kiểm tra. Chỉ sửa những chỗ quán cafe khác trường học:

| Phần | Inter-Ship | Study Cafe | Vì sao |
|---|---|---|---|
| Phân quyền | 7 vai trò, phạm vi dữ liệu theo khoa, trường | 2 vai trò, API kiểm theo quyền | Một quán, mọi người xem chung dữ liệu (ADR-007) |
| Phiên | JWT và refresh token | Một cookie, phiên lưu trong database | Khóa tài khoản có hiệu lực ngay (ADR-004) |
| Giới hạn đăng nhập sai | Đếm trong Redis | Đếm trong database | Vercel không giữ bộ nhớ giữa các request |
| Tiến trình nền, Redis, số đo | Có | Không | Không chạy được trên Vercel miễn phí |
| Nhiều trường, bật tắt tính năng | Có | Không | Một quán |
| Khu vực trên web | Mỗi nhóm vai trò một khu vực | Một khu vực, menu lọc theo quyền | Hai vai trò dùng chung màn hình |
| Câu chữ | Tệp câu tiếng Việt và tiếng Anh | Tệp câu, chỉ tiếng Việt | Giữ cơ chế để câu chữ nằm một chỗ. Quán chỉ cần tiếng Việt |
| Giao diện | Hai bộ màu, hình lục giác | Một bộ màu đất nung | [Theme](../design/theme.md) |
| Spec | Ba loại, ba thư mục | Một thư mục | Ít spec |

Quyết định này **sửa ADR-006 ở một điểm**: cơ chế tệp câu (`next-intl`) được mang sang, vì component chép sang đều dùng nó.

Chưa chép, làm khi đến việc đó:

- Công cụ phát hành, CI, deploy: bước 3 của [roadmap](../01-ROADMAP.md).
- Chống tạo trùng bằng `Idempotency-Key` ở API: khi có endpoint tạo hóa đơn.
- Test giao diện bằng Playwright, hướng dẫn sử dụng, ghi chú phát hành.
- Nhập, xuất Excel, tải tệp, thông báo trong ứng dụng, nhật ký thay đổi.

## Phương án khác đã xét

- **Tự thiết kế giao diện và khung riêng:** mất công làm lại những gì đã khảo sát và kiểm thử ở Inter-Ship.
- **Dùng chung package với Inter-Ship:** hai dự án ràng buộc nhau, trái ADR-001.

## Hệ quả

- Sửa lỗi ở khối dùng chung phải làm ở cả hai repo.
- Một số component chép sang chưa có màn hình nào dùng.
- **Repo này công khai, Inter-Ship riêng tư.** Đẩy code lên là công khai phần khung chép sang. Chủ dự án cần đồng ý trước lần đẩy đầu tiên.
