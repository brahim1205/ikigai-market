import { renderHook, act } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { useWishlistStore } from './useWishlistStore';

// Mock useAuthStore
vi.mock('./useAuthStore', () => ({
  useAuthStore: {
    getState: vi.fn(() => ({ user: null })),
  },
}));

describe('useWishlistStore', () => {
  beforeEach(() => {
    // Reset store state
    useWishlistStore.setState({
      items: [],
      isLoading: false,
    });
  });

  describe('Initial state', () => {
    it('should have correct initial state', () => {
      const { result } = renderHook(() => useWishlistStore());

      expect(result.current.items).toEqual([]);
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('isInWishlist', () => {
    it('should return false for empty wishlist', () => {
      const { result } = renderHook(() => useWishlistStore());

      expect(result.current.isInWishlist(1)).toBe(false);
    });

    it('should return true when item is in wishlist', () => {
      const { result } = renderHook(() => useWishlistStore());

      act(() => {
        useWishlistStore.setState({
          items: [
            { product_id: 1, product_name: 'Product 1', product_price: 100, product_image: '', product_category: 'Cat1', added_at: '2024-01-01' },
          ],
        });
      });

      expect(result.current.isInWishlist(1)).toBe(true);
      expect(result.current.isInWishlist(2)).toBe(false);
    });
  });

  describe('getCount', () => {
    it('should return 0 for empty wishlist', () => {
      const { result } = renderHook(() => useWishlistStore());

      expect(result.current.getCount()).toBe(0);
    });

    it('should return correct count', () => {
      const { result } = renderHook(() => useWishlistStore());

      act(() => {
        useWishlistStore.setState({
          items: [
            { product_id: 1, product_name: 'Product 1', product_price: 100, product_image: '', product_category: 'Cat1', added_at: '2024-01-01' },
            { product_id: 2, product_name: 'Product 2', product_price: 200, product_image: '', product_category: 'Cat2', added_at: '2024-01-01' },
          ],
        });
      });

      expect(result.current.getCount()).toBe(2);
    });
  });

  describe('addItem', () => {
    it('should add new item to wishlist', async () => {
      const { result } = renderHook(() => useWishlistStore());

      const newItem = {
        product_id: 1,
        product_name: 'Test Product',
        product_price: 100,
        product_image: 'test.jpg',
        product_category: 'Test Category',
      };

      await act(async () => {
        await result.current.addItem(newItem);
      });

      expect(result.current.items).toHaveLength(1);
      expect(result.current.items[0]).toEqual({
        ...newItem,
        added_at: expect.any(String),
      });
    });

    it('should not add duplicate items', async () => {
      const { result } = renderHook(() => useWishlistStore());

      const item = {
        product_id: 1,
        product_name: 'Test Product',
        product_price: 100,
        product_image: 'test.jpg',
        product_category: 'Test Category',
      };

      await act(async () => {
        await result.current.addItem(item);
        await result.current.addItem(item);
      });

      expect(result.current.items).toHaveLength(1);
    });
  });

  describe('removeItem', () => {
    it('should remove item from wishlist', async () => {
      const { result } = renderHook(() => useWishlistStore());

      act(() => {
        useWishlistStore.setState({
          items: [
            { product_id: 1, product_name: 'Product 1', product_price: 100, product_image: '', product_category: 'Cat1', added_at: '2024-01-01' },
            { product_id: 2, product_name: 'Product 2', product_price: 200, product_image: '', product_category: 'Cat2', added_at: '2024-01-01' },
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

  describe('toggleItem', () => {
    it('should add item when not in wishlist', async () => {
      const { result } = renderHook(() => useWishlistStore());

      const item = {
        product_id: 1,
        product_name: 'Test Product',
        product_price: 100,
        product_image: 'test.jpg',
        product_category: 'Test Category',
      };

      await act(async () => {
        await result.current.toggleItem(item);
      });

      expect(result.current.items).toHaveLength(1);
      expect(result.current.isInWishlist(1)).toBe(true);
    });

    it('should remove item when already in wishlist', async () => {
      const { result } = renderHook(() => useWishlistStore());

      const item = {
        product_id: 1,
        product_name: 'Test Product',
        product_price: 100,
        product_image: 'test.jpg',
        product_category: 'Test Category',
      };

      await act(async () => {
        await result.current.addItem(item);
        await result.current.toggleItem(item);
      });

      expect(result.current.items).toHaveLength(0);
      expect(result.current.isInWishlist(1)).toBe(false);
    });
  });

  describe('clearWishlist', () => {
    it('should clear all items from wishlist', async () => {
      const { result } = renderHook(() => useWishlistStore());

      act(() => {
        useWishlistStore.setState({
          items: [
            { product_id: 1, product_name: 'Product 1', product_price: 100, product_image: '', product_category: 'Cat1', added_at: '2024-01-01' },
            { product_id: 2, product_name: 'Product 2', product_price: 200, product_image: '', product_category: 'Cat2', added_at: '2024-01-01' },
          ],
        });
      });

      await act(async () => {
        await result.current.clearWishlist();
      });

      expect(result.current.items).toEqual([]);
    });
  });
});