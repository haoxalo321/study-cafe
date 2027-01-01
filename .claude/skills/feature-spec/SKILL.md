---
name: feature-spec
description: Viết spec cho một việc của Study Cafe trước khi code. Dùng khi bắt đầu task mới chưa có file trong docs/features/, hoặc khi được yêu cầu "viết spec", "phân tích tính năng".
---

# Viết spec

1. Đọc `docs/01-ROADMAP.md` → xác nhận tính năng thuộc **phiên bản đang mở** hoặc mục đề xuất. Không thuộc → dừng, báo chủ dự án.
2. Đọc `docs/00-PRODUCT.md`, `docs/04-DATA-MODEL.md`, `docs/05-GLOSSARY.md`.
3. **Khảo sát trước.** Xem ít nhất hai phần mềm thật cùng loại (phần mềm bán hàng cho quán, phần mềm tính giờ) và design system lớn nếu có màn hình mới. Ghi nguồn vào `docs/research/<slug>.md`.
4. Chép `docs/features/_TEMPLATE.md` → `docs/features/<số>-<slug>.md`, số kế tiếp. Điền đủ các mục, không áp dụng thì ghi "Không có".
   - Phân quyền: theo **quyền**, ghi vai trò nào có. Chỉ có hai vai trò `OWNER`, `STAFF`.
   - Luật: bảng `| BR-n | ... |`, mỗi dòng một luật kiểm thử được.
   - Màn hình: dùng khối trong `.claude/rules/frontend.md`, không vẽ riêng.
   - API theo `.claude/rules/api-contract.md`. Bảng theo `.claude/rules/database.md`, ghi giữ bao lâu.
   - Điểm chưa rõ → mục "Câu hỏi mở", không đoán.
5. Đặt `Trạng thái: DRAFT`. Trình bày tóm tắt và câu hỏi mở.
6. **Dừng. Không code** cho tới khi chủ dự án duyệt → đổi `Trạng thái: APPROVED`, ghi ngày.
