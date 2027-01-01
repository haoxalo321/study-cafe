# Khảo sát: Trang chủ

- Ngày: 2027-01-01
- Dùng cho: [spec 10](../features/10-home-page.md)

## Các phần mềm khác đặt gì ở trang mở đầu

| Nguồn | Trang mở đầu có gì | Học được |
|---|---|---|
| [Shopify, hướng dẫn trang chủ cho ứng dụng](https://shopify.dev/docs/apps/design/user-experience/app-home-page) | Cập nhật tình trạng, xử lý được việc cần làm ngay, nút hành động rõ ràng, số liệu ngắn | Việc cần làm ngay đứng trước số liệu, và làm được tại chỗ |
| [Sapo, màn hình Tổng quan mới](https://www.sapo.vn/cap-nhat-tinh-nang/Cap-nhat-giao-dien-dashboard-mobile) | Chỉ số kinh doanh, đơn chờ xử lý chia theo trạng thái, chạm vào là mở đúng danh sách, thao tác thường dùng | Số nào cũng mở ra danh sách tương ứng |
| [Tableo, phần mềm giữ bàn](https://tableo.com/?p=61108) | Biểu đồ giờ đông trong ngày, tổng quan theo tuần, lượt chờ duyệt | Chủ quán cần biết giờ nào đông, tuần này ngày nào đông |
| [Oracle SilverWhere, máy của lễ tân](https://docs.oracle.com/cd/F70373_01/doc.91/f70382/c_swmobile_dashboard.htm) | Lượt giữ bàn hôm nay, yêu cầu riêng của khách, ô chức năng | Lễ tân chỉ cần hôm nay |
| Inter-Ship (`origin/main`) | Lời chào và vai trò, việc cần làm đứng đầu, rồi thẻ số liệu, rồi danh sách ngắn có "Xem tất cả" | Cùng bố cục và khối dùng chung |

Chưa đọc được tài liệu chính thức về màn hình này của KiotViet, Square, SevenRooms.

## Áp dụng cho quán

- Dữ liệu đang có là lượt giữ chỗ, chỗ ngồi, email và tài khoản. **Chưa có tính tiền** nên không có doanh thu để hiển thị. Tiền cọc không phải doanh thu, không đem cộng lại thành một con số dễ hiểu nhầm.
- Hệ thống không biết khách vãng lai (ADR-018), nên không ghi "còn trống N chỗ".
- Trang Giữ chỗ đã có danh sách đầy đủ và sơ đồ. Trang chủ chỉ trả lời ba câu: **ai sắp đến, hôm nay lúc nào đông, mấy ngày tới ra sao**.
