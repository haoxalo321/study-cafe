---
name: done-checklist
description: Checklist bắt buộc trước khi báo một task PITSTOP là hoàn thành. Dùng sau khi code xong bất kỳ task nào.
---

# Done checklist

Kiểm từng mục, báo kết quả thật (mục nào không đạt thì nói rõ).

## Phạm vi

- [ ] Task thuộc phiên bản đang mở trong `docs/01-ROADMAP.md`
- [ ] Đúng spec đã APPROVED, không thêm tính năng ngoài spec
- [ ] Không có thư viện, entity, role, quyền, trạng thái, module mới ngoài docs (hoặc đã có ADR ACCEPTED)

## 8 tiêu chí

- [ ] Đã đọc lại toàn bộ phần vừa viết ở web và API theo `.claude/rules/quality-gate.md`, sửa hết chỗ chưa đạt hoặc ghi lý do
- [ ] Báo cáo nêu: soát ra gì, đã sửa gì, còn gì chưa đạt

## Code

- [ ] Dependency Rule: `domain/` thuần; `application/` chỉ phụ thuộc port; chỉ `<m>.module.ts` nối port với adapter
- [ ] Luật nghiệp vụ trong entity/machine, không ở command/controller, không chép ở 2 nơi
- [ ] Import module khác chỉ qua `index.ts`; không phụ thuộc vòng
- [ ] Mỗi endpoint có đúng một trong `@RequirePermission`, `@SignedIn`, `@Public`
- [ ] Không so tên vai trò ngoài `role-permissions.ts`
- [ ] Không nhớ dữ liệu trong bộ nhớ tiến trình, không tiến trình nền (API chạy trên Vercel)
- [ ] Đổi trạng thái: entity → update có điều kiện. Unique dựa DB constraint
- [ ] Bảng, cột, index theo `.claude/rules/database.md`; tiền là số nguyên đồng
- [ ] Danh sách phân trang, không N+1
- [ ] Type, schema, enum dùng chung ở `packages/shared`; không magic string; đã tìm cái có sẵn trước khi viết
- [ ] Tên theo `docs/05-GLOSSARY.md`; câu chữ nằm trong tệp câu, theo `ui-wording.md`
- [ ] Response và lỗi đúng envelope trong `api-contract.md`
- [ ] Không `console.log`, không code chết
- [ ] Repo công khai: không secret, email cá nhân, tên hoặc logo quán thật, dữ liệu khách

## Kiểm chứng

- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build` đạt; có sửa web hoặc contract thì thêm `pnpm test:ui`
- [ ] Có test thiếu quyền cho endpoint mới
- [ ] Spec xong thì có bảng test case và `pnpm test:spec <số>` xanh (skill `test-spec`)
- [ ] Đã mở trình duyệt bằng tài khoản mẫu của từng vai trò liên quan, ở 1440, 820 (máy tính bảng) và 390 px

## Tài liệu

- [ ] `docs/01-ROADMAP.md`, `docs/04-DATA-MODEL.md`, `docs/05-GLOSSARY.md` nếu có thay đổi
- [ ] ADR mới trong `docs/decisions/` và mục lục, nếu có quyết định
- [ ] Spec đổi `Trạng thái: DONE` khi mọi mục nghiệm thu đạt
- [ ] Thêm một file vào `docs/progress/`
