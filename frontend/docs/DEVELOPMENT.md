# 💻 Guide de Développement - IKIGAÏ Market Frontend

Ce guide fournit toutes les informations nécessaires pour développer efficacement sur IKIGAÏ Market Frontend.

## 🚀 Démarrage rapide

### Prérequis

- **Node.js** : Version 18+ (recommandé 20+)
- **npm** : Version 8+
- **Git** : Pour le contrôle de version

### Installation

```bash
# Cloner le repository
git clone https://github.com/votre-username/ikigai-market-frontend.git
cd ikigai-market-frontend

# Installer les dépendances
npm install

# Configurer les variables d'environnement
cp .env.example .env.local
# Éditer .env.local avec vos valeurs

# Démarrer le serveur de développement
npm run dev
```

### Scripts disponibles

```bash
# Développement
npm run dev              # Serveur de développement avec HMR
npm run build            # Build de production
npm run preview          # Prévisualisation du build

# Qualité du code
npm run lint             # Vérification ESLint
npm run lint:fix         # Correction automatique ESLint
npm run format           # Formatage Prettier
npm run type-check       # Vérification TypeScript

# Tests
npm run test:run         # Tests unitaires
npm run test:coverage    # Tests avec couverture
npm run test:e2e         # Tests end-to-end
npm run test:all         # Tous les tests

# Utilitaires
npm run generate-sitemap # Générer le sitemap
npm run analyze-bundle   # Analyser la taille du bundle
```

## 🏗️ Structure du projet

### Organisation des fichiers

```
src/
├── components/          # Composants réutilisables
│   ├── ui/             # Bibliothèque de composants de base
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   └── Modal.tsx
│   ├── forms/          # Composants de formulaires
│   │   ├── LoginForm.tsx
│   │   └── ProductForm.tsx
│   ├── layout/         # Composants de mise en page
│   │   ├── Header.tsx
│   │   ├── Footer.tsx
│   │   └── Sidebar.tsx
│   └── features/       # Composants métier
│       ├── ProductCard.tsx
│       ├── CartItem.tsx
│       └── UserProfile.tsx
├── pages/              # Pages de l'application
│   ├── Home.tsx
│   ├── ProductDetail.tsx
│   ├── Cart.tsx
│   └── auth/
│       ├── Login.tsx
│       └── Register.tsx
├── services/           # Couche d'abstraction API
│   ├── api.ts          # Client HTTP
│   ├── authService.ts
│   ├── productService.ts
│   └── cartService.ts
├── store/              # Gestion d'état globale
│   ├── authStore.ts
│   ├── cartStore.ts
│   └── productStore.ts
├── hooks/              # Hooks personnalisés
│   ├── useAuth.ts
│   ├── useCart.ts
│   ├── useLocalStorage.ts
│   └── useDebounce.ts
├── lib/                # Utilitaires et configurations
│   ├── utils.ts        # Fonctions utilitaires
│   ├── constants.ts    # Constantes
│   ├── validation.ts   # Schémas de validation
│   └── config.ts       # Configuration
├── i18n/               # Internationalisation
│   ├── index.ts        # Configuration i18n
│   └── locales/
│       ├── fr.json
│       └── en.json
├── router/             # Configuration du routage
│   ├── routes.tsx      # Définition des routes
│   └── guards.tsx      # Guards de route
├── types/              # Définitions TypeScript
│   ├── index.ts        # Types globaux
│   ├── api.ts          # Types API
│   └── components.ts   # Types composants
└── test/               # Tests et configuration
    ├── utils/          # Utilitaires de test
    ├── mocks/          # Mocks pour les tests
    └── setup.ts        # Configuration Vitest
```

## 🎨 Développement de composants

### Composants UI de base

#### Création d'un composant Button

```typescript
// components/ui/Button.tsx
import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ring-offset-background',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        outline: 'border border-input hover:bg-accent hover:text-accent-foreground',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        link: 'underline-offset-4 hover:underline text-primary',
      },
      size: {
        default: 'h-10 py-2 px-4',
        sm: 'h-9 px-3 rounded-md',
        lg: 'h-11 px-8 rounded-md',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
```

#### Utilisation du composant

```typescript
import { Button } from '../components/ui/Button';

// Usage basique
<Button>Click me</Button>

// Avec variantes
<Button variant="outline" size="lg">
  Outline Button
</Button>

// Avec icône
<Button>
  <Icon className="mr-2 h-4 w-4" />
  Button with icon
</Button>
```

### Composants métier (Features)

#### Création d'un composant ProductCard

