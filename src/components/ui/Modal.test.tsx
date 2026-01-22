import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { Modal, ConfirmDialog, SuccessDialog, ErrorDialog } from './Modal';

describe('Modal', () => {
  const mockOnClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Basic Modal', () => {
    it('does not render when isOpen is false', () => {
      render(
        <Modal isOpen={false} onClose={mockOnClose}>
          <p>Modal content</p>
        </Modal>
      );

      expect(screen.queryByText('Modal content')).not.toBeInTheDocument();
    });

    it('renders when isOpen is true', () => {
      render(
        <Modal isOpen={true} onClose={mockOnClose}>
          <p>Modal content</p>
        </Modal>
      );

      expect(screen.getByText('Modal content')).toBeInTheDocument();
    });

    it('renders with title', () => {
      render(
        <Modal isOpen={true} onClose={mockOnClose} title="Test Modal">
          <p>Modal content</p>
        </Modal>
      );

      expect(screen.getByText('Test Modal')).toBeInTheDocument();
    });

    it('renders close button by default', () => {
      render(
        <Modal isOpen={true} onClose={mockOnClose}>
          <p>Modal content</p>
        </Modal>
      );

      const closeButton = screen.getByRole('button', { name: /fermer/i });
      expect(closeButton).toBeInTheDocument();
    });

    it('does not render close button when showCloseButton is false', () => {
      render(
        <Modal isOpen={true} onClose={mockOnClose} showCloseButton={false}>
          <p>Modal content</p>
        </Modal>
      );

      const closeButton = screen.queryByRole('button', { name: /fermer/i });
      expect(closeButton).not.toBeInTheDocument();
    });

    it('calls onClose when close button is clicked', () => {
      render(
        <Modal isOpen={true} onClose={mockOnClose}>
          <p>Modal content</p>
        </Modal>
      );

      const closeButton = screen.getByRole('button', { name: /fermer/i });
      fireEvent.click(closeButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('calls onClose when overlay is clicked by default', () => {
      render(
        <Modal isOpen={true} onClose={mockOnClose}>
          <p>Modal content</p>
        </Modal>
      );

      const overlay = document.querySelector('.fixed.inset-0.bg-black\\/50');
      fireEvent.click(overlay!);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('does not call onClose when overlay click is disabled', () => {
      render(
        <Modal isOpen={true} onClose={mockOnClose} closeOnOverlayClick={false}>
          <p>Modal content</p>
        </Modal>
      );

      const overlay = document.querySelector('.fixed.inset-0.bg-black\\/50');
      fireEvent.click(overlay!);

      expect(mockOnClose).not.toHaveBeenCalled();
    });

    it('calls onClose when Escape key is pressed by default', () => {
      render(
        <Modal isOpen={true} onClose={mockOnClose}>
          <p>Modal content</p>
        </Modal>
      );

      fireEvent.keyDown(document, { key: 'Escape' });

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('does not call onClose when Escape key is disabled', () => {
      render(
        <Modal isOpen={true} onClose={mockOnClose} closeOnEscape={false}>
          <p>Modal content</p>
        </Modal>
      );

      fireEvent.keyDown(document, { key: 'Escape' });

      expect(mockOnClose).not.toHaveBeenCalled();
    });

    it('applies correct size classes', () => {
      const sizes = ['sm', 'md', 'lg', 'xl', 'full'] as const;

      sizes.forEach((size) => {
        const { rerender } = render(
          <Modal isOpen={true} onClose={mockOnClose} size={size}>
            <p>Content</p>
          </Modal>
        );

        const modal = document.querySelector('.relative.w-full');
        expect(modal).toHaveClass(`max-w-${size === 'full' ? '4xl' : size}`);

        rerender(<div></div>);
      });
    });

    it('prevents event propagation when clicking inside modal', () => {
      render(
        <Modal isOpen={true} onClose={mockOnClose}>
          <button>Inside button</button>
        </Modal>
      );

      const insideButton = screen.getByRole('button', { name: /inside button/i });
      fireEvent.click(insideButton);

      expect(mockOnClose).not.toHaveBeenCalled();
    });

    it('renders in portal to document.body', () => {
      render(
        <Modal isOpen={true} onClose={mockOnClose}>
          <p>Modal content</p>
        </Modal>
      );

      // Check that modal is rendered at the end of document.body
      const modalRoot = document.body.lastElementChild;
      expect(modalRoot).toHaveClass('fixed', 'inset-0', 'z-50');
    });
  });

  describe('ConfirmDialog', () => {
    const mockOnConfirm = vi.fn();

    it('renders with correct structure', () => {
      render(
        <ConfirmDialog
          isOpen={true}
          onClose={mockOnClose}
          onConfirm={mockOnConfirm}
          title="Confirm Action"
          message="Are you sure?"
        />
      );

      expect(screen.getByText('Confirm Action')).toBeInTheDocument();
      expect(screen.getByText('Are you sure?')).toBeInTheDocument();
      expect(screen.getByText('Annuler')).toBeInTheDocument();
      expect(screen.getByText('Confirmer')).toBeInTheDocument();
    });

    it('calls onConfirm when confirm button is clicked', () => {
      render(
        <ConfirmDialog
          isOpen={true}
          onClose={mockOnClose}
          onConfirm={mockOnConfirm}
          title="Confirm"
          message="Sure?"
        />
      );

      const confirmButton = screen.getByText('Confirmer');
      fireEvent.click(confirmButton);

      expect(mockOnConfirm).toHaveBeenCalledTimes(1);
    });

    it('shows loading state on confirm button', () => {
      render(
        <ConfirmDialog
          isOpen={true}
          onClose={mockOnClose}
          onConfirm={mockOnConfirm}
          title="Confirm"
          message="Sure?"
          loading={true}
        />
      );

      expect(screen.getByText('Chargement...')).toBeInTheDocument();
      expect(screen.queryByText('Confirmer')).not.toBeInTheDocument();
    });

    it('applies correct variant styles', () => {
      const variants = ['danger', 'warning', 'info'] as const;

      variants.forEach((variant) => {
        const { rerender } = render(
          <ConfirmDialog
            isOpen={true}
            onClose={mockOnClose}
            onConfirm={mockOnConfirm}
            title="Test"
            message="Test"
            variant={variant}
          />
        );

        const confirmButton = screen.getByText('Confirmer');
        expect(confirmButton).toBeInTheDocument();

        rerender(<div></div>);
      });
    });

    it('uses custom button texts', () => {
      render(
        <ConfirmDialog
          isOpen={true}
          onClose={mockOnClose}
          onConfirm={mockOnConfirm}
          title="Delete"
          message="Sure?"
          confirmText="Delete"
          cancelText="Cancel"
        />
      );

      expect(screen.getByText('Delete')).toBeInTheDocument();
      expect(screen.getByText('Cancel')).toBeInTheDocument();
    });
  });

  describe('SuccessDialog', () => {
    it('renders with success icon and structure', () => {
      render(
        <SuccessDialog
          isOpen={true}
          onClose={mockOnClose}
          title="Success!"
          message="Operation completed"
        />
      );

      expect(screen.getByText('Success!')).toBeInTheDocument();
      expect(screen.getByText('Operation completed')).toBeInTheDocument();

      const successIcon = document.querySelector('.ri-check-line');
      expect(successIcon).toBeInTheDocument();
      expect(successIcon).toHaveClass('text-green-600');
    });

    it('uses custom close text', () => {
      render(
        <SuccessDialog
          isOpen={true}
          onClose={mockOnClose}
          title="Done"
          message="All good"
          closeText="Close"
        />
      );

      expect(screen.getByText('Close')).toBeInTheDocument();
    });
  });

  describe('ErrorDialog', () => {
    it('renders with error icon and structure', () => {
      render(
        <ErrorDialog
          isOpen={true}
          onClose={mockOnClose}
          title="Error!"
          message="Something went wrong"
        />
      );

      expect(screen.getByText('Error!')).toBeInTheDocument();
      expect(screen.getByText('Something went wrong')).toBeInTheDocument();

      const errorIcon = document.querySelector('.ri-error-warning-line');
      expect(errorIcon).toBeInTheDocument();
      expect(errorIcon).toHaveClass('text-red-600');
    });

    it('uses custom close text', () => {
      render(
        <ErrorDialog
          isOpen={true}
          onClose={mockOnClose}
          title="Failed"
          message="Try again"
          closeText="Retry"
        />
      );

      expect(screen.getByText('Retry')).toBeInTheDocument();
    });
  });
});