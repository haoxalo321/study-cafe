# Ưu tiên tái sử dụng (áp dụng toàn repo)

> Máy kiểm một phần: `scripts/check-patterns.mjs` báo hằng số chuỗi **trùng giá trị** khai báo ở ≥ 2 file.

## Nguyên tắc

1. **Tìm trước khi viết.** Trước khi tạo hằng số, helper, type, component, schema mới → tìm trong repo (grep theo giá trị lẫn theo tên khái niệm). Có rồi → dùng lại.
2. **Dùng ở ≥ 2 nơi → gom vào file chung** đúng phạm vi (bảng dưới). Không chép, không khai báo lại "cho tiện".
3. **Chỉ 1 nơi dùng → để cạnh nơi dùng** (đầu file hoặc file constants của module). Không đẩy lên chung sớm.
4. Gom lên chung thì **xóa bản cũ** trong cùng thay đổi — không để 2 nguồn.
5. **Kiểu cũng phải tái sử dụng:** `Pick/Omit/Partial` cùng tập key dùng ≥ 2 nơi → đặt tên type; helper nhỏ lặp ≥ 2 nơi → `common/utils` (vd `withoutUndefined`).
6. Không tạo base class/abstraction chỉ để "DRY" vài dòng; tái sử dụng hằng số, hàm thuần, schema, component trước.

## Đặt hằng số / helper dùng chung ở đâu

| Ai dùng | Đặt ở |
|---|---|
| Cả web và api (contract) | `packages/shared/src/constants/` (route, cookie, quyền của vai trò, giới hạn) · `enums/` · `schemas/` · `errors/` · `messages/<ngôn ngữ>/` |
| ≥ 2 module của api | `apps/api/src/common/<chủ đề>/` (TS thuần) hoặc `apps/api/src/core/<chủ đề>/` (cần Nest) |
| ≥ 2 feature của web | `apps/web/src/config/` (route, menu, thông báo dùng chung) · `apps/web/src/lib/` (helper) · `apps/web/src/components/` (UI) |
| 1 module / 1 feature | trong module/feature đó (`domain/`, `features/<d>/constants.ts`) |

## Ví dụ đã áp dụng

- Tên cookie phiên: `packages/shared/src/constants/session.ts`. API đặt cookie, web đọc cookie.
- Quyền của từng vai trò: `packages/shared/src/constants/role-permissions.ts`. API kiểm quyền, web ẩn hiện menu.
- Câu dùng ở nhiều màn hình (Hủy, Đang tải…, lỗi mạng): `apps/web/messages/vi/common.json`.

## Khi review

- Thấy 2 đoạn code/giá trị giống nhau → gom ngay nếu nhỏ và rõ; nếu có đánh đổi → ghi lý do tại chỗ.
- Tự kiểm bằng skill `done-checklist` (mục "Tái sử dụng").
