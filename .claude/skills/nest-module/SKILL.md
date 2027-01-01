---
name: nest-module
description: Tạo hoặc mở rộng module/API NestJS trong apps/api theo Clean Architecture của Study Cafe (shared → domain → port → command/query → adapter → controller → wiring → test). Dùng khi làm API cho một spec đã APPROVED.
---

# Tạo / mở rộng module NestJS

**Điều kiện:** spec `APPROVED` trong `docs/features/`; module có trong danh sách ở `docs/02-ARCHITECTURE.md` §3.1.

1. Đọc `docs/03-API-PLAYBOOK.md`, `.claude/rules/backend.md`, `.claude/rules/api-contract.md`, spec.
2. Đọc module `accounts` (đọc) và `auth` (ghi) làm mẫu. **Không chép rồi đổi tên hàng loạt.**
3. Làm theo thứ tự, từ trong ra ngoài:
   1. Contract ở `packages/shared`: schema, mã lỗi, enum, quyền, route
   2. Domain: entity, machine, luật, lỗi → **test ngay**
   3. Port ở `application/ports/`: RepositoryPort (ghi), ReadPort (đọc)
   4. Use case ở `application/<x>.use-cases.ts`: mỗi việc ghi một class `XxxCommand`, đọc gom `XxxQueries`; chỉ đọc thì `<x>.queries.ts` → test với port giả
   5. Adapter ở `infrastructure/persistence/` và mapper
   6. Controller ở `presentation/`, khai báo quyền cho từng endpoint
   7. Nối port với adapter trong `<m>.module.ts`; xuất public API ở `index.ts`; module mới thì thêm vào `API_MODULES`
   8. E2E: thành công, 403, 404, 409 (nếu có)
4. Đổi dữ liệu → `docs/04-DATA-MODEL.md` và migration mới.
5. Chạy lint, typecheck, test; gọi thử thật bằng tài khoản mẫu.
6. Chạy skill `done-checklist`.