```typescript
// components/features/ProductCard.tsx
import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import { Button } from '../ui/Button';
import { useCart } from '../../hooks/useCart';
import { useWishlist } from '../../hooks/useWishlist';
import { formatPrice } from '../../lib/utils';
import type { Product } from '../../types';

interface ProductCardProps {
  product: Product;
  className?: string;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  className
}) => {
  const { addToCart, isLoading } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  const handleAddToCart = async () => {
    try {
      await addToCart(product.id, 1);
    } catch (error) {
      console.error('Failed to add to cart:', error);
    }
  };

  const handleToggleWishlist = () => {
    toggleWishlist(product.id);
  };

  return (
    <div className={`group relative bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow ${className}`}>
      {/* Image */}
      <Link to={`/product/${product.id}`} className="block">
        <div className="aspect-square overflow-hidden rounded-t-lg">
          <img
            src={product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        </div>
      </Link>

      {/* Contenu */}
      <div className="p-4">
        <Link to={`/product/${product.id}`}>
          <h3 className="font-medium text-gray-900 line-clamp-2 hover:text-blue-600">
            {product.name}
          </h3>
        </Link>

        <p className="mt-1 text-sm text-gray-500 line-clamp-2">
          {product.description}
        </p>

        <div className="mt-2 flex items-center justify-between">
          <span className="text-lg font-bold text-gray-900">
            {formatPrice(product.price)}
          </span>

          {product.originalPrice && (
            <span className="text-sm text-gray-500 line-through">
              {formatPrice(product.originalPrice)}
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="mt-4 flex gap-2">
          <Button
            onClick={handleAddToCart}
            disabled={isLoading}
            className="flex-1"
            size="sm"
          >
            <ShoppingCart className="w-4 h-4 mr-2" />
            Ajouter
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleToggleWishlist}
          >
            <Heart
              className={`w-4 h-4 ${isInWishlist ? 'fill-red-500 text-red-500' : ''}`}
            />
          </Button>
        </div>
      </div>
    </div>
  );
};
```

## 🔄 Gestion d'état

### Utilisation de Zustand

#### Création d'un store

```typescript
// store/cartStore.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem, Product } from "../types";

interface CartState {
  items: CartItem[];
  total: number;
  itemCount: number;
  isLoading: boolean;
  error: string | null;
}

interface CartActions {
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  getItemQuantity: (productId: string) => number;
}

type CartStore = CartState & CartActions;

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      // État initial
      items: [],
      total: 0,
      itemCount: 0,
      isLoading: false,
      error: null,

      // Actions
      addItem: (product, quantity = 1) => {
        set((state) => {
          const existingItem = state.items.find(
            (item) => item.product.id === product.id,
          );

          let newItems: CartItem[];

          if (existingItem) {
            newItems = state.items.map((item) =>
              item.product.id === product.id
                ? { ...item, quantity: item.quantity + quantity }
                : item,
            );
          } else {
            newItems = [
              ...state.items,
              {
                product,
                quantity,
                addedAt: new Date(),
              },
            ];
          }

          const total = newItems.reduce(
            (sum, item) => sum + item.product.price * item.quantity,
            0,
          );

          const itemCount = newItems.reduce(
            (sum, item) => sum + item.quantity,
            0,
          );

          return {
            items: newItems,
            total,
            itemCount,
          };
        });
      },

      removeItem: (productId) => {
        set((state) => {
          const newItems = state.items.filter(
            (item) => item.product.id !== productId,
          );

          const total = newItems.reduce(
            (sum, item) => sum + item.product.price * item.quantity,
            0,
          );

          const itemCount = newItems.reduce(
            (sum, item) => sum + item.quantity,
            0,
          );

          return {
            items: newItems,
            total,
            itemCount,
          };
        });
      },

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }

        set((state) => {
          const newItems = state.items.map((item) =>
            item.product.id === productId ? { ...item, quantity } : item,
          );

          const total = newItems.reduce(
            (sum, item) => sum + item.product.price * item.quantity,
            0,
          );

          const itemCount = newItems.reduce(
            (sum, item) => sum + item.quantity,
            0,
          );

          return {
            items: newItems,
            total,
            itemCount,
          };
        });
      },

      clearCart: () => {
        set({
          items: [],
          total: 0,
          itemCount: 0,
        });
      },

      getItemQuantity: (productId) => {
        const item = get().items.find((item) => item.product.id === productId);
        return item?.quantity || 0;
      },
    }),
    {
      name: "cart-storage",
      partialize: (state) => ({
        items: state.items,
        total: state.total,
        itemCount: state.itemCount,
      }),
    },
  ),
);
```

#### Utilisation du store dans un composant

```typescript
// components/CartIcon.tsx
import { ShoppingCart } from 'lucide-react';
import { useCartStore } from '../store/cartStore';

export const CartIcon: React.FC = () => {
  const itemCount = useCartStore((state) => state.itemCount);

  return (
    <div className="relative">
      <ShoppingCart className="w-6 h-6" />
      {itemCount > 0 && (
        <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
          {itemCount > 99 ? '99+' : itemCount}
        </span>
      )}
    </div>
  );
};
```

