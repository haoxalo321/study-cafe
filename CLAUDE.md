# PITSTOP: luật gốc cho AI agent

Giữ file này NGẮN. Chi tiết nằm trong `docs/` và `.claude/rules/`.

## 1. Dự án là gì

Phần mềm quản lý **một** không gian làm việc và học tập tính tiền theo giờ, có phục vụ đồ uống: chỗ ngồi, tính giờ, menu, tính tiền. Người dùng: chủ quán và nhân viên, dùng máy tính bảng ở quầy và điện thoại. Giao diện tiếng Việt và tiếng Anh. Dự án luyện tập, chỉ dùng gói miễn phí.

Tên sản phẩm là **PITSTOP**. Repo, database và hai project Vercel giữ tên kỹ thuật `study-cafe*`, không đổi theo.

Repo này **công khai** và tách riêng khỏi Inter-Ship. Bộ khung chép từ Inter-Ship (ADR-009): chỉ đọc và chép từ nhánh `main` (`git show origin/main:<tệp>`), **không sửa gì ở đó**.

## 2. Đọc gì trước khi làm

| Khi làm việc | Bắt buộc đọc |
|---|---|
| Bất kỳ task nào | `docs/01-ROADMAP.md`, file mới nhất trong `docs/progress/` |
| Tính năng mới | `docs/00-PRODUCT.md`, spec trong `docs/features/`, skill `feature-spec` |
| Đụng dữ liệu | `docs/04-DATA-MODEL.md`, `docs/05-GLOSSARY.md`, `.claude/rules/database.md` |
| Làm 1 API, không biết đặt file ở đâu | `docs/03-API-PLAYBOOK.md` |
| `apps/api/**` | `docs/02-ARCHITECTURE.md`, `.claude/rules/backend.md`, `.claude/rules/api-contract.md` |
| `apps/web/**` | `.claude/rules/frontend.md`, `docs/design/theme.md` |
| Viết test | `.claude/rules/testing.md` |
| Đặt câu chữ | `.claude/rules/ui-wording.md` |
| Commit, PR, quy trình | `.claude/rules/workflow.md` |
| Đổi phần người dùng thấy, phát hành | `docs/releases/README.md`, `docs/guide/README.md` |
| Deploy, biến môi trường, hệ thống đang lỗi | `docs/06-DEPLOY.md`, `docs/07-INCIDENTS.md` |
| Mọi code | `.claude/rules/no-magic-strings.md`, `.claude/rules/reuse.md`, `.claude/rules/quality-gate.md` |
| Quyết định kiến trúc, thư viện | `docs/decisions/README.md` |

## 3. Stack

- Monorepo pnpm: `apps/web` (Next.js 16), `apps/api` (NestJS 12, ESM), `packages/shared`. Cả hai chạy trên Vercel, database Neon.
- PostgreSQL 16, Prisma 7, zod 4, Tailwind 4, shadcn/ui, next-intl, Vitest, Playwright.
- Phiên bản mới hơn kiến thức huấn luyện của AI → đọc `apps/api/AGENTS.md`, `apps/web/AGENTS.md` và docs đi kèm package trước khi viết code.

## 4. Luật cứng

1. **Không tự chế.** Thư viện, pattern, thư mục, module, entity, role, quyền, trạng thái mới phải có trong docs. Cần thì hỏi chủ dự án → ADR → mới làm. ADR `PROPOSED` thì chưa được dùng.
2. **Không làm ngoài phiên bản đang mở** trong roadmap. Ý hay ghi vào "Để sau".
3. **Spec trước, code sau.** Spec chưa `APPROVED` thì không code.
4. **Dùng lại khung trước.** Giao diện ghép từ component chung, không vẽ riêng. Thiếu thì xem Inter-Ship có chưa.
5. **Mỗi endpoint khai báo quyền** (`@RequirePermission`, `@SignedIn`, `@Public`). Kiểm quyền, không so tên vai trò.
6. **Contract đặt ở `packages/shared`**, không khai báo lặp ở web và api.
7. Code bằng tiếng Anh theo `docs/05-GLOSSARY.md`. Chữ hiển thị nằm trong tệp câu, **đủ tiếng Việt và tiếng Anh**.
8. **Không bịa** API, field, hành vi. Không chắc thì đọc code hoặc hỏi.
9. **Repo công khai:** không commit secret, `.env`, email cá nhân, tên và logo của quán khác, dữ liệu khách. Tên và logo PITSTOP được phép (chủ dự án đồng ý ngày 2027-01-01).
10. Không tự commit, push, tạo PR khi chưa được yêu cầu. Mọi thay đổi qua PR vào `dev`. `dev` → `main` chỉ khi chủ dự án nhắn **LGTM**, mỗi thời điểm chỉ một phiên bản chờ phát hành. AI không bao giờ tự comment `LGTM`.
11. Ngoại lệ của công cụ kiểm tra phải ghi lý do: `// check-allow <luật>: <lý do>`.
12. **Soát 8 tiêu chí ở cả web và API trước khi báo xong**: mở rộng được, code sạch, không lặp code, không magic string, đúng mẫu, lựa chọn tốt nhất sau khảo sát, hiệu năng, trải nghiệm người dùng (`.claude/rules/quality-gate.md`).

## 5. Quy trình mỗi task

1. Đọc roadmap và nhật ký mới nhất → xác định task.
2. Thiếu spec → viết spec, dừng chờ duyệt.
3. Code theo quy tắc → viết test → lint, typecheck, test.
4. Soát 8 tiêu chí, chạy skill `done-checklist`, mở trình duyệt kiểm thật.
5. Thêm một file vào `docs/progress/`.

## 6. Lệnh

Cần Node 22, pnpm (qua corepack), Docker. Cài lần đầu: `README.md`.

```bash
pnpm dev            # web :3100, api :4100
pnpm lint           # linter và mọi công cụ kiểm tra của dự án
pnpm lint:arch      # ranh giới tầng, module
pnpm typecheck
pnpm test           # unit
pnpm test:e2e       # e2e API trên database riêng
pnpm test:ui        # test giao diện bằng Chrome, hệ thống riêng, tự dọn
pnpm test:spec 03   # mọi test của một spec, ra báo cáo
pnpm build
pnpm db:migrate     # sau khi sửa schema.prisma
pnpm db:seed        # dữ liệu mẫu, chỉ ở máy
pnpm check:services # thử Gmail, kho tệp bằng giá trị trong .env
pnpm release --preview   # các thay đổi chờ phát hành
```

- Swagger khi chạy ở máy: http://localhost:4100/api/v1/docs
- `prisma migrate reset` xóa dữ liệu → phải hỏi trước.
