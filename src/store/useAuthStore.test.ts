import { renderHook, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { useAuthStore } from './useAuthStore';
import { getAuthService } from '../services/authService';

// Mock du service d'authentification
vi.mock('../services/authService', () => ({
  getAuthService: vi.fn(() => ({
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    refreshToken: vi.fn(),
  })),
}));

describe('useAuthStore', () => {
  const mockAuthService = {
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    refreshToken: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Reset store state
    useAuthStore.setState({
      user: null,
      accessToken: null,
      loading: false,
      initialized: false,
      autoRefreshInterval: null,
    });
    // Clear localStorage
    localStorage.clear();
    // Mock getAuthService
    (getAuthService as any).mockReturnValue(mockAuthService);
  });

  afterEach(() => {
    // Clean up intervals
    const { autoRefreshInterval } = useAuthStore.getState();
    if (autoRefreshInterval) {
      clearInterval(autoRefreshInterval);
    }
  });

  describe('Initial state', () => {
    it('should have correct initial state', () => {
      const { result } = renderHook(() => useAuthStore());

      expect(result.current.user).toBeNull();
      expect(result.current.accessToken).toBeNull();
      expect(result.current.loading).toBe(false);
      expect(result.current.initialized).toBe(false);
      expect(result.current.autoRefreshInterval).toBeNull();
    });
  });

  describe('setUser', () => {
    it('should set user correctly', () => {
      const { result } = renderHook(() => useAuthStore());
      const mockUser = { id: '1', phone: '+1234567890', firstName: 'John', lastName: 'Doe', role: 'USER' as const };

      result.current.setUser(mockUser);

      expect(result.current.user).toEqual(mockUser);
    });
  });

  describe('setTokens', () => {
    it('should set access token correctly', () => {
      const { result } = renderHook(() => useAuthStore());
      const token = 'mock-access-token';

      result.current.setTokens(token);

      expect(result.current.accessToken).toBe(token);
    });
  });

  describe('setLoading', () => {
    it('should set loading state correctly', () => {
      const { result } = renderHook(() => useAuthStore());

      result.current.setLoading(true);
      expect(result.current.loading).toBe(true);

      result.current.setLoading(false);
      expect(result.current.loading).toBe(false);
    });
  });

  describe('signIn', () => {
    it('should sign in user successfully', async () => {
      const { result } = renderHook(() => useAuthStore());
      const mockLoginResponse = {
        user: { id: '1', phone: '+1234567890', role: 'USER' as const },
        tokens: { accessToken: 'mock-token' }
      };

      mockAuthService.login.mockResolvedValue(mockLoginResponse);

      const { error } = await result.current.signIn('+1234567890', 'password');

      expect(error).toBeNull();
      expect(result.current.user).toEqual(mockLoginResponse.user);
      expect(result.current.accessToken).toBe('mock-token');
      expect(result.current.loading).toBe(false);
      expect(mockAuthService.login).toHaveBeenCalledWith({
        phone: '+1234567890',
        password: 'password'
      });
    });

    it('should handle sign in error', async () => {
      const { result } = renderHook(() => useAuthStore());
      const mockError = new Error('Invalid credentials');

      mockAuthService.login.mockRejectedValue(mockError);

      const { error } = await result.current.signIn('+1234567890', 'wrongpassword');

      expect(error).toEqual(mockError);
      expect(result.current.user).toBeNull();
      expect(result.current.accessToken).toBeNull();
      expect(result.current.loading).toBe(false);
    });

    it('should set loading during sign in', async () => {
      const { result } = renderHook(() => useAuthStore());
      const mockLoginResponse = {
        user: { id: '1', phone: '+1234567890', role: 'USER' as const },
        tokens: { accessToken: 'mock-token' }
      };

      mockAuthService.login.mockResolvedValue(mockLoginResponse);

      const signInPromise = result.current.signIn('+1234567890', 'password');

      expect(result.current.loading).toBe(true);

      await signInPromise;

      expect(result.current.loading).toBe(false);
    });
  });

  describe('signUp', () => {
    it('should sign up user successfully', async () => {
      const { result } = renderHook(() => useAuthStore());
      const mockRegisterResponse = {
        user: { id: '1', phone: '+1234567890', role: 'USER' as const },
        tokens: { accessToken: 'mock-token' }
      };

      mockAuthService.register.mockResolvedValue(mockRegisterResponse);

      const { error, data } = await result.current.signUp('+1234567890', 'password', 'John Doe', 'john@example.com');

      expect(error).toBeNull();
      expect(data).toEqual({ user: mockRegisterResponse.user });
      expect(result.current.user).toEqual(mockRegisterResponse.user);
      expect(result.current.accessToken).toBe('mock-token');
      expect(mockAuthService.register).toHaveBeenCalledWith({
        phone: '+1234567890',
        password: 'password',
        full_name: 'John Doe',
        email: 'john@example.com'
      });
    });

    it('should handle sign up error', async () => {
      const { result } = renderHook(() => useAuthStore());
      const mockError = new Error('User already exists');

      mockAuthService.register.mockRejectedValue(mockError);

      const { error, data } = await result.current.signUp('+1234567890', 'password', 'John Doe');

      expect(error).toEqual(mockError);
      expect(data).toBeNull();
      expect(result.current.user).toBeNull();
      expect(result.current.accessToken).toBeNull();
    });
  });

  describe('signOut', () => {
    it('should sign out user successfully', async () => {
      const { result } = renderHook(() => useAuthStore());

      // Set initial state
      result.current.setUser({ id: '1', phone: '+1234567890', firstName: 'John', lastName: 'Doe', role: 'USER' as const });
      result.current.setTokens('mock-token');

      mockAuthService.logout.mockResolvedValue(undefined);

      await result.current.signOut();

      expect(result.current.user).toBeNull();
      expect(result.current.accessToken).toBeNull();
      expect(result.current.loading).toBe(false);
      expect(mockAuthService.logout).toHaveBeenCalled();
    });

    it('should sign out even if logout API fails', async () => {
      const { result } = renderHook(() => useAuthStore());

      // Set initial state
      result.current.setUser({ id: '1', phone: '+1234567890', firstName: 'John', lastName: 'Doe', role: 'USER' as const });
      result.current.setTokens('mock-token');

      mockAuthService.logout.mockRejectedValue(new Error('API error'));

      await result.current.signOut();

      expect(result.current.user).toBeNull();
      expect(result.current.accessToken).toBeNull();
      expect(result.current.loading).toBe(false);
    });
  });

  describe('getProfile', () => {
    it('should return user profile when user is logged in', async () => {
      const { result } = renderHook(() => useAuthStore());
      const mockUser = { id: '1', phone: '+1234567890', firstName: 'John', lastName: 'Doe', role: 'USER' as const };

      result.current.setUser(mockUser);

      const { error, data } = await result.current.getProfile();

      expect(error).toBeNull();
      expect(data).toEqual({ user: mockUser });
    });

    it('should return error when user is not logged in', async () => {
      const { result } = renderHook(() => useAuthStore());

      const { error, data } = await result.current.getProfile();

      expect(error).toBeInstanceOf(Error);
      expect(error?.message).toBe('Utilisateur non connecté');
      expect(data).toBeNull();
    });
  });

  describe('refreshAccessToken', () => {
    it('should refresh token successfully', async () => {
      const { result } = renderHook(() => useAuthStore());
      const newToken = 'new-access-token';

      mockAuthService.refreshToken.mockResolvedValue({ accessToken: newToken });

      const { error } = await result.current.refreshAccessToken();

      expect(error).toBeNull();
      expect(result.current.accessToken).toBe(newToken);
    });

    it('should sign out user on refresh failure', async () => {
      const { result } = renderHook(() => useAuthStore());

      // Set initial state
      result.current.setUser({ id: '1', phone: '+1234567890', firstName: 'John', lastName: 'Doe', role: 'USER' as const });
      result.current.setTokens('old-token');

      mockAuthService.refreshToken.mockRejectedValue(new Error('Refresh failed'));

      const { error } = await result.current.refreshAccessToken();

      expect(error).toBeInstanceOf(Error);
      expect(result.current.user).toBeNull();
      expect(result.current.accessToken).toBeNull();
    });
  });

  describe('startAutoRefresh and stopAutoRefresh', () => {
    it('should start auto refresh interval', () => {
      const { result } = renderHook(() => useAuthStore());

      result.current.setTokens('mock-token');
      result.current.startAutoRefresh();

      expect(result.current.autoRefreshInterval).not.toBeNull();
    });

    it('should not start auto refresh without token', () => {
      const { result } = renderHook(() => useAuthStore());

      result.current.startAutoRefresh();

      expect(result.current.autoRefreshInterval).toBeNull();
    });

    it('should stop auto refresh interval', () => {
      const { result } = renderHook(() => useAuthStore());

      result.current.setTokens('mock-token');
      result.current.startAutoRefresh();
      expect(result.current.autoRefreshInterval).not.toBeNull();

      result.current.stopAutoRefresh();
      expect(result.current.autoRefreshInterval).toBeNull();
    });
  });

  describe('Persistence', () => {
    it('should persist user and accessToken to localStorage', () => {
      const { result } = renderHook(() => useAuthStore());
      const mockUser = { id: '1', phone: '+1234567890', role: 'USER' as const };

      result.current.setUser(mockUser);
      result.current.setTokens('mock-token');

      // Check localStorage
      const stored = JSON.parse(localStorage.getItem('auth-storage') || '{}');
      expect(stored.state.user).toEqual(mockUser);
      expect(stored.state.accessToken).toBe('mock-token');
    });
  });
});