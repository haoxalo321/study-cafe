# 8 tiêu chí kiểm tra trước khi báo xong (áp dụng cho cả web và API)

> Chủ dự án yêu cầu ngày 2027-01-01. Task nào có sửa code cũng phải soát đủ 8 tiêu chí ở **cả hai phía**, bằng cách đọc lại toàn bộ phần vừa viết. Chưa soát thì chưa được báo xong.

| # | Tiêu chí | API (`apps/api`) | Web (`apps/web`) |
|---|---|---|---|
| 1 | **Mở rộng được** | Dữ liệu tăng theo thời gian thì phân trang ở API, có index cho cột lọc và sắp xếp. Không nhớ dữ liệu trong tiến trình | Hỏi "10.000 dòng thì sao?". Danh sách có giới hạn số dòng, danh sách dài hơn một trang thì tìm được |
| 2 | **Code sạch** | Đúng tầng, một hàm một việc, tên theo `docs/05-GLOSSARY.md`, không code chết | Component một việc, không gọi API trong component hiển thị |
| 3 | **Không lặp code** | Hai tệp chỉ khác kiểu hoặc tên bảng thì gom lại. Xem `reuse.md` | Ghép từ component chung. Hai màn hình giống nhau thì dùng chung một component |
| 4 | **Không magic string** | Xem `no-magic-strings.md`. Con số có ý nghĩa cũng phải đặt tên | Như bên trái. Chữ hiển thị nằm trong tệp câu |
| 5 | **Đúng mẫu** | Theo cách repo đang làm và tài liệu chính thức của thư viện đúng phiên bản | Như bên trái |
| 6 | **Lựa chọn tốt nhất sau khảo sát** | Có ít nhất một phương án khác đã xét, lý do chọn nằm trong spec hoặc ADR | Xem sản phẩm và design system lớn làm thế nào trước khi vẽ |
| 7 | **Hiệu năng** | Không N+1, chỉ lấy cột cần dùng. Nghi chậm thì đo | Không gọi API thừa, không render thừa khi gõ. Nghi chậm thì đo |
| 8 | **Trải nghiệm người dùng** | Lỗi nói rõ việc gì không được và phải làm gì, gắn đúng ô nhập | Mở trình duyệt thật, đủ vai trò và cỡ màn hình. Gõ nhanh, dùng bàn phím, lúc rỗng, đang tải và lỗi đều ổn |

## Cách làm

1. Chưa đạt thì sửa ngay trong task. Sửa xong chạy lại test liên quan.
2. Không sửa vì có đánh đổi thì ghi lý do ở spec, ADR hoặc tại chỗ trong code.
3. Các tiêu chí kéo ngược nhau thì chọn cách **đơn giản nhất đủ dùng cho quy mô đã nêu trong spec**, và ghi ngưỡng phải đổi cách làm. Không thêm lớp trừu tượng chỉ để phòng xa.
4. Báo cáo cuối nêu những gì soát ra, đã sửa gì và còn gì chưa đạt. Chỉ ghi "đạt" khi đã đọc code hoặc chạy thử. Con số ước tính phải nói là ước tính.
5. Test đỏ ngẫu nhiên thì tìm nguyên nhân, không chạy lại cho qua.
