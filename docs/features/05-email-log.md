# Spec 05: Nhật ký email

- Phiên bản: 0.2.0
- Trạng thái: APPROVED (chủ dự án duyệt ngày 2027-01-01)
- Quyết định liên quan: ADR-008
- Khảo sát: mục 8

## 1. Mục tiêu

Nhân viên báo không nhận được email thì chủ quán tự xem được email đã gửi chưa, vì sao lỗi, và gửi lại ngay tại đó.

## 2. Phân quyền

| Quyền | Trong code | Chủ quán | Nhân viên |
|---|---|---|---|
| Xem nhật ký email | `LOG_VIEW` | Có | Không |
| Gửi lại email | `ACCOUNT_CREATE`, cùng quyền gửi lại lời mời ở spec 01 | Có | Không |

## 3. Luật

| Mã | Luật |
|---|---|
| BR-1 | Mỗi lần gửi là một dòng: người nhận, loại email, kết quả, lý do lỗi, thời gian. Không lưu nội dung và liên kết (ADR-008) |
| BR-2 | Gửi lại là gửi một email mới cùng loại, có liên kết mới, và thêm một dòng mới. Dòng cũ giữ nguyên |
| BR-3 | Chỉ gửi lại được email mới nhất của mỗi loại cho mỗi người, dù lần đó gửi được hay lỗi: email đã gửi vẫn có thể nằm trong Thư rác hoặc hết hạn |
| BR-4 | Email mời: chỉ khi tài khoản còn chờ đặt mật khẩu. Liên kết cũ hết tác dụng (spec 01 BR-3) |
| BR-5 | Email lấy lại mật khẩu: tài khoản không bị khóa. Tính chung giới hạn 3 email mỗi giờ (spec 01 BR-5) |
| BR-6 | Email báo đổi mật khẩu không gửi lại được: nó báo việc đã xảy ra vào một lúc nhất định |
| BR-7 | "Đã gửi" nghĩa là Gmail đã nhận để chuyển đi, không chắc người nhận đã thấy |

## 4. Màn hình

**Nhật ký email**, trong nhóm Quản trị, cùng khuôn với Nhật ký bảo mật: tìm theo tên, email, lọc theo loại, kết quả, khoảng ngày. Ô kết quả có thêm **Cần gửi lại**: email mới nhất của loại đó bị lỗi và còn gửi lại được (spec 10 BR-9). Mới nhất trên cùng. Dòng gửi lại được có nút **Gửi lại**.

## 5. API

| Method | Path | Quyền |
|---|---|---|
| GET | `email-logs` | `LOG_VIEW` |
| POST | `email-logs/:id/resend` | `ACCOUNT_CREATE` |

Gửi lại trả `{ sent }`. Dòng không còn gửi lại được thì 409, quá giới hạn mỗi giờ thì 429.

## 6. Dữ liệu

Dùng bảng `email_logs` đã có, giữ 90 ngày. Không đổi cấu trúc.

## 7. Nghiệm thu

- [ ] Gmail lỗi khi mời thì nhật ký có dòng lỗi kèm lý do, nhấn Gửi lại thì người nhận có email mới dùng được.
- [ ] Gửi lại email lấy lại mật khẩu, liên kết mới đặt được mật khẩu, lần thứ tư trong một giờ thì bị từ chối.
- [ ] Dòng cũ, email báo đổi mật khẩu, tài khoản bị khóa hoặc đã đặt mật khẩu: không có nút, gọi thẳng API thì bị từ chối.
- [ ] Nhân viên mở trang hoặc gọi thẳng API thì bị từ chối.

## 8. Khảo sát

| Hệ thống | Cách làm | Áp dụng |
|---|---|---|
| Inter-Ship, Nhật ký email | Danh sách có tìm, lọc theo trạng thái, hiển thị lý do lỗi. Không có gửi lại | Lấy khuôn màn hình |
| [Chargebee](https://www.chargebee.com/docs/billing/2.0/kb/notification/resend-email-option-from-the-email-logs-is-grayed-out) | Gửi lại ngay trong nhật ký, chỉ với email lỗi | Đặt nút ở nhật ký. Không giới hạn ở email lỗi, lý do ở BR-3 |

## 9. Ngoài phạm vi

Tự gửi lại khi lỗi, chọn nhiều email để gửi lại, xem nội dung email đã gửi, biết người nhận đã mở chưa, ghi lại ai đã nhấn Gửi lại.
