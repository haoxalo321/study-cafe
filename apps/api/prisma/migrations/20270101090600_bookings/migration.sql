-- CreateEnum
CREATE TYPE "BookingClosing" AS ENUM ('NO_SHOW', 'CANCELLED');

-- CreateTable
CREATE TABLE "bookings" (
    "id" UUID NOT NULL,
    "guest_name" TEXT,
    "guest_count" INTEGER NOT NULL,
    "seat_request" TEXT,
    "note" TEXT,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "ticket_type_id" UUID,
    "ticket_name" TEXT,
    "total" INTEGER NOT NULL,
    "deposit" INTEGER NOT NULL,
    "arrived_at" TIMESTAMPTZ(3),
    "closed_at" TIMESTAMPTZ(3),
    "closing" "BookingClosing",
    "cancel_reason" TEXT,
    "holding" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "bookings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "booking_seats" (
    "booking_id" UUID NOT NULL,
    "seat_id" UUID NOT NULL,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "holding" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "booking_seats_pkey" PRIMARY KEY ("booking_id","seat_id")
);

-- CreateIndex
CREATE INDEX "bookings_starts_at_idx" ON "bookings"("starts_at");

-- CreateIndex
CREATE INDEX "bookings_ticket_type_id_idx" ON "bookings"("ticket_type_id");

-- CreateIndex
CREATE UNIQUE INDEX "bookings_id_starts_at_ends_at_holding_key" ON "bookings"("id", "starts_at", "ends_at", "holding");

-- CreateIndex
CREATE INDEX "booking_seats_seat_id_ends_at_idx" ON "booking_seats"("seat_id", "ends_at");

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_ticket_type_id_fkey" FOREIGN KEY ("ticket_type_id") REFERENCES "ticket_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_seats" ADD CONSTRAINT "booking_seats_booking_id_starts_at_ends_at_holding_fkey" FOREIGN KEY ("booking_id", "starts_at", "ends_at", "holding") REFERENCES "bookings"("id", "starts_at", "ends_at", "holding") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_seats" ADD CONSTRAINT "booking_seats_seat_id_fkey" FOREIGN KEY ("seat_id") REFERENCES "seats"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Phần viết tay: những điều schema.prisma không biểu diễn được.

-- BR-5: một chỗ không có hai lượt còn giữ chồng giờ nhau. Khoảng nửa mở nên hai lượt sát nhau thì được.
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE "booking_seats" ADD CONSTRAINT "booking_seats_no_overlap"
  EXCLUDE USING gist (seat_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&) WHERE (holding);

-- Giờ mở cửa dài 16 tiếng rưỡi: lượt nào cũng có giờ kết thúc và không kéo sang ngày khác (BR-1).
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_period" CHECK (ends_at > starts_at AND ends_at <= starts_at + interval '16 hours 30 minutes');
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_guest_count_range" CHECK (guest_count BETWEEN 1 AND 100);
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_money" CHECK (total BETWEEN 0 AND 10000000 AND deposit BETWEEN 0 AND total);
-- Đóng thì phải có cách đóng, và đóng là thôi giữ chỗ.
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_closing" CHECK ((closed_at IS NULL) = (closing IS NULL) AND holding = (closed_at IS NULL));
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_arrived_or_closed" CHECK (arrived_at IS NULL OR closed_at IS NULL);
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_cancel_reason" CHECK (cancel_reason IS NULL OR (closing IS NOT NULL AND closing = 'CANCELLED'));

-- Lượt giữ chỗ gọi theo giờ hẹn: tên khách không được ghi vào nhật ký thay đổi (ADR-011).
CREATE OR REPLACE FUNCTION audit_label(data jsonb) RETURNS text LANGUAGE sql STABLE PARALLEL SAFE AS $$
  SELECT left(coalesce(data->>'full_name', data->>'name', data->>'title', data->>'number',
    to_char((data->>'starts_at')::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI DD/MM/YYYY')), 200)
$$;

SELECT enable_audit('bookings');
