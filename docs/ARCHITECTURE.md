# 🏗️ Architecture Technique - IKIGAÏ Market Frontend

Ce document décrit l'architecture technique de l'application frontend IKIGAÏ Market, une plateforme e-commerce moderne construite avec React et TypeScript.

## 📋 Vue d'ensemble

IKIGAÏ Market est une application web monopage (SPA) utilisant l'architecture moderne React avec TypeScript. L'application suit les principes de l'architecture modulaire et scalable.

### Technologies principales

- **Framework** : React 18+ avec hooks
- **Langage** : TypeScript strict
- **Build tool** : Vite
- **Routing** : React Router v6
- **State management** : Zustand
- **Styling** : Tailwind CSS
- **Testing** : Vitest + React Testing Library
- **E2E** : Playwright
- **Internationalisation** : react-i18next

## 🏛️ Architecture générale

### Structure modulaire

```
src/
├── components/          # Composants réutilisables
│   ├── ui/             # Bibliothèque de composants de base
│   ├── forms/          # Composants de formulaires
│   ├── layout/         # Composants de mise en page
│   └── features/       # Composants métier
├── pages/              # Pages de l'application
├── services/           # Couche d'abstraction API
├── store/              # Gestion d'état globale
├── hooks/              # Hooks personnalisés
├── lib/                # Utilitaires et configurations
├── i18n/               # Internationalisation
├── router/             # Configuration du routage
├── types/              # Définitions TypeScript
└── test/               # Utilitaires de test
```

### Principes architecturaux

1. **Séparation des préoccupations** : Chaque module a une responsabilité claire
2. **Composabilité** : Composants réutilisables et modulaires
3. **Type safety** : TypeScript strict pour éviter les erreurs runtime
4. **Performance** : Lazy loading, code splitting, optimisation des images
5. **Accessibilité** : Conformité WCAG 2.1 AA
6. **SEO** : Meta tags dynamiques, sitemap, structured data

## 🔧 Couches architecturales

### 1. Couche de présentation (Components)

#### Composants UI de base

```typescript
// components/ui/Button.tsx
interface ButtonProps {
  variant: "primary" | "secondary" | "outline";
  size: "sm" | "md" | "lg";
  disabled?: boolean;
  children: React.ReactNode;
  onClick: () => void;
}

export const Button: React.FC<ButtonProps> = ({
  variant,
  size,
  disabled,
  children,
  onClick,
}) => {
  // Implémentation avec Tailwind CSS
};
```

#### Composants métier (Features)

```typescript
// components/features/ProductCard.tsx
interface ProductCardProps {
  product: Product;
  onAddToCart: (productId: string) => void;
  isInWishlist: boolean;
  onToggleWishlist: (productId: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onAddToCart,
  isInWishlist,
  onToggleWishlist,
}) => {
  // Logique métier isolée
};
```

### 2. Couche de logique métier (Services)

#### Services API

```typescript
// services/productService.ts
export class ProductService {
  private api: ApiClient;

  constructor(api: ApiClient) {
    this.api = api;
  }

  async getProducts(filters: ProductFilters): Promise<Product[]> {
    const response = await this.api.get("/products", { params: filters });
    return response.data;
  }

  async getProductById(id: string): Promise<Product> {
    const response = await this.api.get(`/products/${id}`);
    return response.data;
  }

  async createProduct(product: CreateProductData): Promise<Product> {
    const response = await this.api.post("/products", product);
    return response.data;
  }
}
```

#### Gestion d'état (Store)

```typescript
// store/cartStore.ts
interface CartState {
  items: CartItem[];
  total: number;
  isLoading: boolean;
  error: string | null;
}

interface CartActions {
  addItem: (product: Product, quantity: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  checkout: () => Promise<void>;
}

export const useCartStore = create<CartState & CartActions>((set, get) => ({
  // État initial
  items: [],
  total: 0,
  isLoading: false,
  error: null,

  // Actions
  addItem: (product, quantity) => {
    // Logique d'ajout au panier
  },

  // Autres actions...
}));
```

### 3. Couche d'infrastructure (Lib)

#### Configuration API

```typescript
// lib/api.ts
import axios, { AxiosInstance } from "axios";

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
    // Intercepteur de requête pour ajouter le token
    this.client.interceptors.request.use((config) => {
      const token = localStorage.getItem("auth_token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Intercepteur de réponse pour gérer les erreurs
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Redirection vers login
          window.location.href = "/login";
        }
        return Promise.reject(error);
      },
    );
  }

  // Méthodes HTTP
  get<T>(url: string, config?: any): Promise<AxiosResponse<T>> {
    return this.client.get(url, config);
  }

  post<T>(url: string, data?: any, config?: any): Promise<AxiosResponse<T>> {
    return this.client.post(url, data, config);
  }

  // Autres méthodes...
}
```

#### Utilitaires

```typescript
// lib/utils.ts
export const formatPrice = (price: number, currency = "XOF"): string => {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
  }).format(price);
};

export const debounce = <T extends (...args: any[]) => void>(
  func: T,
  wait: number,
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

export const generateId = (): string => {
  return Math.random().toString(36).substr(2, 9);
};
```

## 🔄 Flux de données

### Pattern de state management

```
User Action → Component → Store Action → Service → API
                                      ↓
API Response ← Service ← Store ← Component ← UI Update
```

### Gestion des erreurs

```typescript
// hooks/useAsync.ts
export const useAsync = <T, E = Error>(
  asyncFunction: () => Promise<T>,
  immediate = true,
) => {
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

  return { ...state, execute, refetch: execute };
};
```

## 🎯 Optimisations de performance

### Code Splitting

