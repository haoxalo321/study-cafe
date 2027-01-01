---
name: test-spec
description: Đọc một spec của Study Cafe, viết test case, viết bài test tự động, chạy và ra báo cáo. Dùng khi code xong một spec, khi được yêu cầu "test kỹ", "viết test case", "/test-spec <số>".
---

# Test theo spec

Đầu vào: số spec (ví dụ `3`, hoặc `03`). Đầu ra: `docs/test-cases/<số>-<tên>.md`, bài test mang mã `[TC-<số>-<nn>]`, báo cáo `test-results/spec-<số>/report.html`.

## 1. Viết test case từ spec, không nhìn code

Giao cho một agent riêng (`general-purpose`). Chỉ đưa spec và `docs/05-GLOSSARY.md`, dặn **không đọc code**: người viết test đọc code trước thì dễ viết theo cái code đang làm, bỏ sót chỗ code làm sai spec.

Mẫu tệp:

```markdown
# Test case: <tên> (spec <số>)

| Mã       | Quy tắc    | Tình huống | Kết quả mong đợi | Cách kiểm |
| -------- | ---------- | ---------- | ---------------- | --------- |
| TC-03-01 | BR-1, NT-2 | ...        | ...              | API       |

- Không kiểm BR-9: <lý do>
```

- `Quy tắc`: `BR-n`, hoặc tiêu chí nghiệm thu theo thứ tự trong spec: `NT-n`.
- `Cách kiểm`: `Unit` (luật, tính toán), `API` (quyền, giao dịch), `UI` (luồng trên màn hình), `Tay` (việc máy không kiểm được; nêu cách kiểm). Chọn tầng thấp nhất kiểm được (`.claude/rules/testing.md`).
- Với mỗi quy tắc, xét đủ: đúng luồng · sai quyền (vai trò còn lại, chưa đăng nhập) · giá trị biên (0, đúng ngưỡng, quá ngưỡng 1) · trống hoặc rất dài · làm hai lần, hai người cùng lúc · lỗi giữa chừng.
- Kết quả mong đợi phải cụ thể: con số, mã lỗi, chữ hiển thị.

Đọc lại bảng: thiếu, trùng, mơ hồ thì sửa. Spec mơ hồ thì hỏi chủ dự án, không tự đoán.

## 2. Viết bài test

- Theo `.claude/rules/testing.md`. Mã nằm trong tên bài: `it('[TC-03-03] ...')`. Bài có sẵn đã kiểm đúng việc đó thì thêm mã vào tên, không viết lại. Mã trong dòng ghi chú không tính.
- `node scripts/test-spec.mjs --check` cho đến khi hết báo thiếu.

## 3. Chạy và xử lý bài đỏ

`pnpm test:spec <số>`. Với mỗi bài đỏ, tìm nguyên nhân trước khi sửa:

| Nguyên nhân | Xử lý |
|---|---|
| Phần mềm làm sai spec | Sửa phần mềm |
| Bài test tìm sai nút, chờ sai chỗ | Sửa cách tìm, cách chờ |
| Spec sai hoặc mâu thuẫn | Dừng, hỏi chủ dự án |

**Không được** đổi kết quả mong đợi, bỏ bớt kiểm tra, dùng `skip` / `fixme` hoặc tăng thời gian chờ để bài test xanh. Bài bị bỏ qua được báo cáo tính là không đạt.

Bài mới phải từng đỏ: với quy tắc quan trọng (quyền, tính tiền, mất dữ liệu), tạm làm hỏng đoạn code đó, xem bài có đỏ không, rồi trả lại.

## 4. Kiểm giao diện (bắt buộc khi spec có màn hình)

Test tự động không thấy giao diện xấu hay khó dùng. Mở từng màn hình mới, chụp ảnh ở ba cỡ (1440, 820, 390) và xem. Mỗi mục không đạt thì sửa rồi chụp lại.

- **Bố cục:** thẳng hàng, không tràn, nút không xếp thành nhiều hàng, không có khoảng trống lớn vô cớ.
- **Trạng thái:** đang tải (khung chờ, không nhảy chỗ), trống, lỗi, một dòng, rất nhiều dòng, chữ rất dài.
- **Thứ bậc:** một nút chính mỗi màn hình; số liệu và việc cần làm nổi hơn phần phụ.
- **Thao tác:** nút tìm thấy ngay, không ẩn sau thao tác khác; việc không hoàn tác được thì hỏi lại; xong thì có thông báo.
- **Bàn phím:** đi hết bằng Tab, thấy rõ đang ở đâu, Esc đóng hộp thoại, đóng xong con trỏ về chỗ cũ.
- **Chữ:** đúng `.claude/rules/ui-wording.md`, không phơi chữ giải thích.
- **Nhất quán:** cùng việc thì cùng component, cùng tên với màn hình khác.
- **Mẫu tốt:** component dùng chung hoặc màn hình mới đã khảo sát chưa (`.claude/rules/frontend.md` §Component)?

## 5. Người mới dùng thử (bắt buộc khi spec có màn hình)

Người viết code đã biết phải nhấn vào đâu nên không thấy chỗ khó hiểu. Sau khi mục 3, 4 đạt, chạy bản thử trên máy rồi giao cho **một agent mới**, khác agent viết test case ở mục 1:

- Chỉ đưa spec, `ui-wording.md`, địa chỉ web và tài khoản mẫu. Không cho đọc code, không nói trước chỗ nghi có lỗi.
- Yêu cầu dùng hết các luồng như người lần đầu thấy phần mềm: nhập sai, nhấn đúp, quay lại, tải lại, địa chỉ không tồn tại, vai trò không có quyền, ba cỡ màn hình, chỉ dùng bàn phím.
- Mỗi lỗi có cách làm lại và ảnh, chia ba mức: nặng, vừa, nhẹ. Nói rõ phần chưa thử được.

Tự làm lại từng lỗi trước khi sửa: agent cũng có thể báo nhầm. Sửa hết lỗi nặng và vừa, thêm bài test cho lỗi đã sửa. Lỗi không sửa thì ghi lý do trong báo cáo.

## 6. Báo cáo

Số test case đạt / tổng, lỗi đã tìm ra và đã sửa (tách riêng lỗi do người dùng thử phát hiện), việc phải kiểm tay, việc chưa kiểm được. Kèm đường dẫn báo cáo.
