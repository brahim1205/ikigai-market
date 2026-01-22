import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { getAuthService, initializeAuthService, ApiError, type LoginRequest, type RegisterRequest } from './authService';

// Mock fetch globally
const fetchMock = vi.fn();
global.fetch = fetchMock;

describe('AuthService', () => {
  const mockGetAccessToken = vi.fn();
  const mockGetRefreshToken = vi.fn();
  const mockRefreshAccessToken = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    // Initialize service before each test
    initializeAuthService(mockGetAccessToken, mockGetRefreshToken, mockRefreshAccessToken);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Initialization', () => {
    it('should throw error when accessing service before initialization', () => {
      // Reset the service instance
      (global as any).authService = undefined;

      expect(() => getAuthService()).toThrow('AuthService not initialized');
    });

    it('should return service instance after initialization', () => {
      const service = getAuthService();
      expect(service).toBeDefined();
      expect(typeof service.login).toBe('function');
      expect(typeof service.register).toBe('function');
      expect(typeof service.logout).toBe('function');
      expect(typeof service.refreshToken).toBe('function');
    });
  });

  describe('login', () => {
    const validLoginData: LoginRequest = {
      phone: '+1234567890',
      password: 'password123'
    };

    const mockLoginResponse = {
      user: {
        id: '1',
        phone: '+1234567890',
        firstName: 'John',
        lastName: 'Doe',
        role: 'USER' as const,
        email: 'john@example.com'
      },
      tokens: {
        accessToken: 'mock-access-token'
      }
    };

    it('should login successfully', async () => {
      const mockResponse = {
        success: true,
        code: 200,
        message: 'Connexion réussie',
        data: mockLoginResponse
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const service = getAuthService();
      const result = await service.login(validLoginData);

      expect(result).toEqual(mockLoginResponse);
      expect(fetchMock).toHaveBeenCalledWith(
        'https://ikiga-market-backend.onrender.com/api/v1/auth/login',
        expect.objectContaining({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(validLoginData)
        })
      );
    });

    it('should include authorization header when token is available', async () => {
      mockGetAccessToken.mockReturnValue('existing-token');

      const mockResponse = {
        success: true,
        code: 200,
        message: 'Connexion réussie',
        data: mockLoginResponse
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const service = getAuthService();
      await service.login(validLoginData);

      expect(fetchMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Bearer existing-token'
          })
        })
      );
    });

    it('should throw ApiError on login failure', async () => {
      const mockErrorResponse = {
        success: false,
        code: 401,
        message: 'Identifiants invalides',
        errors: [{ field: 'password', message: 'Mot de passe incorrect' }]
      };

      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () => Promise.resolve(mockErrorResponse)
      });

      const service = getAuthService();

      await expect(service.login(validLoginData)).rejects.toThrow(ApiError);
      await expect(service.login(validLoginData)).rejects.toThrow('Identifiants invalides');
    });

    it('should handle network errors', async () => {
      fetchMock.mockRejectedValueOnce(new Error('Network error'));

      const service = getAuthService();

      await expect(service.login(validLoginData)).rejects.toThrow(ApiError);
      await expect(service.login(validLoginData)).rejects.toThrow('Erreur de connexion au serveur');
    });

    it('should handle timeout', async () => {
      fetchMock.mockImplementationOnce(() => new Promise((resolve) => {
        // Simulate timeout by not resolving
        setTimeout(() => resolve({ ok: true }), 15000);
      }));

      const service = getAuthService();

      await expect(service.login(validLoginData)).rejects.toThrow(ApiError);
      await expect(service.login(validLoginData)).rejects.toThrow('La requête a expiré');
    });
  });

  describe('register', () => {
    const validRegisterData: RegisterRequest = {
      phone: '+1234567890',
      password: 'password123',
      full_name: 'John Doe',
      email: 'john@example.com'
    };

    const mockRegisterResponse = {
      user: {
        id: '1',
        phone: '+1234567890',
        firstName: 'John',
        lastName: 'Doe',
        role: 'USER' as const,
        email: 'john@example.com'
      },
      tokens: {
        accessToken: 'mock-access-token'
      }
    };

    it('should register successfully', async () => {
      const mockResponse = {
        success: true,
        code: 201,
        message: 'Inscription réussie',
        data: mockRegisterResponse
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const service = getAuthService();
      const result = await service.register(validRegisterData);

      expect(result).toEqual(mockRegisterResponse);
      expect(fetchMock).toHaveBeenCalledWith(
        'https://ikiga-market-backend.onrender.com/api/v1/auth/register',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(validRegisterData)
        })
      );
    });

    it('should handle optional email field', async () => {
      const registerDataWithoutEmail: RegisterRequest = {
        phone: '+1234567890',
        password: 'password123',
        full_name: 'John Doe'
      };

      const mockResponse = {
        success: true,
        code: 201,
        message: 'Inscription réussie',
        data: mockRegisterResponse
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const service = getAuthService();
      await service.register(registerDataWithoutEmail);

      expect(fetchMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: JSON.stringify(registerDataWithoutEmail)
        })
      );
    });
  });

  describe('logout', () => {
    it('should logout successfully', async () => {
      const mockResponse = {
        success: true,
        code: 200,
        message: 'Déconnexion réussie'
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const service = getAuthService();
      await expect(service.logout()).resolves.toBeUndefined();

      expect(fetchMock).toHaveBeenCalledWith(
        'https://ikiga-market-backend.onrender.com/api/v1/auth/logout',
        expect.objectContaining({
          method: 'POST'
        })
      );
    });
  });

  describe('refreshToken', () => {
    const mockRefreshResponse = {
      user: {
        id: '1',
        phone: '+1234567890',
        firstName: 'John',
        lastName: 'Doe',
        role: 'USER' as const
      },
      tokens: {
        accessToken: 'new-access-token'
      }
    };

    it('should refresh token successfully', async () => {
      const mockResponse = {
        success: true,
        code: 200,
        message: 'Token rafraîchi',
        data: mockRefreshResponse
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const service = getAuthService();
      const result = await service.refreshToken();

      expect(result).toEqual({ accessToken: 'new-access-token' });
      expect(fetchMock).toHaveBeenCalledWith(
        'https://ikiga-market-backend.onrender.com/api/v1/auth/refresh',
        expect.objectContaining({
          method: 'POST'
        })
      );
    });
  });

  describe('ApiError', () => {
    it('should create ApiError with message and code', () => {
      const error = new ApiError('Test error', 400);

      expect(error.message).toBe('Test error');
      expect(error.code).toBe(400);
      expect(error.name).toBe('ApiError');
      expect(error.fieldErrors).toEqual({});
    });

    it('should create ApiError with field errors', () => {
      const fieldErrors = { email: 'Invalid email', password: 'Too short' };
      const error = new ApiError('Validation error', 422, fieldErrors);

      expect(error.fieldErrors).toEqual(fieldErrors);
    });
  });
});