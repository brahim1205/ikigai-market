import { HTMLAttributes, forwardRef } from 'react';

/**
 * Props pour le composant Card
 */
interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Variante visuelle de la carte (défaut: 'default') */
  variant?: 'default' | 'bordered' | 'elevated';
  /** Taille du padding intérieur (défaut: 'md') */
  padding?: 'none' | 'sm' | 'md' | 'lg';
  /** Active les effets de survol (défaut: false) */
  hoverable?: boolean;
}

/** Styles prédéfinis pour les variantes de carte */
const variantStyles = {
  default: 'bg-white',
  bordered: 'bg-white border border-gray-200',
  elevated: 'bg-white shadow-lg',
};

/** Styles prédéfinis pour le padding */
const paddingStyles = {
  none: '',
  sm: 'p-3',
  md: 'p-5',
  lg: 'p-6',
};

/**
 * Composant Card principal - conteneur flexible avec différentes variantes
 *
 * Supporte trois variantes :
 * - `default` : Carte simple avec fond blanc
 * - `bordered` : Carte avec bordure
 * - `elevated` : Carte avec ombre portée
 *
 * Utilise forwardRef pour permettre l'accès direct au DOM.
 *
 * @example
 * ```tsx
 * <Card variant="elevated" padding="lg" hoverable>
 *   <h3>Titre de la carte</h3>
 *   <p>Contenu de la carte</p>
 * </Card>
 * ```
 */
export const Card = forwardRef<HTMLDivElement, CardProps>(
  (
    {
      children,
      variant = 'default',
      padding = 'md',
      hoverable = false,
      className = '',
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={`
          rounded-xl transition-all duration-200
          ${variantStyles[variant]}
          ${paddingStyles[padding]}
          ${hoverable ? 'hover:shadow-lg hover:-translate-y-0.5 cursor-pointer' : ''}
          ${className}
        `}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

/** Props pour le composant CardHeader */
interface CardHeaderProps {
  /** Titre principal de la carte */
  title: string;
  /** Sous-titre optionnel */
  subtitle?: string;
  /** Élément d'action optionnel (boutons, etc.) */
  action?: React.ReactNode;
  /** Classes CSS additionnelles */
  className?: string;
}

/**
 * En-tête de carte avec titre, sous-titre et action optionnelle
 *
 * Structure typique pour les cartes avec un titre principal,
 * un sous-titre optionnel et des actions alignées à droite.
 *
 * @example
 * ```tsx
 * <CardHeader
 *   title="Statistiques des ventes"
 *   subtitle="Dernière mise à jour: il y a 5 min"
 *   action={<Button>Exporter</Button>}
 * />
 * ```
 */
export function CardHeader({ title, subtitle, action, className = '' }: CardHeaderProps) {
  return (
    <div className={`flex items-start justify-between mb-4 ${className}`}>
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

/** Props pour le composant CardFooter */
interface CardFooterProps {
  /** Contenu du pied de carte (boutons d'action) */
  children: React.ReactNode;
  /** Classes CSS additionnelles */
  className?: string;
}

/**
 * Pied de carte avec séparation et alignement des actions
 *
 * Utilisé pour les boutons d'action principaux d'une carte,
 * avec une bordure supérieure et un espacement approprié.
 *
 * @example
 * ```tsx
 * <CardFooter>
 *   <Button variant="outline">Annuler</Button>
 *   <Button>Sauvegarder</Button>
 * </CardFooter>
 * ```
 */
export function CardFooter({ children, className = '' }: CardFooterProps) {
  return (
    <div className={`flex items-center justify-end gap-3 mt-4 pt-4 border-t border-gray-100 ${className}`}>
      {children}
    </div>
  );
}

export default Card;

