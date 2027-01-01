# 2027-01-01: Bài test phiên hết hạn lúc xanh lúc đỏ

- **Nguyên nhân:** trang Tài khoản gọi hai API cùng lúc, phiên hết hạn thì cả hai trả 401 và web chuyển về trang đăng nhập hai lần. Lần bị đè làm `waitForURL` báo `net::ERR_ABORTED`. Người dùng vẫn đến đúng trang.
- **Đã làm:** bài test kiểm địa chỉ cuối cùng bằng `toHaveURL`.
- **Vướng:** chưa tái hiện được ở máy, căn cứ là trace của CI.
