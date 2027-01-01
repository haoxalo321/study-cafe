# Ghi chú phát hành

Mỗi phiên bản có một tệp `<phiên bản>.md`: có gì mới, dành cho ai, xem hướng dẫn ở đâu. Bản đã phát hành thì không sửa.

## Cách đánh số

Phiên bản có dạng `<lớn>.<tính năng>.<sửa>`. `pnpm release` tự tính từ các mẩu ghi chú:

| Tăng số | Khi nào |
|---|---|
| Lớn (`1.0.0`) | Cách dùng đổi hẳn, hoặc bản đầu tiên dùng được tại quán. Chọn bằng `--major` |
| Tính năng (`0.2.0`) | Có ít nhất một mẩu loại `Mới` |
| Sửa (`0.1.1`) | Chỉ có `Cải tiến`, `Sửa lỗi`, `Nội bộ` |

## Mỗi PR thêm một mẩu ghi chú

PR vào `dev` đổi phần người dùng thấy thì thêm **một tệp mới** `docs/releases/next/<slug>.md`:

```
# Quản lý tài khoản nhân viên

- Loại: Mới
- Vai trò: Chủ quán
- Spec: 01
- Hướng dẫn: docs/guide/owner.md#thêm-tài-khoản

Thêm nhân viên bằng email, đổi vai trò, khóa và mở khóa tài khoản.
```

- **Loại:** `Mới`, `Cải tiến`, `Sửa lỗi`, `Nội bộ`.
- **Vai trò:** Tất cả, Chủ quán, Nhân viên. Loại `Nội bộ` không cần.
- **Spec:** số spec trong `docs/features/`, nhiều spec thì cách nhau bằng dấu phẩy. Không theo spec nào thì ghi `Không có`.
- **Hướng dẫn:** bắt buộc với loại `Mới`, trỏ đúng mục trong `docs/guide/`.
- Mô tả viết cho người dùng: họ làm được gì, không kể cách làm bên trong.

`scripts/check-docs.mjs` kiểm các điều trên.

## Khi phát hành

1. Trên `dev` mới nhất: `pnpm release --preview` để xem số phiên bản và các thay đổi đang chờ.
2. Nhánh `chore/release-<phiên bản>`: chạy `pnpm release "<tên phiên bản>"`, commit, PR vào `dev`. Từ lúc này không gộp thêm PR vào `dev` cho đến khi phát hành xong.
3. `pnpm release --pr` tạo PR `dev` → `main`, có danh sách thay đổi, migration và biến môi trường mới, theo mẫu PR của repo. Điền tiếp chỗ lệnh nhắc. Đặt các biến đó ở Vercel trước khi merge.
4. Chủ dự án nhắn **LGTM**. Merge bằng **merge commit**, giữ nhánh `dev`. GitHub Actions deploy (`docs/06-DEPLOY.md`).
5. Deploy xanh: `pnpm release --tag` tạo tag và GitHub Release. Lệnh dừng khi bản đang chạy chưa có phiên bản này.

CI báo đỏ ở PR vào `main` khi nhánh nguồn sai, còn mẩu chưa gộp, chưa có phiên bản mới, hoặc `main` có bản sửa gấp mà `dev` chưa có (`scripts/ci-release-pr.sh`).

### Một phiên bản tại một thời điểm

Mỗi thời điểm chỉ có **một** phiên bản chờ phát hành và **một** PR `dev` → `main`. Phiên bản được coi là phát hành xong khi đã deploy và có tag.

- Đang có phiên bản chờ thì PR khác ở lại nhánh của nó, merge vào `dev` sau khi phát hành xong.
- Chủ dự án muốn đưa thêm thay đổi vào bản đang chờ thì gộp vào **chính bản đó**: merge vào `dev`, đưa mẩu ghi chú của bản đang chờ trở lại `next/`, xóa tệp phiên bản cũ, chạy lại `pnpm release`. Số phiên bản tính lại theo bảng ở trên, số cũ bỏ.
- Dùng tiếp PR `dev` → `main` đang mở: đổi tiêu đề và mô tả theo `pnpm release --pr --preview`, rồi xin LGTM lại.
- Cần sửa gấp bản đang chạy thì phát hành bản sửa gấp trước, gộp ngược vào `dev`, rồi mới phát hành tiếp bản đang chờ.

### Sửa gấp

1. Nhánh `hotfix/<slug>` tách từ `origin/main`: sửa, thêm mẩu ghi chú, chạy `pnpm release "<tên>"`.
2. PR vào `main`, LGTM, squash, chờ deploy, `pnpm release --tag`.
3. Gộp ngược ngay: `gh pr create --base dev --head main`, merge bằng **merge commit**, không xóa `main`.

## Các phiên bản

| Phiên bản | Ngày | Bản sửa cho | Nội dung chính |
|---|---|---|---|
| [0.4.0](0.4.0.md) | 01/01/2027 |  | Trang chủ và sơ đồ trên điện thoại |
| [0.3.1](0.3.1.md) | 01/01/2027 | [0.3.0](0.3.0.md) | Đường dẫn trang có ở mọi trang |
| [0.3.0](0.3.0.md) | 01/01/2027 |  | Giữ chỗ, sơ đồ quán, bảng giá |
| [0.2.0](0.2.0.md) | 01/01/2027 |  | Nhật ký email, thương hiệu PITSTOP |
| [0.1.1](0.1.1.md) | 01/01/2027 | [0.1.0](0.1.0.md) | Sửa bước deploy |
| [0.1.0](0.1.0.md) | 01/01/2027 |  | Nền tảng: tài khoản, phân quyền, nhật ký |