```typescript
// router/routes.tsx
import { lazy } from 'react';

const Home = lazy(() => import('../pages/Home'));
const ProductDetail = lazy(() => import('../pages/ProductDetail'));
const Cart = lazy(() => import('../pages/Cart'));

export const routes = [
  {
    path: '/',
    element: <Home />,
  },
  {
    path: '/product/:id',
    element: <ProductDetail />,
  },
  {
    path: '/cart',
    element: <Cart />,
  },
];
```

### Lazy Loading des images

```typescript
// hooks/useImageLazyLoading.ts
export const useImageLazyLoading = (src: string) => {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const imgElement = entry.target as HTMLImageElement;
            imgElement.src = src;
            imgElement.onload = () => setLoaded(true);
            imgElement.onerror = () => setError(true);
            observer.unobserve(imgElement);
          }
        });
      },
      { threshold: 0.1 },
    );

    observer.observe(img);
    return () => observer.disconnect();
  }, [src]);

  return { imgRef, loaded, error };
};
```

### Memoization

```typescript
// components/ProductList.tsx
const ProductList = memo<ProductListProps>(({ products, onProductClick }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onClick={() => onProductClick(product.id)}
        />
      ))}
    </div>
  );
});
```

## 🔐 Sécurité

### Sanitisation des données

```typescript
// lib/sanitizer.ts
import DOMPurify from "dompurify";

export const sanitizeHtml = (html: string): string => {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ["p", "br", "strong", "em", "u"],
    ALLOWED_ATTR: [],
  });
};

export const sanitizeInput = (input: string): string => {
  return input.replace(/[<>]/g, "");
};
```

### Protection CSRF

```typescript
// services/authService.ts
export class AuthService {
  private getCsrfToken(): string {
    return (
      document.cookie
        .split("; ")
        .find((row) => row.startsWith("csrf_token="))
        ?.split("=")[1] || ""
    );
  }

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const csrfToken = this.getCsrfToken();
    return this.api.post("/auth/login", {
      ...credentials,
      csrf_token: csrfToken,
    });
  }
}
```

## 🧪 Tests

### Structure des tests

```
src/
├── components/
│   ├── __tests__/
│   │   ├── Button.test.tsx
│   │   └── ProductCard.test.tsx
├── services/
│   ├── __tests__/
│   │   ├── productService.test.ts
│   │   └── authService.test.ts
├── hooks/
│   ├── __tests__/
│   │   └── useCart.test.ts
└── test/
    ├── utils/
    │   ├── test-utils.tsx
    │   └── mocks/
    └── e2e/
        └── user-journey.spec.ts
```

### Test unitaire

```typescript
// components/__tests__/Button.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { Button } from '../Button';

describe('Button', () => {
  it('renders children correctly', () => {
    render(<Button onClick={() => {}}>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click me</Button>);

    fireEvent.click(screen.getByText('Click me'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('is disabled when disabled prop is true', () => {
    render(<Button onClick={() => {}} disabled>Click me</Button>);
    expect(screen.getByText('Click me')).toBeDisabled();
  });
});
```

### Test d'intégration

```typescript
// services/__tests__/productService.test.ts
import { describe, it, expect, beforeEach, vi } from "vitest";
import { ProductService } from "../productService";
import { ApiClient } from "../../lib/api";

describe("ProductService", () => {
  let service: ProductService;
  let mockApi: jest.Mocked<ApiClient>;

  beforeEach(() => {
    mockApi = {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    } as any;

    service = new ProductService(mockApi);
  });

  describe("getProducts", () => {
    it("calls API with correct parameters", async () => {
      const filters = { category: "electronics", limit: 10 };
      const mockResponse = { data: [] };

      mockApi.get.mockResolvedValue(mockResponse);

      await service.getProducts(filters);

      expect(mockApi.get).toHaveBeenCalledWith("/products", {
        params: filters,
      });
    });
  });
});
```

## 📊 Monitoring et métriques

### Performance monitoring

```typescript
// lib/performance.ts
export const measurePerformance = (name: string, fn: () => void) => {
  const start = performance.now();
  fn();
  const end = performance.now();
  console.log(`${name} took ${end - start} milliseconds`);
};

export const trackPageView = (page: string) => {
  if (typeof window !== "undefined" && window.gtag) {
    window.gtag("config", process.env.VITE_GA_TRACKING_ID!, {
      page_path: page,
    });
  }
};
```

### Error tracking

```typescript
// lib/errorTracking.ts
export const logError = (error: Error, context?: any) => {
  console.error("Error occurred:", error, context);

  // Send to error tracking service
  if (process.env.NODE_ENV === "production") {
    // Sentry, LogRocket, etc.
  }
};

export const logUserAction = (action: string, data?: any) => {
  console.log(`User action: ${action}`, data);

  // Analytics tracking
};
```

## 🚀 Déploiement

### Build optimisation

```typescript
// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { splitVendorChunkPlugin } from "vite";

export default defineConfig({
  plugins: [react(), splitVendorChunkPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom"],
          router: ["react-router-dom"],
          ui: ["@headlessui/react", "lucide-react"],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
});
```

### CDN et cache

- Assets statiques servis via CDN
- Cache headers optimisés
- Service worker pour le cache offline
- Compression gzip/brotli

## 🔮 Évolutivité

### Micro-frontend (futur)

L'architecture permet une migration future vers une approche micro-frontend :

- Modules indépendants
- Communication via événements
- Partage d'état via module federation

### Server-Side Rendering (futur)

Préparation pour SSR avec Next.js ou Remix :

- Composants isomorphes
- Hydratation côté client
- API routes pour les données

---

_Cette architecture évolue avec les besoins du projet. Dernière mise à jour : Décembre 2024_
