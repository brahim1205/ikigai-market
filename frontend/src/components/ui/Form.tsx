import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';

/** Style commun des champs de saisie du site public. */
export const fieldClass =
  'block w-full rounded-xl border-0 bg-white px-4 text-[15px] text-gray-900 ring-1 ring-inset ring-gray-900/15 placeholder:text-gray-400 transition focus:outline-none focus:ring-2 focus:ring-gray-900 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500 aria-[invalid=true]:ring-red-500';

interface FieldProps {
  label: string;
  /** Message d'erreur sous le champ (le champ reçoit aria-invalid) */
  error?: string;
  hint?: string;
  optional?: boolean;
  /** Reçoit l'id à poser sur le contrôle et les attributs ARIA à transmettre */
  children: (ids: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode;
  className?: string;
}

/** Libellé + contrôle + aide + erreur, correctement reliés pour les lecteurs d'écran. */
export function Field({ label, error, hint, optional, children, className = '' }: FieldProps) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between text-sm font-medium text-gray-900">
        {label}
        {optional && <span className="text-xs font-normal text-gray-400">Facultatif</span>}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-gray-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className = '', ...props }, ref) => <input ref={ref} className={`${fieldClass} h-12 ${className}`} {...props} />
);
TextInput.displayName = 'TextInput';

export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>>(
  ({ className = '', ...props }, ref) => {
    const [visible, setVisible] = useState(false);
    return (
      <div className="relative">
        <input ref={ref} type={visible ? 'text' : 'password'} className={`${fieldClass} h-12 pr-12 ${className}`} {...props} />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xl text-gray-400 hover:text-gray-700"
        >
          {visible ? <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" /> : <Eye className="h-[18px] w-[18px]" aria-hidden="true" />}
        </button>
      </div>
    );
  }
);
PasswordInput.displayName = 'PasswordInput';

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className = '', ...props }, ref) => <textarea ref={ref} className={`${fieldClass} py-3 ${className}`} {...props} />
);
TextArea.displayName = 'TextArea';

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className = '', children, ...props }, ref) => (
    <select ref={ref} className={`${fieldClass} h-12 pr-10 ${className}`} {...props}>
      {children}
    </select>
  )
);
Select.displayName = 'Select';

interface ActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  loadingLabel?: string;
  variant?: 'brand' | 'dark' | 'outline';
}

/** Bouton d'action pleine largeur des formulaires. */
export function ActionButton({ loading, loadingLabel, variant = 'brand', children, className = '', disabled, ...props }: ActionButtonProps) {
  const styles = {
    brand: 'bg-brand text-white hover:bg-brand-hover',
    dark: 'bg-gray-900 text-white hover:bg-gray-800',
    outline: 'bg-white text-gray-900 ring-1 ring-inset ring-gray-900/15 hover:ring-gray-900/40',
  }[variant];
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {loadingLabel ?? 'Patientez…'}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/** Message d'alerte en tête de formulaire */
export function FormAlert({ tone = 'error', children }: { tone?: 'error' | 'success' | 'info'; children: ReactNode }) {
  const styles = {
    error: 'bg-red-50 text-red-800',
    success: 'bg-emerald-50 text-emerald-800',
    info: 'bg-gray-100 text-gray-700',
  }[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-2xl px-4 py-3 text-sm ${styles}`}>
      {children}
    </div>
  );
}
