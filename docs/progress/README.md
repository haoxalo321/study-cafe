# Nhật ký bàn giao

Mỗi PR **thêm một file mới** vào thư mục này, không sửa file của PR khác.

- Tên file: `YYYY-MM-DD-<slug>.md`, slug kebab-case không dấu.
- Dòng đầu: `# YYYY-MM-DD: <tóm tắt>`, cùng ngày với tên file.
- Ngắn gọn, đúng sự thật. Thấy lỗi ngoài phạm vi task thì ghi ở dòng **Vướng**, không tự sửa.

```bash
ls -r docs/progress | head         # các mục mới nhất
```

## Mẫu

```
# YYYY-MM-DD: <tóm tắt>

- Spec: ...
- Đã xong: ...
- Kiểm: đã chạy gì, kết quả; phần nào chưa kiểm
- **Vướng:** ...
- Bước tiếp theo: ...
```

Mục nào không có thì bỏ dòng đó.
