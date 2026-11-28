import dotenv from 'dotenv';

dotenv.config({ path: '.env.test' });

process.env.NODE_ENV = process.env.NODE_ENV || 'test';
process.env.JWT_ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET || 'test-access-secret-with-enough-length';
process.env.JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-with-enough-length';
process.env.ENCRYPTION_KEY =
  process.env.ENCRYPTION_KEY || '0123456789abcdef0123456789abcdef';
process.env.ENCRYPTION_SALT = process.env.ENCRYPTION_SALT || 'test-encryption-salt';
process.env.CSRF_SECRET = process.env.CSRF_SECRET || 'test-csrf-secret-with-enough-length';
process.env.PASSWORD_RESET_CODE_SALT =
  process.env.PASSWORD_RESET_CODE_SALT || 'test-password-reset-code-salt';
process.env.FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3001';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ||
  process.env.DATABASE_URL ||
  'postgresql://test:test@127.0.0.1:5432/ikigai_market_test';
