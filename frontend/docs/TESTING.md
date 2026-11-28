# 🧪 Guide de Tests - IKIGAÏ Market Frontend

Ce guide détaille la stratégie de tests pour IKIGAÏ Market Frontend, incluant les tests unitaires, d'intégration et end-to-end.

## 📋 Vue d'ensemble

### Stratégie de test

Nous adoptons une approche de test moderne avec :

- **Tests unitaires** : Composants, hooks, utilitaires
- **Tests d'intégration** : Interactions entre composants
- **Tests E2E** : Parcours utilisateur complets
- **Couverture de code** : Objectif 70% minimum

### Outils utilisés

- **Framework de test** : Vitest (remplace Jest pour Vite)
- **Tests de composants** : React Testing Library
- **Tests E2E** : Playwright
- **Mocking** : Vitest mocks + MSW (Mock Service Worker)
- **Couverture** : Istanbul via Vitest

## 🚀 Configuration

### Fichiers de configuration

#### Vitest (`vitest.config.ts`)

```typescript
/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    coverage: {
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'src/test/',
        '**/*.d.ts',
        '**/*.config.*',
        '**/index.ts',
        'src/main.tsx',
      ],
      thresholds: {
        global: {
          branches: 70,
          functions: 70,
          lines: 70,
          statements: 70,
        },
      },
    },
  },
});
```

#### Setup des tests (`src/test/setup.ts`)

```typescript
import { expect, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import * as matchers from '@testing-library/jest-dom/matchers';
import { server } from './mocks/server';

// Extendre les matchers de Vitest
expect.extend(matchers);

// Nettoyer après chaque test
afterEach(() => {
  cleanup();
});

// Mock Service Worker
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

#### Utilitaires de test (`src/test/utils.tsx`)

```typescript
import React, { ReactElement } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Créer un QueryClient pour les tests
const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
      mutations: {
        retry: false,
      },
    },
  });

// Wrapper de test personnalisé
const AllTheProviders: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  return (
    <QueryClientProvider client={createTestQueryClient()}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  );
};

// Fonction render personnalisée
const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) => render(ui, { wrapper: AllTheProviders, ...options });

// Réexporter tout depuis RTL
export * from '@testing-library/react';

// Override render method
export { customRender as render };
```

## 🧩 Tests unitaires

### Tests de composants

#### Test d'un composant simple

```typescript
// components/ui/__tests__/Button.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { Button } from '../Button';

