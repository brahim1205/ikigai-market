import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { getCategoryService, initializeCategoryService, ApiError, type CreateCategoryRequest, type UpdateCategoryRequest } from './categoryService';

// Mock fetch globally
const fetchMock = vi.fn();
global.fetch = fetchMock;

describe('CategoryService', () => {
  const mockGetAccessToken = vi.fn();
  const mockGetRefreshToken = vi.fn();
  const mockRefreshAccessToken = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    // Initialize service before each test
    initializeCategoryService(mockGetAccessToken, mockGetRefreshToken, mockRefreshAccessToken);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Initialization', () => {
    it('should throw error when accessing service before initialization', () => {
      // Reset the service instance
      (global as any).categoryService = undefined;

      expect(() => getCategoryService()).toThrow('CategoryService not initialized');
    });

    it('should return service instance after initialization', () => {
      const service = getCategoryService();
      expect(service).toBeDefined();
      expect(typeof service.getCategories).toBe('function');
      expect(typeof service.createCategory).toBe('function');
      expect(typeof service.updateCategory).toBe('function');
      expect(typeof service.deleteCategory).toBe('function');
    });
  });

  describe('getCategories', () => {
    it('should fetch categories successfully', async () => {
      const mockCategoriesResponse = {
        data: [
          {
            id: 1,
            name: 'Fruits',
            slug: 'fruits',
            description: 'Fresh fruits',
            icon: '🍎',
            color: '#FF6B35',
            image: null,
            parent_id: null,
            display_order: 1,
            is_active: true,
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-01T00:00:00Z',
            deleted_at: null
          }
        ],
        pagination: {
          page: 1,
          limit: 10,
          total: 1,
          total_pages: 1,
          has_next: false,
          has_prev: false
        },
        _links: {
          self: { href: '/api/v1/categories' }
        }
      };

      const mockResponse = {
        success: true,
        code: 200,
        message: 'Categories retrieved successfully',
        data: mockCategoriesResponse.data,
        pagination: mockCategoriesResponse.pagination,
        _links: mockCategoriesResponse._links
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const service = getCategoryService();
      const result = await service.getCategories();

      expect(result).toEqual(mockCategoriesResponse);
      expect(fetchMock).toHaveBeenCalledWith(
        'https://ikiga-market-backend.onrender.com/api/v1/categories',
        expect.objectContaining({
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          }
        })
      );
    });

    it('should apply filters correctly', async () => {
      const mockResponse = {
        success: true,
        code: 200,
        message: 'Categories retrieved successfully',
        data: [],
        pagination: { page: 1, limit: 10, total: 0, total_pages: 0, has_next: false, has_prev: false },
        _links: { self: { href: '/api/v1/categories' } }
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const service = getCategoryService();
      await service.getCategories({
        search: 'fruits',
        is_active: true,
        page: 1,
        limit: 20,
        sort_by: 'name',
        sort_order: 'asc'
      });

      expect(fetchMock).toHaveBeenCalledWith(
        'https://ikiga-market-backend.onrender.com/api/v1/categories?search=fruits&is_active=true&page=1&limit=20&sort_by=name&sort_order=asc',
        expect.any(Object)
      );
    });
  });

  describe('getPublicCategories', () => {
    it('should fetch public categories', async () => {
      const mockResponse = {
        success: true,
        code: 200,
        message: 'Public categories retrieved successfully',
        data: [],
        pagination: { page: 1, limit: 10, total: 0, total_pages: 0, has_next: false, has_prev: false },
        _links: { self: { href: '/api/v1/categories/public' } }
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const service = getCategoryService();
      const result = await service.getPublicCategories();

      expect(result.data).toEqual([]);
      expect(fetchMock).toHaveBeenCalledWith(
        'https://ikiga-market-backend.onrender.com/api/v1/categories/public',
        expect.any(Object)
      );
    });
  });

  describe('createCategory', () => {
    const validCategoryData: CreateCategoryRequest = {
      name: 'New Category',
      slug: 'new-category',
      description: 'A new category',
      icon: '📁',
      color: '#FF6B35',
      display_order: 1,
      is_active: true
    };

    it('should create category successfully', async () => {
      const mockCreatedCategory = {
        id: 1,
        ...validCategoryData,
        image: null,
        parent_id: null,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        deleted_at: null
      };

      const mockResponse = {
        success: true,
        code: 201,
        message: 'Category created successfully',
        data: mockCreatedCategory
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const service = getCategoryService();
      const result = await service.createCategory(validCategoryData);

      expect(result).toEqual(mockCreatedCategory);
      expect(fetchMock).toHaveBeenCalledWith(
        'https://ikiga-market-backend.onrender.com/api/v1/categories',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(validCategoryData)
        })
      );
    });
  });

  describe('updateCategory', () => {
    const updateData: UpdateCategoryRequest = {
      name: 'Updated Category',
      is_active: false
    };

    it('should update category successfully', async () => {
      const mockUpdatedCategory = {
        id: 1,
        name: 'Updated Category',
        slug: 'updated-category',
        description: 'Updated description',
        icon: '📁',
        color: '#FF6B35',
        image: null,
        parent_id: null,
        display_order: 1,
        is_active: false,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        deleted_at: null
      };

      const mockResponse = {
        success: true,
        code: 200,
        message: 'Category updated successfully',
        data: mockUpdatedCategory
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const service = getCategoryService();
      const result = await service.updateCategory(1, updateData);

      expect(result).toEqual(mockUpdatedCategory);
      expect(fetchMock).toHaveBeenCalledWith(
        'https://ikiga-market-backend.onrender.com/api/v1/categories/1',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify(updateData)
        })
      );
    });
  });

  describe('deleteCategory', () => {
    it('should delete category successfully', async () => {
      const mockResponse = {
        success: true,
        code: 200,
        message: 'Category deleted successfully'
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const service = getCategoryService();
      const result = await service.deleteCategory(1);

      expect(result).toEqual({ message: 'Category deleted successfully' });
      expect(fetchMock).toHaveBeenCalledWith(
        'https://ikiga-market-backend.onrender.com/api/v1/categories/1',
        expect.objectContaining({
          method: 'DELETE'
        })
      );
    });
  });

  describe('getCategoryById', () => {
    it('should fetch category by ID', async () => {
      const mockCategory = {
        id: 1,
        name: 'Test Category',
        slug: 'test-category',
        description: 'Test description',
        icon: '📁',
        color: '#FF6B35',
        image: null,
        parent_id: null,
        display_order: 1,
        is_active: true,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        deleted_at: null
      };

      const mockResponse = {
        success: true,
        code: 200,
        message: 'Category retrieved successfully',
        data: mockCategory
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const service = getCategoryService();
      const result = await service.getCategoryById(1);

      expect(result).toEqual(mockCategory);
      expect(fetchMock).toHaveBeenCalledWith(
        'https://ikiga-market-backend.onrender.com/api/v1/categories/1',
        expect.any(Object)
      );
    });
  });

  describe('toggleCategoryStatus', () => {
    it('should toggle category status', async () => {
      const mockUpdatedCategory = {
        id: 1,
        name: 'Test Category',
        slug: 'test-category',
        is_active: false,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      };

      const mockResponse = {
        success: true,
        code: 200,
        message: 'Category status updated successfully',
        data: mockUpdatedCategory
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const service = getCategoryService();
      const result = await service.toggleCategoryStatus(1, false);

      expect(result).toEqual(mockUpdatedCategory);
      expect(fetchMock).toHaveBeenCalledWith(
        'https://ikiga-market-backend.onrender.com/api/v1/categories/1/status',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ is_active: false })
        })
      );
    });
  });

  describe('Error handling', () => {
    it('should throw ApiError on API failure', async () => {
      const mockErrorResponse = {
        success: false,
        code: 404,
        message: 'Category not found',
        error: {
          message: 'Category not found',
          code: 404
        }
      };

      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: () => Promise.resolve(mockErrorResponse)
      });

      const service = getCategoryService();

      await expect(service.getCategoryById(999)).rejects.toThrow(ApiError);
      await expect(service.getCategoryById(999)).rejects.toThrow('Category not found');
    });

    it('should handle network errors', async () => {
      fetchMock.mockRejectedValueOnce(new Error('Network error'));

      const service = getCategoryService();

      await expect(service.getCategories()).rejects.toThrow(ApiError);
      await expect(service.getCategories()).rejects.toThrow('Erreur de connexion au serveur');
    });
  });

  describe('Authorization', () => {
    it('should include authorization header when token is available', async () => {
      mockGetAccessToken.mockReturnValue('mock-token');

      const mockResponse = {
        success: true,
        code: 200,
        message: 'Categories retrieved successfully',
        data: [],
        pagination: { page: 1, limit: 10, total: 0, total_pages: 0, has_next: false, has_prev: false },
        _links: { self: { href: '/api/v1/categories' } }
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const service = getCategoryService();
      await service.getCategories();

      expect(fetchMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Bearer mock-token'
          })
        })
      );
    });
  });
});