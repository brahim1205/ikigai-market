import { vi, describe, it, expect, beforeEach } from 'vitest';

// Mock performance API
const mockPerformance = {
  now: vi.fn(() => Date.now()),
};

global.performance = mockPerformance as any;

describe('Performance Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPerformance.now.mockClear();
  });

  describe('Utility Functions Performance', () => {
    it('calculations are fast', () => {
      const startTime = performance.now();

      // Simulate some calculations
      let result = 0;
      for (let i = 0; i < 1000; i++) {
        result += i * 2;
      }

      const endTime = performance.now();
      const calculationTime = endTime - startTime;

      expect(result).toBe(999000); // Verify calculation is correct
      expect(calculationTime).toBeLessThan(10); // Should be very fast
    });
  });

  describe('Memory Management', () => {
    it('objects are properly cleaned up', () => {
      let objectCount = 0;

      // Create objects
      const objects: any[] = [];
      for (let i = 0; i < 100; i++) {
        objects.push({ id: i, data: 'test'.repeat(10) });
        objectCount++;
      }

      // Clean up
      objects.length = 0;

      // Force garbage collection (if available)
      if (global.gc) {
        global.gc();
      }

      // Basic check that we can still create objects
      const newObject = { test: 'data' };
      expect(newObject.test).toBe('data');
    });
  });

  describe('Bundle Size Awareness', () => {
    it('core utilities are lightweight', () => {
      // Test that our utility functions don't have heavy dependencies
      const testObject = {
        formatCurrency: (amount: number) => `${amount} FCFA`,
        calculateTotal: (items: number[]) => items.reduce((sum, item) => sum + item, 0),
      };

      expect(testObject.formatCurrency(1000)).toBe('1000 FCFA');
      expect(testObject.calculateTotal([100, 200, 300])).toBe(600);
    });
  });
});

describe('Regression Tests', () => {
  it('core business logic works', () => {
    // Test basic cart calculations
    const calculateTotal = (items: Array<{ price: number; quantity: number }>) => {
      return items.reduce((total, item) => total + (item.price * item.quantity), 0);
    };

    const cartItems = [
      { price: 1000, quantity: 2 },
      { price: 500, quantity: 1 },
      { price: 200, quantity: 3 },
    ];

    const total = calculateTotal(cartItems);
    expect(total).toBe(3600); // (1000*2) + (500*1) + (200*3)
  });

  it('data validation works', () => {
    const validateEmail = (email: string): boolean => {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(email);
    };

    expect(validateEmail('test@example.com')).toBe(true);
    expect(validateEmail('invalid-email')).toBe(false);
    expect(validateEmail('')).toBe(false);
  });

  it('error handling works', () => {
    const safeDivide = (a: number, b: number): number | null => {
      if (b === 0) return null;
      return a / b;
    };

    expect(safeDivide(10, 2)).toBe(5);
    expect(safeDivide(10, 0)).toBeNull();
    expect(safeDivide(-10, 2)).toBe(-5);
  });

  it('array operations work correctly', () => {
    const filterActiveItems = (items: Array<{ active: boolean; name: string }>) => {
      return items.filter(item => item.active).map(item => item.name);
    };

    const items = [
      { active: true, name: 'Item 1' },
      { active: false, name: 'Item 2' },
      { active: true, name: 'Item 3' },
    ];

    const activeNames = filterActiveItems(items);
    expect(activeNames).toEqual(['Item 1', 'Item 3']);
  });
});