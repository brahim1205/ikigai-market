-- Create password_reset_codes table for storing password reset verification codes
CREATE TABLE "password_reset_codes" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "password_reset_codes_pkey" PRIMARY KEY ("id")
);

-- Index for finding codes by phone
CREATE INDEX "password_reset_codes_phone_idx" ON "password_reset_codes" ("phone");

-- Index for cleaning up expired codes
CREATE INDEX "password_reset_codes_expiresAt_idx" ON "password_reset_codes" ("expiresAt");

-- Create password_reset_attempts table for tracking failed reset attempts
CREATE TABLE "password_reset_attempts" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "ip" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 1,
    "lockedUntil" TIMESTAMP(3),
    "lastAttempt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "password_reset_attempts_pkey" PRIMARY KEY ("id")
);

-- Index for finding attempts by phone
CREATE INDEX "password_reset_attempts_phone_idx" ON "password_reset_attempts" ("phone");

-- Index for cleaning up expired lockouts
CREATE INDEX "password_reset_attempts_lockedUntil_idx" ON "password_reset_attempts" ("lockedUntil");
