---
paths:
  - 'apps/api/**'
  - 'apps/web/**'
  - 'packages/shared/**'
---

# API contract (dùng chung web ↔ api)

## URL

- Prefix `/api/v1`. Resource số nhiều, kebab-case: `/api/v1/accounts`, `/api/v1/accounts/:id`.
- Hành động không phải CRUD: `POST /api/v1/accounts/:id/lock`.
- Field JSON: camelCase.

## Method

| Hành động | Method | Status thành công |
|---|---|---|
| Danh sách, chi tiết | GET | 200 |
| Tạo | POST | 201 |
| Sửa một phần | PATCH | 200 |
| Xóa | DELETE | 204 |

## Response envelope

Một bản ghi:

```json
{ "data": { "id": "..." } }
```

Danh sách:

```json
{ "data": [ ... ], "meta": { "page": 1, "pageSize": 20, "total": 135 } }
```

Lỗi:

```json
{
  "error": {
    "code": "AUTH_INVALID_CREDENTIALS",
    "message": "...",
    "details": [{ "field": "email", "message": "..." }]
  }
}
```

- `code`: UPPER_SNAKE_CASE, tiền tố theo domain, ở `packages/shared/src/errors`.
- `message`: hiển thị được cho người dùng.
- Mọi response có header `X-Request-Id`; lỗi 500 và `SERVICE_BUSY` có thêm `error.meta.requestId` để tra log.

## HTTP status lỗi

`400` validate · `401` chưa đăng nhập · `403` thiếu quyền, hoặc yêu cầu do web khác gửi · `404` không tồn tại · `409` xung đột nghiệp vụ · `429` thử quá nhiều lần · `500` lỗi hệ thống · `503` `SERVICE_BUSY`, thử lại được.

## Sửa bản ghi nhiều người cùng sửa được

- Response có `version` (interface `Versioned`); web gửi lại qua option `version` của `apiRequest` (header `X-Record-Version`). Người khác đã sửa → 409 `STALE_VERSION`.

## Tạo bản ghi không có ràng buộc chống trùng

- Web gọi `apiCreate(url, body)`, tự gắn `Idempotency-Key`. **API chưa xử lý khóa này**: endpoint đầu tiên cần đến (ví dụ: tạo hóa đơn) thì bổ sung bảng và interceptor, theo cách của Inter-Ship.

## Query danh sách

`?page=1&pageSize=20&sort=createdAt:desc&search=...&<filter>=...`

### Số ở đầu trang danh sách: `GET <danh sách>/counts`

```json
{ "data": { "total": 12, "by": { "ACTIVE": 10, "LOCKED": 2 } } }
```

- Một lượt gọi cho mọi số của màn. **Không** gọi danh sách với `pageSize=1` nhiều lần để đếm.
- Nhận bộ lọc của danh sách, trừ trang, sắp xếp và chính bộ lọc đang đếm. Cùng quyền với danh sách.
- `list` và `counts` dùng chung một hàm dựng `where`, nên số trên thẻ luôn bằng `meta.total` khi nhấn.
- Đặt route `/counts` trước route `/:id`.

## Thay đổi contract

Sửa schema ở `packages/shared` trước, rồi api, rồi web, trong cùng một thay đổi.
