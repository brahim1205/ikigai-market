/**
 * Utilitaires de formatage international avec Intl API
 */

// Formatage des devises
export const formatCurrency = (amount: number, locale: string = 'fr-FR'): string => {
  // Arrondir le prix pour éviter les erreurs de virgule flottante (ex: 499.9999999 -> 500)
  const roundedAmount = Math.round(amount * 100) / 100;
  
  // Formatage personnalisé pour FCFA au lieu du symbole €
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(roundedAmount);

  return `${formatted} FCFA`;
};

// Formatage des dates
export const formatDate = (date: Date | string, locale: string = 'fr-FR', options?: Intl.DateTimeFormatOptions): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale, options).format(dateObj);
};

// Formatage des dates relatives (il y a 2 jours, etc.)
export const formatRelativeTime = (date: Date | string, locale: string = 'fr-FR'): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffInMs = now.getTime() - dateObj.getTime();
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

  if (diffInDays === 0) {
    return rtf.format(0, 'day');
  } else if (diffInDays === 1) {
    return rtf.format(-1, 'day');
  } else if (diffInDays < 7) {
    return rtf.format(-diffInDays, 'day');
  } else if (diffInDays < 30) {
    const weeks = Math.floor(diffInDays / 7);
    return rtf.format(-weeks, 'week');
  } else if (diffInDays < 365) {
    const months = Math.floor(diffInDays / 30);
    return rtf.format(-months, 'month');
  } else {
    const years = Math.floor(diffInDays / 365);
    return rtf.format(-years, 'year');
  }
};

// Formatage des nombres
export const formatNumber = (number: number, locale: string = 'fr-FR', options?: Intl.NumberFormatOptions): string => {
  return new Intl.NumberFormat(locale, options).format(number);
};

// Formatage des pourcentages
export const formatPercent = (value: number, locale: string = 'fr-FR'): string => {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  }).format(value / 100);
};

// Obtenir la locale actuelle depuis i18n
export const getCurrentLocale = (): string => {
  // Cette fonction sera utilisée avec i18n pour obtenir la locale actuelle
  return 'fr-FR'; // Par défaut français
};

// Formatage des quantités (poids, volume, etc.)
export const formatUnit = (value: number, unit: string, locale: string = 'fr-FR'): string => {
  return `${formatNumber(value, locale)} ${unit}`;
};

// Formatage des prix par unité (ex: 500 FCFA/kg)
export const formatPricePerUnit = (value: number, unit: string, locale: string = 'fr-FR'): string => {
  return `${formatNumber(value, locale)} FCFA/${unit}`;
};
