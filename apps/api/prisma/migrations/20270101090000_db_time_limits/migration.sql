-- Giới hạn thời gian ở DB: 1 câu treo không được giữ kết nối mãi.
-- Đặt theo tài khoản + database chứ KHÔNG truyền lúc kết nối: API nối Neon qua PgBouncer, bộ này từ chối tham số lạ.
-- Có hiệu lực với kết nối mở SAU migration này. Migration cần chạy lâu (index bảng lớn): `SET statement_timeout = 0;` ở đầu file.
DO $$
BEGIN
  EXECUTE format('ALTER ROLE CURRENT_USER IN DATABASE %I SET statement_timeout = %L', current_database(), '10s');
  EXECUTE format('ALTER ROLE CURRENT_USER IN DATABASE %I SET lock_timeout = %L', current_database(), '3s');
  EXECUTE format('ALTER ROLE CURRENT_USER IN DATABASE %I SET idle_in_transaction_session_timeout = %L', current_database(), '30s');
END
$$;
