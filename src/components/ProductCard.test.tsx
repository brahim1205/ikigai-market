 import { render, screen, fireEvent } from '@testing-library/react';
 import { vi, describe, it, expect, beforeEach } from 'vitest';
 import ProductCard from './ProductCard';

const mockProduct = {
  id: 1,
  name: 'Test Product',
  price: 1000,
  image: 'test-image.jpg',
  category: 'Test Category',
  unit: 'kg',
  rating: 4.5,
  reviews: 10,
  stock: 5,
};

const mockOnAddToCart = vi.fn();
const mockOnToggleFavorite = vi.fn();

describe('ProductCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders product information correctly', () => {
    render(
      <ProductCard
        product={mockProduct}
        onAddToCart={mockOnAddToCart}
        onToggleFavorite={mockOnToggleFavorite}
        isFavorite={false}
      />
    );

    expect(screen.getByText('Test Product')).toBeInTheDocument();
    expect(screen.getByText('4.5')).toBeInTheDocument();
    expect(screen.getByText('(10)')).toBeInTheDocument();
    expect(screen.getByText('1 000 FCFA')).toBeInTheDocument();
  });

  it('calls onAddToCart when add to cart button is clicked', () => {
    render(
      <ProductCard
        product={mockProduct}
        onAddToCart={mockOnAddToCart}
        onToggleFavorite={mockOnToggleFavorite}
        isFavorite={false}
      />
    );

    const addToCartButton = screen.getByRole('button', { name: /Ajouter au panier/i });
    fireEvent.click(addToCartButton);

    expect(mockOnAddToCart).toHaveBeenCalledWith(1);
  });

  it('calls onToggleFavorite when favorite button is clicked', () => {
    render(
      <ProductCard
        product={mockProduct}
        onAddToCart={mockOnAddToCart}
        onToggleFavorite={mockOnToggleFavorite}
        isFavorite={false}
      />
    );

    const favoriteButton = screen.getByRole('button', { name: /favorite/i });
    fireEvent.click(favoriteButton);

    expect(mockOnToggleFavorite).toHaveBeenCalledWith(1);
  });

  it('shows out of stock message when stock is 0', () => {
    const outOfStockProduct = { ...mockProduct, stock: 0 };

    render(
      <ProductCard
        product={outOfStockProduct}
        onAddToCart={mockOnAddToCart}
        onToggleFavorite={mockOnToggleFavorite}
        isFavorite={false}
      />
    );

    expect(screen.getByText('Rupture de stock')).toBeInTheDocument();
  });

  it('displays discount badge when discount is present', () => {
    const discountedProduct = { ...mockProduct, discount: 20 };

    render(
      <ProductCard
        product={discountedProduct}
        onAddToCart={mockOnAddToCart}
        onToggleFavorite={mockOnToggleFavorite}
        isFavorite={false}
      />
    );

    expect(screen.getByText('-20%')).toBeInTheDocument();
  });

  it('shows crossed out price when oldPrice is provided', () => {
    const productWithOldPrice = { ...mockProduct, oldPrice: 1500 };

    render(
      <ProductCard
        product={productWithOldPrice}
        onAddToCart={mockOnAddToCart}
        onToggleFavorite={mockOnToggleFavorite}
        isFavorite={false}
      />
    );

    expect(screen.getByText('1 500 FCFA')).toBeInTheDocument();
    expect(screen.getByText('1 500 FCFA')).toHaveClass('line-through');
  });

  it('shows favorite icon as filled when isFavorite is true', () => {
    render(
      <ProductCard
        product={mockProduct}
        onAddToCart={mockOnAddToCart}
        onToggleFavorite={mockOnToggleFavorite}
        isFavorite={true}
      />
    );

    const favoriteButton = screen.getByRole('button', { name: /Retirer des favoris/i });
    expect(favoriteButton).toBeInTheDocument();
    expect(favoriteButton).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows error message when trying to add out of stock product to cart', () => {
    const outOfStockProduct = { ...mockProduct, stock: 0 };

    render(
      <ProductCard
        product={outOfStockProduct}
        onAddToCart={mockOnAddToCart}
        onToggleFavorite={mockOnToggleFavorite}
        isFavorite={false}
      />
    );

    const addToCartButton = screen.getByRole('button', { name: /Ajouter au panier/i });
    fireEvent.click(addToCartButton);

    expect(screen.getByText('Ce produit est en rupture de stock')).toBeInTheDocument();
    expect(mockOnAddToCart).not.toHaveBeenCalled();
  });

  it('renders product link with correct href', () => {
    render(
      <ProductCard
        product={mockProduct}
        onAddToCart={mockOnAddToCart}
        onToggleFavorite={mockOnToggleFavorite}
        isFavorite={false}
      />
    );

    const productLink = screen.getByRole('link', { name: /Test Product/i });
    expect(productLink).toHaveAttribute('href', '/product/1');
  });

  it('prevents event propagation when clicking favorite button', () => {
    render(
      <ProductCard
        product={mockProduct}
        onAddToCart={mockOnAddToCart}
        onToggleFavorite={mockOnToggleFavorite}
        isFavorite={false}
      />
    );

    const favoriteButton = screen.getByRole('button', { name: /favorite/i });
    fireEvent.click(favoriteButton);

    expect(mockOnToggleFavorite).toHaveBeenCalledWith(1);
  });
});