# Workflow rules (git, commit, phạm vi thay đổi)

## Phạm vi

- Mỗi thay đổi giải quyết **1 task** trong roadmap. Không tiện tay refactor chỗ khác; thấy vấn đề → ghi ở dòng "Vướng" trong file `docs/progress/` của PR.
- Không đổi tên, di chuyển file hàng loạt khi chưa được yêu cầu.
- Không xóa code hoặc file mà không hiểu vì sao nó tồn tại.

## Khi nào phải dừng và hỏi chủ dự án

- Cần thư viện, entity, role, quyền, trạng thái, module chưa có trong docs.
- Spec mơ hồ hoặc mâu thuẫn với docs.
- Thay đổi ảnh hưởng contract API đã dùng ở phiên bản trước.
- Thao tác khó hoàn tác: xóa dữ liệu, đổi migration cũ, force push.

## Git (ADR-005)

- Nhánh: `feat/<slug>`, `fix/<slug>`, `chore/<slug>`, `docs/<slug>` tách từ `origin/dev`; `hotfix/<slug>` tách từ `origin/main`.
- Conventional Commits: `feat(accounts): thêm khóa tài khoản`. Scope = tên module (`auth`, `accounts`, `web`, `shared`, `docs`...).
- **Repo công khai.** Không commit `.env`, secret, email cá nhân, tên và logo của quán khác, dữ liệu khách. Tên và logo PITSTOP được phép. Commit dùng email ẩn của GitHub.
- Chỉ commit, push, tạo PR khi chủ dự án yêu cầu.

| | PR vào `dev` | PR vào `main` |
|---|---|---|
| Ý nghĩa | Task đã xong, chờ phát hành | Phát hành, merge là deploy |
| Từ nhánh | `feat/*`, `fix/*`, `chore/*`, `docs/*` | Chỉ `dev` hoặc `hotfix/*` |
| Điều kiện merge | Kiểm tra xanh | Kiểm tra xanh **và** chủ dự án nhắn **LGTM** |
| Cách merge | Squash, xóa nhánh | `dev`: merge commit, **giữ nhánh**. `hotfix/*`: squash, rồi gộp ngược `main` vào `dev` |

- **Không push thẳng `dev`, `main`**, kể cả tài liệu. Máy chặn bằng hook `scripts/git-hooks/pre-push`, cài theo lệnh ở đầu file đó. `--no-verify` chỉ khi khẩn cấp **và** chủ dự án đồng ý cho lần đó.
- Tạo PR bằng `gh pr create --base dev`. 1 PR = 1 task, tiêu đề theo Conventional Commits.
- Push thêm commit sau LGTM → xin LGTM lại.
- **Mỗi thời điểm chỉ có một phiên bản chờ phát hành**, với một PR `dev` → `main`. Không gộp ghi chú cho phiên bản tiếp theo khi phiên bản trước chưa chạy thật (`docs/releases/README.md` §Một phiên bản tại một thời điểm).
- **AI agent không bao giờ comment `LGTM` trên GitHub**: agent dùng tài khoản của chủ dự án nên trông như chủ dự án duyệt.
- **"Kiểm tra xanh"** = check `Release gate` của PR (`.github/workflows/ci.yml`).
- Mô tả PR theo `.github/PULL_REQUEST_TEMPLATE.md`. `gh pr create --body` không tự nạp mẫu → điền rồi truyền bằng `--body-file`.
- Phát hành và sửa gấp theo `docs/releases/README.md`, chỉ khi chủ dự án yêu cầu. Cấu hình deploy: `docs/06-DEPLOY.md`.

## Cập nhật tài liệu (cùng thay đổi với code)

| Thay đổi | Cập nhật |
|---|---|
| Bảng, cột, enum | `docs/04-DATA-MODEL.md` (máy kiểm `doc-model`) |
| Quyết định kỹ thuật, thư viện | file mới trong `docs/decisions/` và dòng trong mục lục |
| Xong task | `docs/01-ROADMAP.md` |
| Mỗi PR | file mới trong `docs/progress/` |
| Thuật ngữ mới | `docs/05-GLOSSARY.md` |
| Biến môi trường | `apps/api/.env.example` (máy kiểm `doc-env`). Production cần đặt thì thêm vào `docs/06-DEPLOY.md` |
| Người dùng thấy khác đi | mẩu ghi chú trong `docs/releases/next/`, và `docs/guide/` khi có tính năng mới, đổi tên nút, menu (máy kiểm `release-missing`, `guide-text`) |
| README | Không chép danh sách hay đổi, chỉ trỏ nguồn sự thật (máy kiểm `readme-drift`) |