describe('Button', () => {
  it('renders children correctly', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click me</Button>);

    fireEvent.click(screen.getByText('Click me'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('applies correct variant classes', () => {
    render(<Button variant="outline">Outline</Button>);
    const button = screen.getByText('Outline');

    expect(button).toHaveClass('border', 'border-input');
  });

  it('is disabled when disabled prop is true', () => {
    render(<Button disabled>Disabled</Button>);
    expect(screen.getByText('Disabled')).toBeDisabled();
  });

  it('shows loading state', () => {
    render(<Button loading>Loading</Button>);
    expect(screen.getByText('Loading')).toBeDisabled();
    expect(screen.getByText('Loading')).toHaveAttribute('aria-busy', 'true');
  });

  it('forwards ref correctly', () => {
    const ref = React.createRef<HTMLButtonElement>();
    render(<Button ref={ref}>Button</Button>);
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });
});
```

#### Test d'un composant avec hooks

```typescript
// components/features/__tests__/ProductCard.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProductCard } from '../ProductCard';
import { useCart } from '../../../hooks/useCart';
import { useWishlist } from '../../../hooks/useWishlist';

// Mock des hooks
vi.mock('../../../hooks/useCart');
vi.mock('../../../hooks/useWishlist');

const mockUseCart = vi.mocked(useCart);
const mockUseWishlist = vi.mocked(useWishlist);

describe('ProductCard', () => {
  const mockProduct = {
    id: '1',
    name: 'Test Product',
    description: 'A test product',
    price: 100,
    images: ['/test-image.jpg'],
    category: 'test',
  };

  beforeEach(() => {
    mockUseCart.mockReturnValue({
      addToCart: vi.fn(),
      isLoading: false,
    });

    mockUseWishlist.mockReturnValue({
      toggleWishlist: vi.fn(),
      isInWishlist: false,
    });
  });

  it('renders product information correctly', () => {
    render(<ProductCard product={mockProduct} />);

    expect(screen.getByText('Test Product')).toBeInTheDocument();
    expect(screen.getByText('A test product')).toBeInTheDocument();
    expect(screen.getByText('100 FCFA')).toBeInTheDocument();
  });

  it('calls addToCart when add button is clicked', async () => {
    const mockAddToCart = vi.fn().mockResolvedValue(undefined);
    mockUseCart.mockReturnValue({
      addToCart: mockAddToCart,
      isLoading: false,
    });

    render(<ProductCard product={mockProduct} />);

    const addButton = screen.getByText('Ajouter');
    fireEvent.click(addButton);

    await waitFor(() => {
      expect(mockAddToCart).toHaveBeenCalledWith('1', 1);
    });
  });

  it('shows loading state when adding to cart', () => {
    mockUseCart.mockReturnValue({
      addToCart: vi.fn(),
      isLoading: true,
    });

    render(<ProductCard product={mockProduct} />);

    const addButton = screen.getByText('Ajouter');
    expect(addButton).toBeDisabled();
  });

  it('toggles wishlist when heart button is clicked', () => {
    const mockToggleWishlist = vi.fn();
    mockUseWishlist.mockReturnValue({
      toggleWishlist: mockToggleWishlist,
      isInWishlist: false,
    });

    render(<ProductCard product={mockProduct} />);

    const heartButton = screen.getByRole('button', { name: /wishlist/i });
    fireEvent.click(heartButton);

    expect(mockToggleWishlist).toHaveBeenCalledWith('1');
  });

  it('shows filled heart when product is in wishlist', () => {
    mockUseWishlist.mockReturnValue({
      toggleWishlist: vi.fn(),
      isInWishlist: true,
    });

    render(<ProductCard product={mockProduct} />);

    const heartIcon = screen.getByTestId('heart-icon');
    expect(heartIcon).toHaveClass('fill-red-500');
  });
});
```

### Tests de hooks personnalisés

```typescript
// hooks/__tests__/useDebounce.test.ts
import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useDebounce } from '../useDebounce';

describe('useDebounce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllTimers();
  });

  it('returns initial value immediately', () => {
    const { result } = renderHook(() => useDebounce('initial', 500));
    expect(result.current).toBe('initial');
  });

  it('debounces value changes', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      {
        initialProps: { value: 'initial', delay: 500 },
      }
    );

    // Changer la valeur
    rerender({ value: 'changed', delay: 500 });

    // La valeur ne devrait pas changer immédiatement
    expect(result.current).toBe('initial');

    // Avancer le temps
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Maintenant la valeur devrait être mise à jour
    expect(result.current).toBe('changed');
  });

  it('resets timer when value changes again', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      {
        initialProps: { value: 'initial', delay: 500 },
      }
    );

    // Premier changement
    rerender({ value: 'first', delay: 500 });
    act(() => {
      vi.advanceTimersByTime(300);
    });

    // Deuxième changement avant la fin du délai
    rerender({ value: 'second', delay: 500 });
    act(() => {
      vi.advanceTimersByTime(300);
    });

    // Devrait encore être 'initial'
    expect(result.current).toBe('initial');

    // Attendre le délai complet après le deuxième changement
    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(result.current).toBe('second');
  });
});
```

### Tests de services

```typescript
// services/__tests__/productService.test.ts
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ProductService } from '../productService';
import { apiClient } from '../../lib/api';

