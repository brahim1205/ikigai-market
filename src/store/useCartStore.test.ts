import { renderHook, act } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { useCartStore } from './useCartStore';

// Mock useAuthStore
vi.mock('./useAuthStore', () => ({
  useAuthStore: {
    getState: vi.fn(() => ({ user: null })),
  },
}));

// Mock usePromoStore
vi.mock('./usePromoStore', () => ({
  usePromoStore: {
    getState: vi.fn(() => ({ appliedPromo: null })),
  },
}));

describe('useCartStore', () => {
  beforeEach(() => {
    // Reset store state
    useCartStore.setState({
      items: [],
      isLoading: false,
      feedbackMessage: null,
      lastAddTime: 0,
    });
    vi.clearAllTimers();
  });

  describe('Initial state', () => {
    it('should have correct initial state', () => {
      const { result } = renderHook(() => useCartStore());

      expect(result.current.items).toEqual([]);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.feedbackMessage).toBeNull();
      expect(result.current.lastAddTime).toBe(0);
    });
  });

  describe('getTotalItems', () => {
    it('should return 0 for empty cart', () => {
      const { result } = renderHook(() => useCartStore());

      expect(result.current.getTotalItems()).toBe(0);
    });

    it('should return correct total items count', () => {
      const { result } = renderHook(() => useCartStore());

      act(() => {
        useCartStore.setState({
          items: [
            { product_id: 1, product_name: 'Product 1', product_price: 100, product_image: '', product_category: 'Cat1', product_unit: 'kg', quantity: 2 },
            { product_id: 2, product_name: 'Product 2', product_price: 200, product_image: '', product_category: 'Cat2', product_unit: 'kg', quantity: 3 },
          ],
        });
      });

      expect(result.current.getTotalItems()).toBe(5);
    });
  });

  describe('getTotalPrice', () => {
    it('should return 0 for empty cart', () => {
      const { result } = renderHook(() => useCartStore());

      expect(result.current.getTotalPrice()).toBe(0);
    });

    it('should calculate total price correctly', () => {
      const { result } = renderHook(() => useCartStore());

      act(() => {
        useCartStore.setState({
          items: [
            { product_id: 1, product_name: 'Product 1', product_price: 100, product_image: '', product_category: 'Cat1', product_unit: 'kg', quantity: 2 },
            { product_id: 2, product_name: 'Product 2', product_price: 200, product_image: '', product_category: 'Cat2', product_unit: 'kg', quantity: 1 },
          ],
        });
      });

      expect(result.current.getTotalPrice()).toBe(400); // (100 * 2) + (200 * 1)
    });
  });

  describe('getSubtotal', () => {
    it('should calculate subtotal correctly', () => {
      const { result } = renderHook(() => useCartStore());

      act(() => {
        useCartStore.setState({
          items: [
            { product_id: 1, product_name: 'Product 1', product_price: 100, product_image: '', product_category: 'Cat1', product_unit: 'kg', quantity: 2 },
            { product_id: 2, product_name: 'Product 2', product_price: 200, product_image: '', product_category: 'Cat2', product_unit: 'kg', quantity: 1 },
          ],
        });
      });

      expect(result.current.getSubtotal()).toBe(400);
    });
  });

  describe('addItem', () => {
    it('should add new item to cart', async () => {
      const { result } = renderHook(() => useCartStore());

      const newItem = {
        product_id: 1,
        product_name: 'Test Product',
        product_price: 100,
        product_image: 'test.jpg',
        product_category: 'Test Category',
        product_unit: 'kg',
      };

      await act(async () => {
        await result.current.addItem(newItem);
      });

      expect(result.current.items).toHaveLength(1);
      expect(result.current.items[0]).toEqual({
        ...newItem,
        quantity: 1,
        product_price: 100,
      });
    });

    it('should increase quantity when adding existing item', async () => {
      const { result } = renderHook(() => useCartStore());

      const item = {
        product_id: 1,
        product_name: 'Test Product',
        product_price: 100,
        product_image: 'test.jpg',
        product_category: 'Test Category',
        product_unit: 'kg',
      };

      await act(async () => {
        await result.current.addItem(item);
        await result.current.addItem(item, 2);
      });

      expect(result.current.items).toHaveLength(1);
      expect(result.current.items[0].quantity).toBe(3);
    });

    it('should set feedback message when adding item', async () => {
      const { result } = renderHook(() => useCartStore());

      const newItem = {
        product_id: 1,
        product_name: 'Test Product',
        product_price: 100,
        product_image: 'test.jpg',
        product_category: 'Test Category',
        product_unit: 'kg',
      };

      await act(async () => {
        await result.current.addItem(newItem);
      });

      expect(result.current.feedbackMessage).toBe('Article ajouté au panier !');
    });

    it('should prevent rapid adding (rate limiting)', async () => {
      const { result } = renderHook(() => useCartStore());

      const newItem = {
        product_id: 1,
        product_name: 'Test Product',
        product_price: 100,
        product_image: 'test.jpg',
        product_category: 'Test Category',
        product_unit: 'kg',
      };

      await act(async () => {
        await result.current.addItem(newItem);
        // Try to add immediately again
        await result.current.addItem(newItem);
      });

      expect(result.current.feedbackMessage).toBe('Veuillez patienter avant d\'ajouter un autre article.');
    });
  });

  describe('updateQuantity', () => {
    it('should update item quantity', async () => {
      const { result } = renderHook(() => useCartStore());

      act(() => {
        useCartStore.setState({
          items: [
            { product_id: 1, product_name: 'Product 1', product_price: 100, product_image: '', product_category: 'Cat1', product_unit: 'kg', quantity: 1 },
          ],
        });
      });

      await act(async () => {
        await result.current.updateQuantity(1, 5);
      });

      expect(result.current.items[0].quantity).toBe(5);
    });

    it('should not update quantity to less than 1', async () => {
      const { result } = renderHook(() => useCartStore());

      act(() => {
        useCartStore.setState({
          items: [
            { product_id: 1, product_name: 'Product 1', product_price: 100, product_image: '', product_category: 'Cat1', product_unit: 'kg', quantity: 2 },
          ],
        });
      });

      await act(async () => {
        await result.current.updateQuantity(1, 0);
      });

      expect(result.current.items[0].quantity).toBe(2); // Should remain unchanged
    });
  });

  describe('removeItem', () => {
    it('should remove item from cart', async () => {
      const { result } = renderHook(() => useCartStore());

      act(() => {
        useCartStore.setState({
          items: [
            { product_id: 1, product_name: 'Product 1', product_price: 100, product_image: '', product_category: 'Cat1', product_unit: 'kg', quantity: 1 },
            { product_id: 2, product_name: 'Product 2', product_price: 200, product_image: '', product_category: 'Cat2', product_unit: 'kg', quantity: 1 },
          ],
        });
      });

      await act(async () => {
        await result.current.removeItem(1);
      });

      expect(result.current.items).toHaveLength(1);
      expect(result.current.items[0].product_id).toBe(2);
    });
  });

  describe('clearCart', () => {
    it('should clear all items from cart', async () => {
      const { result } = renderHook(() => useCartStore());

      act(() => {
        useCartStore.setState({
          items: [
            { product_id: 1, product_name: 'Product 1', product_price: 100, product_image: '', product_category: 'Cat1', product_unit: 'kg', quantity: 1 },
            { product_id: 2, product_name: 'Product 2', product_price: 200, product_image: '', product_category: 'Cat2', product_unit: 'kg', quantity: 1 },
          ],
        });
      });

      await act(async () => {
        await result.current.clearCart();
      });

      expect(result.current.items).toEqual([]);
    });
  });

  describe('clearFeedback', () => {
    it('should clear feedback message', () => {
      const { result } = renderHook(() => useCartStore());

      act(() => {
        useCartStore.setState({ feedbackMessage: 'Test message' });
      });

      act(() => {
        result.current.clearFeedback();
      });

      expect(result.current.feedbackMessage).toBeNull();
    });
  });
});