-- Add index on usedAt column for cleaning up old used codes
-- Using Prisma's convention for index creation
CREATE INDEX "password_reset_codes_usedAt_idx" ON "password_reset_codes" ("usedAt");
