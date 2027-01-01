# 2027-01-01: Sửa bước deploy đầu tiên

- **Hiện tượng:** merge 0.1.0 vào `main`, migration lên Neon xong, bước Deploy API đỏ với "Vercel không trả về địa chỉ của bản mới". Tên miền chính giữ bản cũ, web chưa lên.
- **Nguyên nhân:** `vercel deploy --json` trả `{ deployment: { url } }` khi CLI nhận ra AI agent đang chạy nó, còn trên CI trả thẳng `{ url }`. Trước đó chỉ thử trong phiên của AI agent nên không lộ.
- **Đã làm:** `scripts/deploy.mjs` đọc được cả hai dạng.
- **Để không lặp lại:** thử lệnh của CLI ngoài phiên AI agent (bỏ các biến `CLAUDE*`, `AI_AGENT`) trước khi đưa vào CI.
