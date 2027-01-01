-- CreateTable
CREATE TABLE "ticket_types" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" INTEGER NOT NULL,
    "duration_minutes" INTEGER NOT NULL,
    "drink_count" INTEGER NOT NULL,
    "stopped_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ticket_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "extra_items" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "stopped_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "extra_items_pkey" PRIMARY KEY ("id")
);

-- Phần viết tay: những điều schema.prisma không biểu diễn được.

-- Tên không trùng, không phân biệt chữ hoa, chữ thường (spec 03 BR-1). Tính cả mục đã ngừng bán.
CREATE UNIQUE INDEX "ticket_types_name_key" ON "ticket_types"(lower("name"));
CREATE UNIQUE INDEX "extra_items_name_key" ON "extra_items"(lower("name"));

-- Giới hạn giá trị, cùng số với `packages/shared/src/constants/price-list.ts` (BR-2, BR-3).
ALTER TABLE "ticket_types" ADD CONSTRAINT "ticket_types_price_range" CHECK (price BETWEEN 0 AND 10000000);
ALTER TABLE "ticket_types" ADD CONSTRAINT "ticket_types_duration_range" CHECK (duration_minutes BETWEEN 30 AND 1440);
ALTER TABLE "ticket_types" ADD CONSTRAINT "ticket_types_drink_range" CHECK (drink_count BETWEEN 0 AND 5);
ALTER TABLE "extra_items" ADD CONSTRAINT "extra_items_price_range" CHECK (price BETWEEN 0 AND 10000000);

-- Ghi người đổi giá, giá cũ và giá mới (BR-8, ADR-015).
SELECT enable_audit('ticket_types');
SELECT enable_audit('extra_items');