## 🌐 API et services

### Configuration du client API

```typescript
// lib/api.ts
import axios, { AxiosInstance, AxiosResponse } from "axios";

export class ApiClient {
  private client: AxiosInstance;

  constructor(baseURL: string) {
    this.client = axios.create({
      baseURL,
      timeout: 10000,
      headers: {
        "Content-Type": "application/json",
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Intercepteur de requête
    this.client.interceptors.request.use(
      (config) => {
        // Ajouter le token d'authentification
        const token = localStorage.getItem("auth_token");
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }

        // Ajouter le token CSRF si nécessaire
        const csrfToken = this.getCsrfToken();
        if (csrfToken) {
          config.headers["X-CSRF-Token"] = csrfToken;
        }

        return config;
      },
      (error) => Promise.reject(error),
    );

    // Intercepteur de réponse
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Token expiré, redirection vers login
          localStorage.removeItem("auth_token");
          window.location.href = "/login";
        }

        return Promise.reject(error);
      },
    );
  }

  private getCsrfToken(): string | null {
    const csrfCookie = document.cookie
      .split("; ")
      .find((row) => row.startsWith("csrf_token="));

    return csrfCookie ? csrfCookie.split("=")[1] : null;
  }

  // Méthodes HTTP génériques
  async get<T = any>(url: string, config?: any): Promise<AxiosResponse<T>> {
    return this.client.get(url, config);
  }

  async post<T = any>(
    url: string,
    data?: any,
    config?: any,
  ): Promise<AxiosResponse<T>> {
    return this.client.post(url, data, config);
  }

  async put<T = any>(
    url: string,
    data?: any,
    config?: any,
  ): Promise<AxiosResponse<T>> {
    return this.client.put(url, data, config);
  }

  async delete<T = any>(url: string, config?: any): Promise<AxiosResponse<T>> {
    return this.client.delete(url, config);
  }
}

// Instance globale
export const apiClient = new ApiClient(
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1",
);
```

### Création d'un service

```typescript
// services/productService.ts
import { apiClient } from "../lib/api";
import type {
  Product,
  ProductFilters,
  CreateProductData,
  UpdateProductData,
} from "../types";

export class ProductService {
  async getProducts(filters?: ProductFilters): Promise<Product[]> {
    try {
      const response = await apiClient.get("/products", {
        params: filters,
      });
      return response.data;
    } catch (error) {
      console.error("Failed to fetch products:", error);
      throw new Error("Impossible de charger les produits");
    }
  }

  async getProductById(id: string): Promise<Product> {
    try {
      const response = await apiClient.get(`/products/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch product ${id}:`, error);
      throw new Error("Produit non trouvé");
    }
  }

  async createProduct(data: CreateProductData): Promise<Product> {
    try {
      const response = await apiClient.post("/products", data);
      return response.data;
    } catch (error) {
      console.error("Failed to create product:", error);
      throw new Error("Impossible de créer le produit");
    }
  }

  async updateProduct(id: string, data: UpdateProductData): Promise<Product> {
    try {
      const response = await apiClient.put(`/products/${id}`, data);
      return response.data;
    } catch (error) {
      console.error(`Failed to update product ${id}:`, error);
      throw new Error("Impossible de mettre à jour le produit");
    }
  }

  async deleteProduct(id: string): Promise<void> {
    try {
      await apiClient.delete(`/products/${id}`);
    } catch (error) {
      console.error(`Failed to delete product ${id}:`, error);
      throw new Error("Impossible de supprimer le produit");
    }
  }

  async searchProducts(query: string): Promise<Product[]> {
    try {
      const response = await apiClient.get("/products/search", {
        params: { q: query },
      });
      return response.data;
    } catch (error) {
      console.error("Failed to search products:", error);
      throw new Error("Erreur lors de la recherche");
    }
  }
}

// Instance globale
export const productService = new ProductService();
```

## 🎣 Hooks personnalisés

### Hook pour les opérations asynchrones

```typescript
// hooks/useAsync.ts
import { useState, useEffect, useCallback } from "react";

type AsyncState<T, E = Error> =
  | { status: "idle"; data: null; error: null }
  | { status: "pending"; data: null; error: null }
  | { status: "success"; data: T; error: null }
  | { status: "error"; data: null; error: E };

export function useAsync<T, E = Error>(
  asyncFunction: () => Promise<T>,
  immediate = true,
) {
  const [state, setState] = useState<AsyncState<T, E>>({
    status: "idle",
    data: null,
    error: null,
  });

  const execute = useCallback(async () => {
    setState({ status: "pending", data: null, error: null });

    try {
      const data = await asyncFunction();
      setState({ status: "success", data, error: null });
    } catch (error) {
      setState({ status: "error", data: null, error: error as E });
    }
  }, [asyncFunction]);

  useEffect(() => {
    if (immediate) {
      execute();
    }
  }, [execute, immediate]);

  const reset = useCallback(() => {
    setState({ status: "idle", data: null, error: null });
  }, []);

  return {
    ...state,
    execute,
    reset,
    refetch: execute,
  };
}
```

