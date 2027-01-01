-- PostgreSQL 16 chưa có uuid v7. Khóa tăng dần để ghi vào cuối index, không rải khắp index.
CREATE FUNCTION uuid_v7() RETURNS uuid LANGUAGE sql VOLATILE PARALLEL SAFE AS $$
  SELECT encode(set_bit(set_bit(overlay(uuid_send(gen_random_uuid())
    PLACING substring(int8send((extract(epoch FROM clock_timestamp()) * 1000)::bigint) FROM 3) FROM 1 FOR 6), 52, 1), 53, 1), 'hex')::uuid
$$;

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('CREATED', 'UPDATED', 'DELETED');

-- CreateEnum
CREATE TYPE "SecurityEventType" AS ENUM ('LOGIN_SUCCEEDED', 'LOGIN_FAILED', 'PASSWORD_CHANGED', 'PASSWORD_CHANGE_FAILED', 'PASSWORD_SET_BY_LINK');

-- CreateEnum
CREATE TYPE "LoginFailureReason" AS ENUM ('WRONG_PASSWORD', 'ACCOUNT_LOCKED', 'UNKNOWN_EMAIL');

-- AlterTable
ALTER TABLE "staff_users" ADD COLUMN     "locale" TEXT;

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL DEFAULT uuid_v7(),
    "action" "AuditAction" NOT NULL,
    "entity" TEXT NOT NULL,
    "record_id" UUID NOT NULL,
    "label" TEXT,
    "actor_id" UUID,
    "actor_role" "Role",
    "request_id" TEXT,
    "changes" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_events" (
    "id" UUID NOT NULL,
    "type" "SecurityEventType" NOT NULL,
    "user_id" UUID,
    "reason" "LoginFailureReason",
    "count" INTEGER NOT NULL DEFAULT 1,
    "group_key" TEXT,
    "request_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "security_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "idempotency_keys" (
    "user_id" UUID NOT NULL,
    "key" UUID NOT NULL,
    "route" TEXT NOT NULL,
    "request_hash" TEXT NOT NULL,
    "response" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "idempotency_keys_pkey" PRIMARY KEY ("user_id","key")
);

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- CreateIndex
CREATE INDEX "audit_logs_record_id_created_at_idx" ON "audit_logs"("record_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_created_at_idx" ON "audit_logs"("actor_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "security_events_group_key_key" ON "security_events"("group_key");

-- CreateIndex
CREATE INDEX "security_events_last_at_idx" ON "security_events"("last_at");

-- CreateIndex
CREATE INDEX "security_events_user_id_last_at_idx" ON "security_events"("user_id", "last_at");

-- CreateIndex
CREATE INDEX "idempotency_keys_created_at_idx" ON "idempotency_keys"("created_at");

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "staff_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_events" ADD CONSTRAINT "security_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "staff_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "idempotency_keys" ADD CONSTRAINT "idempotency_keys_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "staff_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Nhật ký thay đổi ghi bằng trigger, cùng transaction với thay đổi (ADR-011): SQL viết tay cũng được ghi, thao tác bị
-- hủy thì không có dòng nào.

CREATE FUNCTION audit_value(value jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT CASE WHEN jsonb_typeof(value) = 'string' AND length(value #>> '{}') > 200
              THEN to_jsonb(left(value #>> '{}', 200) || '…') ELSE coalesce(value, 'null'::jsonb) END
$$;

-- Ghi một dòng. Tham số: các cột được ghi giá trị. Cột khác đổi thì chỉ ghi là đã đổi: `{"email": []}`. Thêm và xóa: chỉ
-- ghi giá trị của các cột được ghi, bỏ ô trống.
CREATE FUNCTION record_audit() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  before jsonb := CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END;
  after jsonb := CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END;
  current_row jsonb := coalesce(after, before);
  shown text[] := TG_ARGV[0]::text[];
  changed jsonb;
  actor uuid := nullif(current_setting('app.actor_id', true), '')::uuid;
BEGIN
  SELECT coalesce(jsonb_object_agg(k, CASE
      WHEN k <> ALL (shown) THEN '[]'::jsonb
      ELSE jsonb_build_array(audit_value(before->k), audit_value(after->k)) END), '{}')
    INTO changed
    FROM jsonb_object_keys(current_row) k
   WHERE coalesce(before->k, 'null'::jsonb) IS DISTINCT FROM coalesce(after->k, 'null'::jsonb)
     AND k NOT IN ('id', 'created_at', 'updated_at', 'locale')
     AND k NOT LIKE '%\_hash'
     AND (TG_OP = 'UPDATE' OR (k = ANY (shown) AND current_row->k NOT IN ('""', '[]')));
  -- Chỉ đổi giờ sửa, mật khẩu hoặc ngôn ngữ giao diện: không có gì để xem. Đổi mật khẩu có ở nhật ký bảo mật.
  IF TG_OP = 'UPDATE' AND changed = '{}' THEN RETURN NULL; END IF;
  INSERT INTO audit_logs (action, entity, record_id, label, actor_id, actor_role, request_id, changes)
  VALUES (
    (CASE TG_OP WHEN 'INSERT' THEN 'CREATED' WHEN 'UPDATE' THEN 'UPDATED' ELSE 'DELETED' END)::"AuditAction",
    TG_TABLE_NAME,
    (current_row->>'id')::uuid,
    left(coalesce(current_row->>'full_name', current_row->>'name', current_row->>'title'), 200),
    actor,
    (SELECT role FROM staff_users WHERE id = actor),
    nullif(current_setting('app.request_id', true), ''),
    changed
  );
  RETURN NULL;
END $$;

-- Cột được ghi giá trị. Mặc định là che: cột chữ chỉ ghi giá trị khi tên cột nằm trong danh sách này, nên quên khai báo
-- cột mới thì cột đó bị che, không bị lộ.
CREATE FUNCTION audited_columns(target regclass) RETURNS text[] LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT coalesce(array_agg(a.attname::text ORDER BY a.attname), '{}')
    FROM pg_attribute a JOIN pg_type t ON t.oid = a.atttypid
   WHERE a.attrelid = target AND a.attnum > 0 AND NOT a.attisdropped
     AND a.attname NOT IN ('id', 'created_at', 'updated_at', 'locale')
     AND a.attname NOT LIKE '%\_hash'
     AND (t.typname IN ('bool', 'int2', 'int4', 'int8', 'numeric', 'date', 'timestamptz') OR t.typtype = 'e'
          OR a.attname = ANY ('{name,title,full_name,label,code}'))
$$;

-- Bảng mới có dữ liệu người dùng sửa được: gọi hàm này. Thêm cột vào bảng đang ghi: gọi lại.
CREATE FUNCTION enable_audit(target regclass) RETURNS void LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  EXECUTE format('DROP TRIGGER IF EXISTS audit ON %s', target);
  EXECUTE format('CREATE TRIGGER audit AFTER INSERT OR UPDATE OR DELETE ON %s FOR EACH ROW EXECUTE FUNCTION record_audit(%L)',
    target, audited_columns(target)::text);
END $$;

SELECT enable_audit('staff_users');

-- Nhật ký chỉ ghi thêm: không sửa được, không xóa được dòng mới hơn 12 tháng. Ngoại lệ: khóa ngoại bỏ trống người làm khi
-- tài khoản bị xóa.
CREATE FUNCTION protect_audit_logs() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' AND OLD.created_at < now() - interval '12 months' THEN RETURN OLD; END IF;
  IF TG_OP = 'UPDATE' AND NEW.actor_id IS NULL AND to_jsonb(NEW) - 'actor_id' = to_jsonb(OLD) - 'actor_id' THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'Không sửa, xóa được nhật ký thay đổi trong 12 tháng gần nhất';
END $$;
CREATE TRIGGER append_only BEFORE UPDATE OR DELETE ON audit_logs FOR EACH ROW EXECUTE FUNCTION protect_audit_logs();
