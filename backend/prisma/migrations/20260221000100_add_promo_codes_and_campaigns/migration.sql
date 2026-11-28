DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'DiscountType') THEN
    CREATE TYPE "DiscountType" AS ENUM ('percentage', 'fixed');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'CampaignType') THEN
    CREATE TYPE "CampaignType" AS ENUM ('email', 'sms', 'push', 'social');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'CampaignStatus') THEN
    CREATE TYPE "CampaignStatus" AS ENUM ('draft', 'scheduled', 'sent', 'cancelled');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "promo_codes" (
  "id" SERIAL NOT NULL,
  "code" TEXT NOT NULL,
  "discount_type" "DiscountType" NOT NULL,
  "discount_value" DECIMAL(10,2) NOT NULL,
  "minimum_amount" DECIMAL(10,2),
  "maximum_discount" DECIMAL(10,2),
  "usage_limit" INTEGER,
  "used_count" INTEGER NOT NULL DEFAULT 0,
  "valid_from" TIMESTAMP(3) NOT NULL,
  "valid_until" TIMESTAMP(3) NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "promo_codes_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "promo_codes_code_key" ON "promo_codes"("code");

CREATE TABLE IF NOT EXISTS "campaigns" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "type" "CampaignType" NOT NULL,
  "status" "CampaignStatus" NOT NULL DEFAULT 'draft',
  "subject" TEXT,
  "content" TEXT,
  "sent_count" INTEGER NOT NULL DEFAULT 0,
  "opened_count" INTEGER NOT NULL DEFAULT 0,
  "clicked_count" INTEGER NOT NULL DEFAULT 0,
  "target_audience" TEXT,
  "scheduled_at" TIMESTAMP(3),
  "sent_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "campaigns_pkey" PRIMARY KEY ("id")
);