### Hook pour le localStorage

```typescript
// hooks/useLocalStorage.ts
import { useState, useEffect } from "react";

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
): [T, (value: T | ((val: T) => T)) => void] {
  // État pour stocker la valeur
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  // Fonction pour mettre à jour la valeur
  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore =
        value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  };

  return [storedValue, setValue];
}
```

### Hook pour le debounce

```typescript
// hooks/useDebounce.ts
import { useState, useEffect } from "react";

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}
```

## 🧪 Tests

### Configuration des tests

```typescript
// test/setup.ts
import { expect, afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
import * as matchers from "@testing-library/jest-dom/matchers";

// Extendre les matchers de Vitest
expect.extend(matchers);

// Nettoyer après chaque test
afterEach(() => {
  cleanup();
});
```

### Test d'un composant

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
});
```

### Test d'un service

```typescript
// services/__tests__/productService.test.ts
import { describe, it, expect, beforeEach, vi } from "vitest";
import { ProductService } from "../productService";
import { apiClient } from "../../lib/api";

// Mock de l'API client
vi.mock("../../lib/api", () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe("ProductService", () => {
  let service: ProductService;

  beforeEach(() => {
    service = new ProductService();
    vi.clearAllMocks();
  });

  describe("getProducts", () => {
    it("fetches products successfully", async () => {
      const mockProducts = [
        { id: "1", name: "Product 1" },
        { id: "2", name: "Product 2" },
      ];

      (apiClient.get as any).mockResolvedValue({
        data: mockProducts,
      });

      const result = await service.getProducts();

      expect(apiClient.get).toHaveBeenCalledWith("/products", {
        params: undefined,
      });
      expect(result).toEqual(mockProducts);
    });

    it("handles API errors", async () => {
      const errorMessage = "Network error";
      (apiClient.get as any).mockRejectedValue(new Error(errorMessage));

      await expect(service.getProducts()).rejects.toThrow(
        "Impossible de charger les produits",
      );
    });
  });

  describe("getProductById", () => {
    it("fetches single product", async () => {
      const mockProduct = { id: "1", name: "Product 1" };

      (apiClient.get as any).mockResolvedValue({
        data: mockProduct,
      });

      const result = await service.getProductById("1");

      expect(apiClient.get).toHaveBeenCalledWith("/products/1");
      expect(result).toEqual(mockProduct);
    });
  });
});
```

## 🔧 Outils de développement

### VS Code Extensions recommandées

```json
{
  "recommendations": [
    "bradlc.vscode-tailwindcss",
    "ms-vscode.vscode-typescript-next",
    "esbenp.prettier-vscode",
    "dbaeumer.vscode-eslint",
    "ms-vscode.vscode-json",
    "christian-kohler.path-intellisense",
    "formulahendry.auto-rename-tag",
    "bradlc.vscode-tailwindcss",
    "ms-vscode.test-adapter-converter"
  ]
}
```

### Configuration Prettier

```json
// .prettierrc
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 80,
  "tabWidth": 2,
  "useTabs": false
}
```

### Configuration ESLint

```javascript
// eslint.config.ts
import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/explicit-function-return-type": "off",
    },
  },
);
```

## 🚀 Déploiement

### Build de production

```bash
# Build optimisé
npm run build

# Aperçu du build
npm run preview

# Analyser la taille du bundle
npm run analyze-bundle
```

### Variables d'environnement

```bash
# Production
VITE_API_URL=https://api.votre-domaine.com/
VITE_API_BASE_URL=https://api.votre-domaine.com/api/v1
VITE_SITE_URL=https://votre-domaine.com

# Staging
VITE_API_URL=https://api-staging.votre-domaine.com/
VITE_API_BASE_URL=https://api-staging.votre-domaine.com/api/v1
VITE_SITE_URL=https://staging.votre-domaine.com
```

## 📚 Ressources

### Documentation utile

- [React Documentation](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Vite](https://vitejs.dev/guide/)
- [React Router](https://reactrouter.com/en/main)
- [Zustand](https://zustand-demo.pmnd.rs/)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)

### Bonnes pratiques

- Utiliser des hooks personnalisés pour la logique réutilisable
- Préférer la composition à l'héritage
- Garder les composants petits et focalisés
- Utiliser TypeScript strictement
- Écrire des tests pour la logique métier
- Optimiser les performances (memo, lazy loading)

---

_Dernière mise à jour : Décembre 2024_
