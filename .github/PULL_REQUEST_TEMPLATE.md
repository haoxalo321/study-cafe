<!--
Tiêu đề PR theo Conventional Commits: `<type>(<scope>): <việc làm>`, thành tiêu đề commit trên `dev`.
Nhánh đích là `dev`. PR phát hành `dev` → `main` tạo bằng `pnpm release --pr`.
Giữ đủ các mục. Mục không áp dụng thì ghi "Không có". Repo công khai: không dán secret, mật khẩu, dữ liệu cá nhân.
-->

## Mục đích

<!-- 1 đến 3 câu: vấn đề gì, vì sao cần làm. -->

- Spec: <!-- docs/features/<tệp>.md, hoặc "Không có" kèm lý do -->

## Thay đổi

<!-- Gạch đầu dòng theo kết quả, không liệt kê từng tệp. -->

-

## Ảnh hưởng

| Phần | Có / Không | Chi tiết |
|---|---|---|
| API (contract, phân quyền) | | |
| Database (migration) | | |
| Giao diện web | | |
| Biến môi trường, secret, cài đặt bên ngoài | | |
| CI, deploy, quy trình | | |

## Kiểm chứng

<!-- Chỉ ghi việc đã chạy thật và kết quả. Đổi giao diện thì kèm ảnh. -->

- Chưa kiểm được: <!-- nêu rõ, hoặc "Không có" -->

## Rủi ro và cách quay lui

-

## Checklist

- [ ] 1 PR = 1 task, đúng spec đã duyệt
- [ ] Migration (nếu có) chỉ thêm
- [ ] Tài liệu liên quan và một tệp trong `docs/progress/`
- [ ] Đổi phần người dùng thấy → có mẩu ghi chú trong `docs/releases/next/`
