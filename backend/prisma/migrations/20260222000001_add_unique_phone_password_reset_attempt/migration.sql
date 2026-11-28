-- Add unique constraint on phone for PasswordResetAttempt table
ALTER TABLE "password_reset_attempts" ADD CONSTRAINT "password_reset_attempts_phone_key" UNIQUE ("phone");
