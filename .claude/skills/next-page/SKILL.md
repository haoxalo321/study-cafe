---
name: next-page
description: Tạo màn hình / feature trong apps/web (Next.js) theo kiến trúc Study Cafe. Dùng khi làm giao diện cho một spec đã APPROVED và API tương ứng đã có.
---

# Tạo màn hình Next.js

**Điều kiện:** spec `APPROVED`, API đã có (hoặc contract đã chốt trong `packages/shared`).

1. Đọc `.claude/rules/frontend.md`, `.claude/rules/ui-wording.md`, `docs/design/theme.md`, mục Màn hình trong spec.
2. Tìm khối có sẵn trong bảng "Khối dùng chung" và `src/features/*`. Thiếu thì xem Inter-Ship có chưa.
3. Làm theo thứ tự:
   1. `src/config/routes.ts`: đường dẫn trang
   2. `messages/vi/<nhóm>.json`, `messages/en/<nhóm>.json` và khai báo ở `src/lib/i18n/messages.ts`
   3. `src/features/<domain>/api/` → `hooks/` → `components/` → `index.ts`
   4. `src/app/[locale]/(app)/<route>/page.tsx`: chỉ ghép component
   5. `src/config/navigation.ts`: mục menu kèm `permission`
   6. `node scripts/check-i18n-pages.mjs --fix`
4. Đủ trạng thái đang tải, trống, lọc không thấy, lỗi.
5. Ẩn hiện nút bằng `usePermission`. Không coi đây là bảo mật.
6. Chạy lint, typecheck, `pnpm test:ui`. Luồng mới thì thêm bài ở `apps/web/e2e/flows/`. Mở trang bằng tài khoản mẫu của từng vai trò, ở 1440, 820 và 390 px.
7. Chạy skill `done-checklist`.
