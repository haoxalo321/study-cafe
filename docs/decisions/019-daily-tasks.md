# ADR-019: Việc định kỳ tính khi đọc, chỉ lưu lần hoàn thành

- Trạng thái: PROPOSED, chờ duyệt cùng [spec 08](../features/08-daily-tasks.md)
- Ngày: 2027-01-01

## Bối cảnh

Nhân viên cần biết hôm nay phải làm gì. Phần lớn việc lặp lại mỗi ngày, một số chỉ làm một lần. API chạy trên Vercel, không có tiến trình nền, việc hằng ngày chỉ có một lượt gọi theo lịch.

## Quyết định

- Thêm module API `tasks` với hai bảng: `tasks` (việc, có thể kèm lịch lặp) và `task_completions` (việc nào, ngày làm việc nào, ai làm, lúc nào).
- **Không tạo sẵn việc cho từng ngày.** Danh sách của một ngày tính từ lịch lặp khi đọc. Trạng thái quá giờ cũng tính theo giờ máy chủ, không lưu.
- Khóa chính của `task_completions` là việc và ngày, nên một việc không hoàn thành hai lần trong một ngày.
- **Ngày làm việc** bắt đầu lúc 4:00 và kết thúc lúc 4:00 hôm sau. Hàm tính nằm ở `packages/shared`, web và API dùng chung.
- Sửa việc định kỳ thì kết thúc dòng cũ ở hôm trước và thêm dòng mới từ hôm nay. Nhờ vậy xem lại ngày trước vẫn đúng nội dung lúc đó.

## Phương án khác đã xét

- **Tạo sẵn việc mỗi sáng bằng việc theo lịch:** lịch không chạy hoặc chạy trễ thì cả ngày không có việc nào, và phải dọn thêm dữ liệu.
- **Hai bảng riêng cho việc định kỳ và việc một lần:** hai bảng giống nhau gần hết, màn hình phải ghép lại. Khác nhau chỉ ở chỗ có lịch lặp hay không.
- **Ngày làm việc đổi lúc 0:00:** việc đóng quán làm lúc 0:20 bị tính cho ngày mới.

## Hệ quả

- Giữ chỗ vẫn dùng ngày lịch, vì lượt giữ không qua nửa đêm.
- Muốn giao việc theo ca thì cần có lịch làm việc trước.
