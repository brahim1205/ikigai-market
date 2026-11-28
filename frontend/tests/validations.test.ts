import { describe, it, expect } from 'vitest';
import {
  emailSchema,
  passwordSchema,
  fullNameSchema,
  phoneSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  newPasswordSchema,
  contactSchema,
  reviewSchema,
  promoCodeSchema,
  checkoutSchema,
} from '../src/lib/validations';

describe('validations', () => {
  describe('emailSchema', () => {
    it('should validate correct email', () => {
      const result = emailSchema.safeParse('test@example.com');
      expect(result.success).toBe(true);
    });

    it('should reject invalid email', () => {
      const result = emailSchema.safeParse('not-an-email');
      expect(result.success).toBe(false);
    });

    it('should reject email without domain', () => {
      const result = emailSchema.safeParse('test@');
      expect(result.success).toBe(false);
    });
  });

  describe('passwordSchema', () => {
    it('should validate correct password', () => {
      const result = passwordSchema.safeParse('Password1');
      expect(result.success).toBe(true);
    });

    it('should reject short password', () => {
      const result = passwordSchema.safeParse('Pass1');
      expect(result.success).toBe(false);
    });

    it('should reject password without uppercase', () => {
      const result = passwordSchema.safeParse('password1');
      expect(result.success).toBe(false);
    });

    it('should reject password without lowercase', () => {
      const result = passwordSchema.safeParse('PASSWORD1');
      expect(result.success).toBe(false);
    });

    it('should reject password without number', () => {
      const result = passwordSchema.safeParse('Password');
      expect(result.success).toBe(false);
    });
  });

  describe('fullNameSchema', () => {
    it('should validate correct full name', () => {
      const result = fullNameSchema.safeParse('John Doe');
      expect(result.success).toBe(true);
    });

    it('should reject too short name', () => {
      const result = fullNameSchema.safeParse('A');
      expect(result.success).toBe(false);
    });

    it('should reject too long name', () => {
      const result = fullNameSchema.safeParse('A'.repeat(51));
      expect(result.success).toBe(false);
    });
  });

  describe('phoneSchema', () => {
    it('should validate phone with +221', () => {
      const result = phoneSchema.safeParse('+221771234567');
      expect(result.success).toBe(true);
    });

    it('should validate phone without prefix', () => {
      const result = phoneSchema.safeParse('771234567');
      expect(result.success).toBe(true);
    });

    it('should reject invalid phone format', () => {
      const result = phoneSchema.safeParse('123');
      expect(result.success).toBe(false);
    });

    it('should reject phone with wrong digit count', () => {
      const result = phoneSchema.safeParse('77123456');
      expect(result.success).toBe(false);
    });
  });

  describe('loginSchema', () => {
    it('should validate correct login data', () => {
      const result = loginSchema.safeParse({
        phone: '771234567',
        password: 'password123',
      });
      expect(result.success).toBe(true);
    });

    it('should validate with rememberMe', () => {
      const result = loginSchema.safeParse({
        phone: '771234567',
        password: 'password123',
        rememberMe: true,
      });
      expect(result.success).toBe(true);
    });

    it('should reject missing password', () => {
      const result = loginSchema.safeParse({
        phone: '771234567',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('registerSchema', () => {
    it('should validate correct registration data', () => {
      const result = registerSchema.safeParse({
        firstName: 'John',
        lastName: 'Doe',
        phone: '771234567',
        password: 'Password1',
        confirmPassword: 'Password1',
        acceptTerms: true,
      });
      expect(result.success).toBe(true);
    });

    it('should reject mismatched passwords', () => {
      const result = registerSchema.safeParse({
        firstName: 'John',
        lastName: 'Doe',
        phone: '771234567',
        password: 'Password1',
        confirmPassword: 'Password2',
        acceptTerms: true,
      });
      expect(result.success).toBe(false);
    });

    it('should reject unaccepted terms', () => {
      const result = registerSchema.safeParse({
        firstName: 'John',
        lastName: 'Doe',
        phone: '771234567',
        password: 'Password1',
        confirmPassword: 'Password1',
        acceptTerms: false,
      });
      expect(result.success).toBe(false);
    });
  });

  describe('resetPasswordSchema', () => {
    it('should validate correct email', () => {
      const result = resetPasswordSchema.safeParse({
        email: 'test@example.com',
      });
      expect(result.success).toBe(true);
    });

    it('should reject invalid email', () => {
      const result = resetPasswordSchema.safeParse({
        email: 'invalid',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('newPasswordSchema', () => {
    it('should validate matching passwords', () => {
      const result = newPasswordSchema.safeParse({
        password: 'Password1',
        confirmPassword: 'Password1',
      });
      expect(result.success).toBe(true);
    });

    it('should reject mismatched passwords', () => {
      const result = newPasswordSchema.safeParse({
        password: 'Password1',
        confirmPassword: 'Password2',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('contactSchema', () => {
    it('should validate correct contact form', () => {
      const result = contactSchema.safeParse({
        fullName: 'John Doe',
        email: 'test@example.com',
        phone: '771234567',
        subject: 'Test Subject',
        message: 'This is a test message with enough characters',
      });
      expect(result.success).toBe(true);
    });

    it('should validate optional phone', () => {
      const result = contactSchema.safeParse({
        fullName: 'John Doe',
        email: 'test@example.com',
        subject: 'Test Subject',
        message: 'This is a test message with enough characters',
      });
      expect(result.success).toBe(true);
    });

    it('should reject short subject', () => {
      const result = contactSchema.safeParse({
        fullName: 'John Doe',
        email: 'test@example.com',
        subject: 'Hi',
        message: 'This is a test message with enough characters',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('reviewSchema', () => {
    it('should validate correct review', () => {
      const result = reviewSchema.safeParse({
        rating: 5,
        title: 'Great product',
        comment: 'This is a great product that works well',
      });
      expect(result.success).toBe(true);
    });

    it('should validate without optional title', () => {
      const result = reviewSchema.safeParse({
        rating: 4,
        comment: 'This is a great product that works well',
      });
      expect(result.success).toBe(true);
    });

    it('should reject rating below 1', () => {
      const result = reviewSchema.safeParse({
        rating: 0,
        comment: 'This is a great product',
      });
      expect(result.success).toBe(false);
    });

    it('should reject rating above 5', () => {
      const result = reviewSchema.safeParse({
        rating: 6,
        comment: 'This is a great product',
      });
      expect(result.success).toBe(false);
    });

    it('should reject short comment', () => {
      const result = reviewSchema.safeParse({
        rating: 4,
        comment: 'Short',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('promoCodeSchema', () => {
    it('should validate correct promo code', () => {
      const result = promoCodeSchema.safeParse({
        code: 'SAVE20',
      });
      expect(result.success).toBe(true);
    });

    it('should reject short code', () => {
      const result = promoCodeSchema.safeParse({
        code: 'AB',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('checkoutSchema', () => {
    it('should validate correct checkout data', () => {
      const result = checkoutSchema.safeParse({
        firstName: 'John',
        lastName: 'Doe',
        email: 'test@example.com',
        phone: '771234567',
        address: '123 Main Street',
        city: 'Dakar',
        postalCode: '12000',
      });
      expect(result.success).toBe(true);
    });

    it('should validate with optional notes', () => {
      const result = checkoutSchema.safeParse({
        firstName: 'John',
        lastName: 'Doe',
        email: 'test@example.com',
        phone: '771234567',
        address: '123 Main Street',
        city: 'Dakar',
        postalCode: '12000',
        notes: 'Please leave at door',
      });
      expect(result.success).toBe(true);
    });

    it('should reject short address', () => {
      const result = checkoutSchema.safeParse({
        firstName: 'John',
        lastName: 'Doe',
        email: 'test@example.com',
        phone: '771234567',
        address: 'Short',
        city: 'Dakar',
        postalCode: '12000',
      });
      expect(result.success).toBe(false);
    });
  });
});