// Mock de l'API client
vi.mock('../../lib/api', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('ProductService', () => {
  let service: ProductService;

  beforeEach(() => {
    service = new ProductService();
    vi.clearAllMocks();
  });

  describe('getProducts', () => {
    it('fetches products successfully', async () => {
      const mockProducts = [
        { id: '1', name: 'Product 1', price: 100 },
        { id: '2', name: 'Product 2', price: 200 },
      ];

      (apiClient.get as any).mockResolvedValue({
        data: mockProducts,
      });

      const result = await service.getProducts();

      expect(apiClient.get).toHaveBeenCalledWith('/products', {
        params: undefined,
      });
      expect(result).toEqual(mockProducts);
    });

    it('passes filters as query parameters', async () => {
      const filters = { category: 'electronics', limit: 10 };

      (apiClient.get as any).mockResolvedValue({
        data: [],
      });

      await service.getProducts(filters);

      expect(apiClient.get).toHaveBeenCalledWith('/products', {
        params: filters,
      });
    });

    it('handles API errors', async () => {
      const errorMessage = 'Network error';
      (apiClient.get as any).mockRejectedValue(new Error(errorMessage));

      await expect(service.getProducts()).rejects.toThrow(
        'Impossible de charger les produits'
      );
    });
  });

  describe('getProductById', () => {
    it('fetches single product', async () => {
      const mockProduct = { id: '1', name: 'Product 1', price: 100 };

      (apiClient.get as any).mockResolvedValue({
        data: mockProduct,
      });

      const result = await service.getProductById('1');

      expect(apiClient.get).toHaveBeenCalledWith('/products/1');
      expect(result).toEqual(mockProduct);
    });

    it('throws error for non-existent product', async () => {
      (apiClient.get as any).mockRejectedValue(new Error('Not found'));

      await expect(service.getProductById('999')).rejects.toThrow(
        'Produit non trouvé'
      );
    });
  });

  describe('createProduct', () => {
    it('creates product successfully', async () => {
      const productData = {
        name: 'New Product',
        price: 150,
        description: 'A new product',
      };
      const createdProduct = { id: '3', ...productData };

      (apiClient.post as any).mockResolvedValue({
        data: createdProduct,
      });

      const result = await service.createProduct(productData);

      expect(apiClient.post).toHaveBeenCalledWith('/products', productData);
      expect(result).toEqual(createdProduct);
    });
  });
});
```

## 🔗 Tests d'intégration

### Tests de formulaires

```typescript
// components/forms/__tests__/LoginForm.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { LoginForm } from '../LoginForm';
import { useAuth } from '../../../hooks/useAuth';

// Mock du hook d'authentification
vi.mock('../../../hooks/useAuth');

const mockUseAuth = vi.mocked(useAuth);

describe('LoginForm', () => {
  const mockLogin = vi.fn();

  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      login: mockLogin,
      isLoading: false,
      error: null,
    });
  });

  it('renders form fields correctly', () => {
    render(<LoginForm />);

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/mot de passe/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /se connecter/i })).toBeInTheDocument();
  });

  it('shows validation errors for empty fields', async () => {
    render(<LoginForm />);

    const submitButton = screen.getByRole('button', { name: /se connecter/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/email requis/i)).toBeInTheDocument();
      expect(screen.getByText(/mot de passe requis/i)).toBeInTheDocument();
    });
  });

  it('calls login with form data on submit', async () => {
    mockLogin.mockResolvedValue(undefined);

    render(<LoginForm />);

    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/mot de passe/i);
    const submitButton = screen.getByRole('button', { name: /se connecter/i });

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123',
      });
    });
  });

  it('shows loading state during submission', async () => {
    mockUseAuth.mockReturnValue({
      login: mockLogin,
      isLoading: true,
      error: null,
    });

    render(<LoginForm />);

    const submitButton = screen.getByRole('button', { name: /se connecter/i });
    expect(submitButton).toBeDisabled();
    expect(submitButton).toHaveTextContent(/chargement/i);
  });

  it('displays error message on login failure', () => {
    mockUseAuth.mockReturnValue({
      login: mockLogin,
      isLoading: false,
      error: 'Invalid credentials',
    });

    render(<LoginForm />);

    expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
  });
});
```

### Tests de pages

```typescript
// pages/__tests__/ProductDetail.test.tsx
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProductDetail } from '../ProductDetail';
import { productService } from '../../services/productService';

// Mock du service
vi.mock('../../services/productService');

const mockProductService = vi.mocked(productService);

