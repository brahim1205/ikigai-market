-- Migration reconstituée le 2026-11-28 : appliquée en production via 'db push' (mars 2026)
-- mais jamais versionnée. Le nom correspond à l'entrée existante de _prisma_migrations.

-- DropIndex
DROP INDEX "product_variants_sku_idx";

-- AlterTable
ALTER TABLE "campaigns" ADD COLUMN     "link_url" TEXT,
ADD COLUMN     "pack_id" INTEGER,
ADD COLUMN     "product_id" INTEGER;

-- AlterTable
ALTER TABLE "cart_items" ADD COLUMN     "variant_color" TEXT,
ADD COLUMN     "variant_size" TEXT,
ADD COLUMN     "variant_weight" TEXT;

-- AlterTable
ALTER TABLE "order_items" DROP COLUMN "selected_color",
DROP COLUMN "selected_size",
DROP COLUMN "selected_weight",
ADD COLUMN     "variant_color" TEXT,
ADD COLUMN     "variant_size" TEXT,
ADD COLUMN     "variant_weight" TEXT;

-- AlterTable
ALTER TABLE "product_variants" ALTER COLUMN "price" SET NOT NULL;

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "is_featured" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "admin_notifications" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "data" JSONB,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "admin_notifications_type_idx" ON "admin_notifications"("type");

-- CreateIndex
CREATE INDEX "admin_notifications_is_read_idx" ON "admin_notifications"("is_read");

-- CreateIndex
CREATE INDEX "admin_notifications_created_at_idx" ON "admin_notifications"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "product_variants_sku_key" ON "product_variants"("sku");

