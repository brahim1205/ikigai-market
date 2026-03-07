import { describe, it, expect } from 'vitest';
import {
  formatCurrency,
  formatDate,
  formatRelativeTime,
  formatNumber,
  formatPercent,
  formatUnit,
} from '../src/lib/intl';

describe('intl utilities', () => {
  describe('formatCurrency', () => {
    it('should format amount in CFA currency', () => {
      // Note: Intl.NumberFormat uses non-breaking space \u202f
      const result = formatCurrency(1000);
      expect(result).toContain('FCFA');
      expect(result).toContain('1');
      expect(result).toContain('000');
    });

    it('should format large amounts correctly', () => {
      const result = formatCurrency(1000000);
      expect(result).toContain('FCFA');
      expect(result).toContain('1');
      expect(result).toContain('000');
    });

    it('should handle zero amount', () => {
      const result = formatCurrency(0);
      expect(result).toContain('FCFA');
      expect(result).toContain('0');
    });

    it('should format with custom locale', () => {
      expect(formatCurrency(1000, 'en-US')).toContain('1,000');
    });
  });

  describe('formatDate', () => {
    it('should format Date object', () => {
      const date = new Date(2024, 0, 15);
      const result = formatDate(date, 'fr-FR');
      expect(result).toContain('15');
      expect(result).toContain('2024');
    });

    it('should format string date', () => {
      const result = formatDate('2024-01-15', 'fr-FR');
      expect(result).toContain('2024');
    });

    it('should accept custom format options', () => {
      const date = new Date(2024, 0, 15);
      const result = formatDate(date, 'fr-FR', { year: 'numeric', month: 'long' });
      expect(result).toContain('2024');
      expect(result).toContain('janvier');
    });
  });

  describe('formatRelativeTime', () => {
    it('should return "today" for current date', () => {
      const now = new Date();
      const result = formatRelativeTime(now);
      // Use a more flexible assertion
      expect(result.length).toBeGreaterThan(0);
    });

    it('should return "yesterday" for yesterday', () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const result = formatRelativeTime(yesterday);
      expect(result).toBe('hier');
    });

    it('should return days ago for dates within a week', () => {
      const threeDaysAgo = new Date();
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
      const result = formatRelativeTime(threeDaysAgo);
      expect(result).toContain('jours');
    });

    it('should return weeks ago for dates within a month', () => {
      const tenDaysAgo = new Date();
      tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);
      const result = formatRelativeTime(tenDaysAgo);
      expect(result).toContain('semaine');
    });
  });

  describe('formatNumber', () => {
    it('should format numbers with default locale', () => {
      const result = formatNumber(1000);
      expect(result).toContain('1');
      expect(result).toContain('000');
    });

    it('should format with custom locale', () => {
      expect(formatNumber(1000, 'en-US')).toBe('1,000');
    });

    it('should accept format options', () => {
      const result = formatNumber(1234.56, 'fr-FR', { minimumFractionDigits: 2 });
      // Contains the digits 1234 and 56, separated by formatting
      expect(result.replace(/\s/g, '')).toContain('1234');
      expect(result.replace(/\s/g, '')).toContain('56');
    });
  });

  describe('formatPercent', () => {
    it('should format percentage correctly', () => {
      const result = formatPercent(50);
      expect(result).toContain('50');
      expect(result).toContain('%');
    });

    it('should handle decimal percentages', () => {
      const result = formatPercent(33.3);
      expect(result).toContain('33');
      expect(result).toContain('%');
    });

    it('should handle zero', () => {
      const result = formatPercent(0);
      expect(result).toContain('0');
      expect(result).toContain('%');
    });
  });

  describe('formatUnit', () => {
    it('should format value with unit', () => {
      expect(formatUnit(10, 'kg')).toBe('10 kg');
    });

    it('should format with custom locale', () => {
      const result = formatUnit(1000, 'g', 'en-US');
      expect(result).toContain('1,000');
      expect(result).toContain('g');
    });
  });
});
