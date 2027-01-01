-- CreateEnum
CREATE TYPE "SeatShape" AS ENUM ('CHAIR', 'STOOL', 'FLOOR_TABLE');

-- CreateTable
CREATE TABLE "zones" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "label_x" INTEGER NOT NULL,
    "label_y" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "zones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seat_types" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "shape" "SeatShape" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "seat_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seats" (
    "id" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "zone_id" UUID NOT NULL,
    "seat_type_id" UUID NOT NULL,
    "right_seat_id" UUID,
    "x" INTEGER NOT NULL,
    "y" INTEGER NOT NULL,
    "rotation" INTEGER NOT NULL,
    "paused_at" TIMESTAMPTZ(3),
    "pause_reason" TEXT,
    "retired_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "seats_pkey" PRIMARY KEY ("id")
);

-- Kiểm ở cuối câu lệnh, không kiểm từng dòng: lưu sơ đồ là một câu lệnh, trong đó hai chỗ có thể đổi số cho nhau (spec 06 BR-2).
ALTER TABLE "seats" ADD CONSTRAINT "seats_number_key" UNIQUE ("number") DEFERRABLE INITIALLY IMMEDIATE;
ALTER TABLE "seats" ADD CONSTRAINT "seats_right_seat_id_key" UNIQUE ("right_seat_id") DEFERRABLE INITIALLY IMMEDIATE;

-- CreateIndex
CREATE INDEX "seats_zone_id_idx" ON "seats"("zone_id");

-- CreateIndex
CREATE INDEX "seats_seat_type_id_idx" ON "seats"("seat_type_id");

-- AddForeignKey
ALTER TABLE "seats" ADD CONSTRAINT "seats_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "zones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seats" ADD CONSTRAINT "seats_seat_type_id_fkey" FOREIGN KEY ("seat_type_id") REFERENCES "seat_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seats" ADD CONSTRAINT "seats_right_seat_id_fkey" FOREIGN KEY ("right_seat_id") REFERENCES "seats"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Phần viết tay: những điều schema.prisma không biểu diễn được.

-- Tên không trùng, không phân biệt chữ hoa, chữ thường.
CREATE UNIQUE INDEX "zones_name_key" ON "zones"(lower("name"));
CREATE UNIQUE INDEX "seat_types_name_key" ON "seat_types"(lower("name"));

-- Giới hạn giá trị, cùng số với `packages/shared/src/constants/floor-plan.ts`.
ALTER TABLE "zones" ADD CONSTRAINT "zones_label_in_frame" CHECK (label_x BETWEEN 0 AND 1600 AND label_y BETWEEN 0 AND 960);
ALTER TABLE "seat_types" ADD CONSTRAINT "seat_types_capacity_range" CHECK (capacity BETWEEN 1 AND 10);
ALTER TABLE "seats" ADD CONSTRAINT "seats_number_range" CHECK (number BETWEEN 1 AND 999);
ALTER TABLE "seats" ADD CONSTRAINT "seats_in_frame" CHECK (x BETWEEN 0 AND 1600 AND y BETWEEN 0 AND 960);
ALTER TABLE "seats" ADD CONSTRAINT "seats_rotation_range" CHECK (rotation BETWEEN 0 AND 359);
ALTER TABLE "seats" ADD CONSTRAINT "seats_not_beside_itself" CHECK (right_seat_id <> id);
-- Tạm ngưng thì phải có lý do (BR-5).
ALTER TABLE "seats" ADD CONSTRAINT "seats_pause_has_reason" CHECK ((paused_at IS NULL) = (pause_reason IS NULL));

-- Tên gọi của một bản ghi trong nhật ký thay đổi. Chỗ ngồi không có tên nên dùng số chỗ.
CREATE FUNCTION audit_label(data jsonb) RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT left(coalesce(data->>'full_name', data->>'name', data->>'title', data->>'number'), 200)
$$;

-- Như bản ở migration `system_logs`, chỉ khác: tên gọi lấy từ `audit_label`.
CREATE OR REPLACE FUNCTION record_audit() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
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
    audit_label(current_row),
    actor,
    (SELECT role FROM staff_users WHERE id = actor),
    nullif(current_setting('app.request_id', true), ''),
    changed
  );
  RETURN NULL;
END $$;

SELECT enable_audit('zones');
SELECT enable_audit('seat_types');
SELECT enable_audit('seats');