describe('ProductDetail', () => {
  const mockProduct = {
    id: '1',
    name: 'Test Product',
    description: 'A detailed description',
    price: 299,
    images: ['/image1.jpg', '/image2.jpg'],
    category: 'electronics',
    stock: 10,
    rating: 4.5,
    reviews: [],
  };

  beforeEach(() => {
    mockProductService.getProductById.mockResolvedValue(mockProduct);
  });

  const renderWithRouter = (productId: string) => {
    return render(
      <MemoryRouter initialEntries={[`/product/${productId}`]}>
        <Routes>
          <Route path="/product/:id" element={<ProductDetail />} />
        </Routes>
      </MemoryRouter>
    );
  };

  it('displays loading state initially', () => {
    renderWithRouter('1');
    expect(screen.getByText(/chargement/i)).toBeInTheDocument();
  });

  it('displays product details after loading', async () => {
    renderWithRouter('1');

    await waitFor(() => {
      expect(screen.getByText('Test Product')).toBeInTheDocument();
    });

    expect(screen.getByText('A detailed description')).toBeInTheDocument();
    expect(screen.getByText('299 FCFA')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument(); // Stock
  });

  it('displays error message when product not found', async () => {
    mockProductService.getProductById.mockRejectedValue(
      new Error('Product not found')
    );

    renderWithRouter('999');

    await waitFor(() => {
      expect(screen.getByText(/produit non trouvé/i)).toBeInTheDocument();
    });
  });

  it('calls service with correct product ID', async () => {
    renderWithRouter('1');

    await waitFor(() => {
      expect(mockProductService.getProductById).toHaveBeenCalledWith('1');
    });
  });
});
```

## 🌐 Tests End-to-End (E2E)

### Configuration Playwright

#### `playwright.config.ts`

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 12'] },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
```

### Tests E2E

#### Test de parcours utilisateur complet

```typescript
// e2e/user-journey.spec.ts
import { test, expect } from '@playwright/test';

test.describe('User Journey', () => {
  test('complete purchase flow', async ({ page }) => {
    // Aller sur la page d'accueil
    await page.goto('/');

    // Vérifier que la page se charge
    await expect(page).toHaveTitle(/IKIGAÏ Market/);

    // Naviguer vers les produits
    await page.click('text=Produits');

    // Attendre que les produits se chargent
    await page.waitForSelector('[data-testid="product-card"]');

    // Cliquer sur le premier produit
    await page.click('[data-testid="product-card"]:first-child');

    // Vérifier les détails du produit
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('[data-testid="product-price"]')).toBeVisible();

    // Ajouter au panier
    await page.click('[data-testid="add-to-cart"]');

    // Vérifier que le panier est mis à jour
    await expect(page.locator('[data-testid="cart-count"]')).toHaveText('1');

    // Aller au panier
    await page.click('[data-testid="cart-link"]');

    // Vérifier le contenu du panier
    await expect(page.locator('[data-testid="cart-item"]')).toBeVisible();

    // Procéder au checkout
    await page.click('text=Commander');

    // Remplir le formulaire de livraison (si non connecté)
    await page.fill('[data-testid="email"]', 'test@example.com');
    await page.fill('[data-testid="firstName"]', 'John');
    await page.fill('[data-testid="lastName"]', 'Doe');
    await page.fill('[data-testid="address"]', '123 Test Street');

    // Sélectionner la méthode de paiement
    await page.click('[data-testid="payment-method-cash"]');

    // Confirmer la commande
    await page.click('text=Confirmer la commande');

    // Vérifier la page de confirmation
    await expect(page.locator('text=Commande confirmée')).toBeVisible();
    await expect(page.locator('[data-testid="order-number"]')).toBeVisible();
  });

  test('search functionality', async ({ page }) => {
    await page.goto('/');

    // Utiliser la barre de recherche
    await page.fill('[data-testid="search-input"]', 'ordinateur');
    await page.click('[data-testid="search-button"]');

    // Vérifier les résultats
    await expect(page.locator('[data-testid="search-results"]')).toBeVisible();
    await expect(page.locator('text=ordinateur')).toBeVisible();
  });

  test('user authentication', async ({ page }) => {
    await page.goto('/login');

    // Remplir le formulaire de connexion
    await page.fill('[data-testid="email"]', 'user@example.com');
    await page.fill('[data-testid="password"]', 'password123');
    await page.click('text=Se connecter');

    // Vérifier la redirection
    await expect(page).toHaveURL('/dashboard');

    // Vérifier que l'utilisateur est connecté
    await expect(page.locator('[data-testid="user-menu"]')).toBeVisible();
  });
});
```

#### Test d'accessibilité

```typescript
// e2e/accessibility.spec.ts
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Accessibility', () => {
  test('homepage should not have accessibility violations', async ({ page }) => {
    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('product page should be keyboard navigable', async ({ page }) => {
    await page.goto('/product/1');

    // Tab navigation
    await page.keyboard.press('Tab');
    await expect(page.locator('button:focus')).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(page.locator('a:focus')).toBeVisible();
  });

  test('forms should have proper labels', async ({ page }) => {
    await page.goto('/login');

    const emailInput = page.locator('[data-testid="email"]');
    const passwordInput = page.locator('[data-testid="password"]');

    await expect(emailInput).toHaveAttribute('aria-label', /email/i);
    await expect(passwordInput).toHaveAttribute('aria-label', /mot de passe/i);
  });
});
```

## 🎭 Mocking

### Mock Service Worker (MSW)

#### Configuration MSW (`src/test/mocks/server.ts`)

```typescript
import { setupServer } from 'msw/node';
import { rest } from 'msw';

export const handlers = [
  // Mock des produits
  rest.get('/api/v1/products', (req, res, ctx) => {
    return res(
      ctx.json([
        {
          id: '1',
          name: 'Test Product',
          price: 100,
          description: 'A test product',
          images: ['/test-image.jpg'],
          category: 'test',
        },
      ])
    );
  }),

  // Mock d'un produit spécifique
  rest.get('/api/v1/products/:id', (req, res, ctx) => {
    const { id } = req.params;

    if (id === '1') {
      return res(
        ctx.json({
          id: '1',
          name: 'Test Product',
          price: 100,
          description: 'A test product',
          images: ['/test-image.jpg'],
          category: 'test',
        })
      );
    }

    return res(ctx.status(404), ctx.json({ message: 'Product not found' }));
  }),

  // Mock de l'authentification
  rest.post('/api/v1/auth/login', async (req, res, ctx) => {
    const { email, password } = await req.json();

    if (email === 'test@example.com' && password === 'password123') {
      return res(
        ctx.json({
          user: { id: '1', email, name: 'Test User' },
          token: 'fake-jwt-token',
        })
      );
    }

    return res(
      ctx.status(401),
      ctx.json({ message: 'Invalid credentials' })
    );
  }),
];

export const server = setupServer(...handlers);
```

#### Utilisation dans les tests

```typescript
// services/__tests__/authService.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { AuthService } from '../authService';
import { server } from '../../test/mocks/server';
import { rest } from 'msw';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    service = new AuthService();
  });

  it('logs in user successfully', async () => {
    const result = await service.login({
      email: 'test@example.com',
      password: 'password123',
    });

    expect(result.user.email).toBe('test@example.com');
    expect(result.token).toBe('fake-jwt-token');
  });

  it('handles login failure', async () => {
    server.use(
      rest.post('/api/v1/auth/login', (req, res, ctx) => {
        return res(ctx.status(401), ctx.json({ message: 'Invalid credentials' }));
      })
    );

    await expect(
      service.login({
        email: 'wrong@example.com',
        password: 'wrongpassword',
      })
    ).rejects.toThrow('Invalid credentials');
  });
});
```

## 📊 Métriques et couverture

### Scripts npm pour les tests

```json
// package.json
{
  "scripts": {
    "test": "vitest",
    "test:run": "vitest run",
    "test:coverage": "vitest run --coverage",
    "test:ui": "vitest --ui",
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui",
    "test:all": "npm run test:run && npm run test:e2e"
  }
}
```

### Rapport de couverture

```bash
# Générer le rapport de couverture
npm run test:coverage

# Le rapport sera disponible dans coverage/
# - coverage/index.html : Rapport HTML interactif
# - coverage/coverage-final.json : Données JSON
```

### Seuils de couverture

```typescript
// vitest.config.ts
coverage: {
  thresholds: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70,
    },
    // Seuils spécifiques par fichier/dossier
    'src/components/': {
      branches: 80,
      functions: 80,
    },
    'src/services/': {
      branches: 90,
      functions: 90,
    },
  },
}
```

## 🔧 Bonnes pratiques

### Règles générales

1. **Nommer les tests clairement** : Décrire le comportement testé
2. **Un test = un comportement** : Chaque test ne vérifie qu'une chose
3. **Tests indépendants** : Les tests ne doivent pas dépendre les uns des autres
4. **Mock external dependencies** : API, timers, localStorage
5. **Test user behavior** : Se concentrer sur ce que voit l'utilisateur

### Tests de composants

- Utiliser `data-testid` pour les éléments difficiles à cibler
- Tester l'accessibilité avec `getByRole` quand possible
- Vérifier les états de chargement et d'erreur
- Tester les interactions utilisateur (clics, saisie)

### Tests de hooks

- Utiliser `renderHook` de React Testing Library
- Tester les effets secondaires et les changements d'état
- Mock les dépendances externes

### Tests E2E

- Tester les parcours utilisateur complets
- Vérifier l'accessibilité
- Tester sur différents navigateurs et appareils
- Utiliser des données de test réalistes

## 🚀 Intégration CI/CD

### GitHub Actions

```yaml
# .github/workflows/test.yml
name: Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
          cache: 'npm'

      - run: npm ci
      - run: npm run lint
      - run: npm run type-check
      - run: npm run test:run
      - run: npm run test:coverage

      # Upload coverage reports
      - uses: codecov/codecov-action@v3
        with:
          file: ./coverage/coverage-final.json

  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
          cache: 'npm'

      - run: npm ci
      - run: npm run build
      - run: npm run test:e2e
```

---

*Dernière mise à jour : Décembre 2024*