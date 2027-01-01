# Thiết kế database (áp dụng cho mọi bảng)

> Chép từ Inter-Ship, bỏ phần nhiều trường. Ý nghĩa từng bảng: `docs/04-DATA-MODEL.md`.
> Máy kiểm DB-2 đến DB-7 trên database thật: `apps/api/test/database-rules.e2e-spec.ts`. Migration nguy hiểm: `scripts/check-migrations.mjs`.

## Quy tắc

| Mã | Quy tắc |
|---|---|
| DB-1 | **Một dữ kiện lưu một chỗ.** Đọc được từ bảng khác bằng khóa ngoại thì không lưu thêm bản nữa |
| DB-2 | Cột tham chiếu nào cũng có **khóa ngoại**, ghi rõ `onDelete` |
| DB-3 | Mốc thời gian: `@db.Timestamptz(3)`. Ngày lịch: `@db.Date`. Điểm, tiền: `Decimal`, riêng tiền đồng là số nguyên `Int`. Không dùng `float`, `money`, `char(n)`, `json` |
| DB-4 | Bảng nào cũng có khóa chính (`uuid(7)` hoặc khóa ghép tự nhiên) và `createdAt`. Bảng sửa được có `updatedAt` |
| DB-5 | Khóa ngoại nào cũng có **index bắt đầu bằng cột đó** |
| DB-6 | Không có index thừa: index `(a)` thừa khi đã có `(a, b)` |
| DB-7 | Cột chép từ bảng cha để lọc cho nhanh phải do **database giữ khớp**: khóa ngoại nhiều cột `ON UPDATE CASCADE` |
| DB-8 | Luật về dữ liệu đặt ở database: `UNIQUE`, `CHECK`, `NOT NULL`. Bảng xóa mềm dùng unique một phần `WHERE deleted_at IS NULL` |
| DB-9 | Migration chỉ thêm. Đổi tên, xóa, đổi kiểu làm hai lần deploy |
| DB-10 | Bảng tăng mãi (nhật ký, hàng đợi, thông báo) ghi rõ **giữ bao lâu và ai dọn** ngay trong spec tạo ra nó |

## Khi nào được lưu lặp

| Trường hợp | Được không |
|---|---|
| Lọc theo bảng cha mà không phải nối bảng | Được, nếu theo DB-7 |
| Ảnh chụp tại một thời điểm: giá món lúc gọi, tên combo lúc bán, số tiền trên hóa đơn | Được: đây là dữ kiện khác. Ghi rõ "chép lúc …" ở `docs/04-DATA-MODEL.md` |
| Số đếm, tổng, trạng thái tính được | Không. Đếm khi đọc; chậm thì đo trước rồi viết spec tối ưu |
| Lưu cho tiện hiển thị | Không |

## Làm thế nào

Khóa ngoại nhiều cột, ví dụ món chép `categoryId` của nhóm cha:

```prisma
model Parent {
  @@unique([id, categoryId])
}
model Child {
  parent Parent @relation(fields: [parentId, categoryId], references: [id, categoryId], onUpdate: Cascade, onDelete: Restrict)
}
```

- Cột tham chiếu để trống được và `onDelete: SetNull` → sửa SQL thành `ON DELETE SET NULL ("cột_tham_chiếu")`, nếu không PostgreSQL xóa trắng cả cột chép.
- `updateMany` trên bảng cha đổi luôn bảng con → đếm số dòng **trước** khi chuyển.
- Bảng nhỏ ghi rất nhiều vẫn cần index theo DB-5: thiếu thì mỗi lần xóa dòng cha phải đọc cả bảng con.
- Trùng tên cột với bảng cha nhưng khác nghĩa → thêm vào `DIFFERENT_MEANING` trong tệp test, kèm lý do. Không thêm để "cho xanh".
- Bảng đã lớn: `CREATE INDEX CONCURRENTLY` (tệp migration riêng, không nằm trong transaction); khóa ngoại thêm `NOT VALID` rồi `VALIDATE CONSTRAINT`.
- Bảng có dữ liệu người dùng sửa được → `SELECT enable_audit('tên_bảng')` ở cuối migration. Thêm cột vào bảng đó thì gọi lại, và thêm tên cột vào `audit-log.json` ở cả hai ngôn ngữ (ADR-011). Không cần ghi thì nêu lý do trong `apps/api/test/audit-log.e2e-spec.ts`.
- Bảng chỉ tăng → thêm vào `RETENTION` ở `apps/api/src/core/database/data-retention.ts`.
- Email lưu chữ thường, có `CHECK` ở database.
