import { render, screen, fireEvent } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { Button, ButtonVariant, ButtonSize } from './Button';

describe('Button', () => {
  const mockOnClick = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders with default props', () => {
    render(<Button>Click me</Button>);

    const button = screen.getByRole('button', { name: /click me/i });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('bg-[#FF6B35]', 'text-white'); // primary variant
  });

  it('renders with different variants', () => {
    const variants: ButtonVariant[] = ['primary', 'secondary', 'outline', 'ghost', 'danger'];

    variants.forEach((variant) => {
      const { rerender } = render(<Button variant={variant}>{variant} Button</Button>);

      const button = screen.getByRole('button', { name: new RegExp(variant, 'i') });
      expect(button).toBeInTheDocument();

      rerender(<div></div>); // Clean up for next iteration
    });
  });

  it('renders with different sizes', () => {
    const sizes: ButtonSize[] = ['sm', 'md', 'lg'];

    sizes.forEach((size) => {
      const { rerender } = render(<Button size={size}>{size} Button</Button>);

      const button = screen.getByRole('button', { name: new RegExp(size, 'i') });
      expect(button).toBeInTheDocument();

      rerender(<div></div>); // Clean up for next iteration
    });
  });

  it('shows loading state when loading prop is true', () => {
    render(<Button loading>Loading Button</Button>);

    expect(screen.getByText('Chargement...')).toBeInTheDocument();
    expect(screen.queryByText('Loading Button')).not.toBeInTheDocument();

    // Check for spinner
    const spinner = document.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
  });

  it('renders icon on the left by default', () => {
    render(<Button icon="ri-heart-line">Like</Button>);

    const button = screen.getByRole('button');
    const icon = button.querySelector('i');
    expect(icon).toBeInTheDocument();
    expect(icon).toHaveClass('ri-heart-line');

    // Icon should be before text
    expect(button.innerHTML).toContain('<i class="ri-heart-line text-lg"></i>Like');
  });

  it('renders icon on the right when iconPosition is right', () => {
    render(<Button icon="ri-arrow-right-line" iconPosition="right">Next</Button>);

    const button = screen.getByRole('button');
    const icon = button.querySelector('i');
    expect(icon).toBeInTheDocument();
    expect(icon).toHaveClass('ri-arrow-right-line');

    // Icon should be after text
    expect(button.innerHTML).toContain('Next<i class="ri-arrow-right-line text-lg"></i>');
  });

  it('applies fullWidth class when fullWidth prop is true', () => {
    render(<Button fullWidth>Full Width Button</Button>);

    const button = screen.getByRole('button');
    expect(button).toHaveClass('w-full');
  });

  it('calls onClick when clicked', () => {
    render(<Button onClick={mockOnClick}>Clickable Button</Button>);

    const button = screen.getByRole('button');
    fireEvent.click(button);

    expect(mockOnClick).toHaveBeenCalledTimes(1);
  });

  it('is disabled when disabled prop is true', () => {
    render(<Button disabled onClick={mockOnClick}>Disabled Button</Button>);

    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button).toHaveClass('disabled:opacity-50', 'disabled:cursor-not-allowed');

    fireEvent.click(button);
    expect(mockOnClick).not.toHaveBeenCalled();
  });

  it('is disabled when loading prop is true', () => {
    render(<Button loading onClick={mockOnClick}>Loading Button</Button>);

    const button = screen.getByRole('button');
    expect(button).toBeDisabled();

    fireEvent.click(button);
    expect(mockOnClick).not.toHaveBeenCalled();
  });

  it('applies custom className', () => {
    render(<Button className="custom-class">Custom Button</Button>);

    const button = screen.getByRole('button');
    expect(button).toHaveClass('custom-class');
  });

  it('forwards other props to button element', () => {
    render(<Button type="submit" data-testid="submit-button">Submit</Button>);

    const button = screen.getByTestId('submit-button');
    expect(button).toHaveAttribute('type', 'submit');
  });

  it('has correct displayName for debugging', () => {
    expect(Button.displayName).toBe('Button');
  });
});