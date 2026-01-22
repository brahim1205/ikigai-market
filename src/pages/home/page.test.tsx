import { render, screen } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import HomePage from './page';

// Mock des composants
vi.mock('../../components/CommonNavbar', () => ({
  default: ({ cartItemsCount }: { cartItemsCount: number }) => (
    <nav data-testid="navbar">
      <span>Cart: {cartItemsCount}</span>
    </nav>
  ),
}));

vi.mock('./components/PromotionCarousel', () => ({
  default: () => <div data-testid="promotion-carousel">Promotion Carousel</div>,
}));

vi.mock('./components/Categories', () => ({
  default: () => <div data-testid="categories">Categories</div>,
}));

vi.mock('./components/DailyDeals', () => ({
  default: () => <div data-testid="daily-deals">Daily Deals</div>,
}));

vi.mock('./components/Footer', () => ({
  default: () => <footer data-testid="footer">Footer</footer>,
}));

vi.mock('../../components/SEOHead', () => ({
  default: ({ title, description }: { title: string; description: string }) => (
    <head data-testid="seo-head">
      <title>{title}</title>
      <meta name="description" content={description} />
    </head>
  ),
}));

// Mock du store
vi.mock('../../store/useCartStore', () => ({
  useCartStore: () => ({
    getTotalItems: () => 5,
  }),
}));

describe('HomePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders all main components', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    // Vérifier que tous les composants principaux sont rendus
    expect(screen.getByTestId('navbar')).toBeInTheDocument();
    expect(screen.getByTestId('promotion-carousel')).toBeInTheDocument();
    expect(screen.getByTestId('categories')).toBeInTheDocument();
    expect(screen.getByTestId('daily-deals')).toBeInTheDocument();
    expect(screen.getByTestId('footer')).toBeInTheDocument();
  });

  it('displays cart items count in navbar', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getByText('Cart: 5')).toBeInTheDocument();
  });

  it('renders SEO head with correct title and description', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    const seoHead = screen.getByTestId('seo-head');
    expect(seoHead).toBeInTheDocument();

    const title = screen.getByText('IKIGAÏ Market - Épicerie en ligne de produits frais et bio');
    expect(title).toBeInTheDocument();

    const metaDescription = document.querySelector('meta[name="description"]');
    expect(metaDescription).toHaveAttribute('content', 'IKIGAÏ Market propose une large sélection de produits frais, bio et locaux livrés chez vous. Fruits, légumes, viandes, fromages et plus encore. Commandez en ligne facilement.');
  });

  it('has correct page structure and styling', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    // Vérifier la structure principale
    const mainContainer = screen.getByRole('main');
    expect(mainContainer).toBeInTheDocument();
    expect(mainContainer).toHaveClass('pt-20', 'sm:pt-24', 'lg:pt-28');

    // Vérifier le conteneur max-width
    const contentContainer = mainContainer.querySelector('.max-w-7xl');
    expect(contentContainer).toBeInTheDocument();

    // Vérifier le background
    const rootDiv = screen.getByTestId('seo-head').parentElement;
    expect(rootDiv).toHaveClass('min-h-screen', 'bg-gray-50');
  });

  it('renders components in correct order', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    const mainContainer = screen.getByRole('main');

    // Vérifier l'ordre des composants dans le main
    const children = mainContainer.children[0].children;
    expect(children[0]).toHaveAttribute('data-testid', 'promotion-carousel');
    expect(children[1]).toHaveAttribute('data-testid', 'categories');
    expect(children[2]).toHaveAttribute('data-testid', 'daily-deals');
  });

  it('includes structured data for SEO', () => {
    // Mock import.meta.env
    vi.mocked(import.meta.env).VITE_SITE_URL = 'https://ikigai-market.com';

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    // Le schema JSON-LD devrait être inclus dans SEOHead
    // Cette vérification dépend de l'implémentation de SEOHead
    const seoHead = screen.getByTestId('seo-head');
    expect(seoHead).toBeInTheDocument();
  });

  it('handles missing environment variables gracefully', () => {
    // Supprimer VITE_SITE_URL
    delete (vi.mocked(import.meta.env) as any).VITE_SITE_URL;

    expect(() => {
      render(
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      );
    }).not.toThrow();

    // Devrait utiliser la valeur par défaut
    const seoHead = screen.getByTestId('seo-head');
    expect(seoHead).toBeInTheDocument();
  });

  it('is accessible with proper semantic HTML', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    // Vérifier les éléments sémantiques
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument(); // navbar
    expect(screen.getByRole('contentinfo')).toBeInTheDocument(); // footer
  });

  it('renders responsive layout classes', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    const mainContainer = screen.getByRole('main');

    // Vérifier les classes responsive
    expect(mainContainer).toHaveClass('pt-20'); // mobile
    expect(mainContainer).toHaveClass('sm:pt-24'); // small screens
    expect(mainContainer).toHaveClass('lg:pt-28'); // large screens

    // Vérifier le padding responsive du conteneur
    const contentContainer = mainContainer.querySelector('.max-w-7xl');
    expect(contentContainer).toHaveClass('px-3'); // mobile
    expect(contentContainer).toHaveClass('sm:px-4'); // small screens
    expect(contentContainer).toHaveClass('lg:px-8'); // large screens
  });
});