import { render, screen, fireEvent } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { Input } from './Input';

describe('Input', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders basic input without label', () => {
    render(<Input placeholder="Enter text" />);

    const input = screen.getByPlaceholderText('Enter text');
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute('type', 'text');
  });

  it('renders with label', () => {
    render(<Input label="Email" placeholder="Enter your email" />);

    const label = screen.getByText('Email');
    const input = screen.getByPlaceholderText('Enter your email');

    expect(label).toBeInTheDocument();
    expect(input).toBeInTheDocument();
    expect(label).toHaveAttribute('for', input.id);
  });

  it('shows required asterisk when required prop is true', () => {
    render(<Input label="Required Field" required />);

    const asterisk = screen.getByText('*');
    expect(asterisk).toBeInTheDocument();
    expect(asterisk).toHaveClass('text-red-500');
  });

  it('renders with error message', () => {
    render(<Input label="Email" error="Invalid email address" />);

    const errorMessage = screen.getByText('Invalid email address');
    expect(errorMessage).toBeInTheDocument();
    expect(errorMessage).toHaveClass('text-red-600');

    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', `${input.id}-error`);
  });

  it('renders with helper text when no error', () => {
    render(<Input label="Password" helperText="Must be at least 8 characters" />);

    const helperText = screen.getByText('Must be at least 8 characters');
    expect(helperText).toBeInTheDocument();
    expect(helperText).toHaveClass('text-gray-500');

    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('aria-describedby', `${input.id}-helper`);
  });

  it('renders icon on the left by default', () => {
    render(<Input icon="ri-user-line" placeholder="Username" />);

    const icon = document.querySelector('i.ri-user-line');
    expect(icon).toBeInTheDocument();
    expect(icon).toHaveClass('text-gray-400');

    const input = screen.getByPlaceholderText('Username');
    expect(input).toHaveClass('pl-10');
  });

  it('renders icon on the right when iconPosition is right', () => {
    render(<Input icon="ri-search-line" iconPosition="right" placeholder="Search" />);

    const icon = document.querySelector('i.ri-search-line');
    expect(icon).toBeInTheDocument();

    const input = screen.getByPlaceholderText('Search');
    expect(input).toHaveClass('pr-10');
  });

  it('applies error styling when error prop is provided', () => {
    render(<Input error="Required field" />);

    const input = screen.getByRole('textbox');
    expect(input).toHaveClass('border-red-300', 'focus:border-red-500', 'focus:ring-red-200');
  });

  it('applies default styling when no error', () => {
    render(<Input />);

    const input = screen.getByRole('textbox');
    expect(input).toHaveClass('border-gray-300', 'focus:border-[#FF6B35]', 'focus:ring-orange-100');
  });

  it('handles different input types', () => {
    render(<Input type="email" placeholder="Email" />);

    const input = screen.getByPlaceholderText('Email');
    expect(input).toHaveAttribute('type', 'email');
  });

  it('is disabled when disabled prop is true', () => {
    render(<Input disabled placeholder="Disabled input" />);

    const input = screen.getByPlaceholderText('Disabled input');
    expect(input).toBeDisabled();
    expect(input).toHaveClass('disabled:bg-gray-100', 'disabled:cursor-not-allowed');
  });

  it('is required when required prop is true', () => {
    render(<Input required placeholder="Required input" />);

    const input = screen.getByPlaceholderText('Required input');
    expect(input).toBeRequired();
  });

  it('applies custom className', () => {
    render(<Input className="custom-input" placeholder="Custom input" />);

    const input = screen.getByPlaceholderText('Custom input');
    expect(input).toHaveClass('custom-input');
  });

  it('forwards other props to input element', () => {
    const mockOnChange = vi.fn();
    render(<Input onChange={mockOnChange} data-testid="custom-input" />);

    const input = screen.getByTestId('custom-input');
    fireEvent.change(input, { target: { value: 'test' } });

    expect(mockOnChange).toHaveBeenCalled();
  });

  it('generates unique IDs for accessibility', () => {
    const { rerender } = render(<Input label="Field 1" />);
    const input1 = screen.getByLabelText('Field 1');

    rerender(<Input label="Field 2" />);
    const input2 = screen.getByLabelText('Field 2');

    // IDs should be different
    expect(input1.id).not.toBe(input2.id);
  });

  it('uses provided id when specified', () => {
    render(<Input id="custom-id" label="Custom ID" />);

    const input = screen.getByLabelText('Custom ID');
    expect(input).toHaveAttribute('id', 'custom-id');
  });

  it('has correct displayName for debugging', () => {
    expect(Input.displayName).toBe('Input');
  });

  it('handles checkbox type correctly', () => {
    render(<Input type="checkbox" label="Accept terms" />);

    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toBeInTheDocument();
    expect(checkbox).toHaveClass('w-4', 'h-4');
  });
});