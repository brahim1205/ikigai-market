# TODO - IkigaiMarket Improvements

## ✅ Phase 1: Configuration & Foundation - TERMINÉE

- [x] 1.1 Créer .env.example avec toutes les variables
- [ ] 1.2 Configurer TypeScript paths dans tsconfig
- [ ] 1.3 Créer .env.test pour les tests

## ✅ Phase 2: Core Components - TERMINÉE

- [x] 2.1 Créer ErrorBoundary global
- [x] 2.2 Créer ProtectedRoute component
- [x] 2.3 Créer composant Button (variants: primary, secondary, outline, ghost, danger)
- [x] 2.4 Créer composant Input (avec label, error, icon support)
- [x] 2.5 Créer composant Modal (Dialog, Confirm dialog)
- [x] 2.6 Créer composant Skeleton
- [x] 2.7 Créer composant Toast
- [x] 2.8 Créer composant Card
- [x] 2.9 Créer composant EmptyState

## ✅ Phase 3: Forms & Validation - TERMINÉE

- [x] 3.1 Installer react-hook-form et zod
- [x] 3.2 Créer validation schemas Zod partagés

## ✅ Phase 4: State Management - TERMINÉE

- [x] 4.1 Installer Zustand
- [x] 4.2 Créer useCartStore (zustand + persist)
- [x] 4.3 Créer useWishlistStore (zustand + persist)
- [x] 4.4 Créer useAuthStore (zustand + persist)
- [x] 4.5 Mettre à jour useCart pour utiliser Zustand (remaining hooks)
- [x] 4.6 Mettre à jour useAuth pour utiliser Zustand (remaining hooks)

## ✅ Phase 5: Data Fetching (React Query) - TERMINÉE

- [x] 5.1 Installer @tanstack/react-query
- [x] 5.2 Configurer QueryClientProvider

## Phase 6: Internationalization

- [ ] 6.1 Créer fichiers de traduction (fr.json, en.json)
- [ ] 6.2 Créer composant LanguageSwitcher
- [ ] 6.3 Mettre à jour toutes les pages avec traductions
- [ ] 6.4 Formater devises et dates avec Intl

## Phase 7: Loading States

- [ ] 7.1 Créer Skeleton pour ProductCard
- [ ] 7.2 Créer Skeleton pour CartPage
- [ ] 7.3 Créer Skeleton pour Admin tables
- [ ] 7.4 Intégrer skeletons dans les pages

## Phase 8: SEO & Meta

- [ ] 8.1 Générer sitemap.xml dynamique
- [ ] 8.2 Ajouter JSON-LD Schema.org pour produits
- [ ] 8.3 Ajouter Open Graph meta tags dynamiques

## Phase 9: Testing

- [ ] 9.1 Configurer Vitest
- [ ] 9.2 Configurer React Testing Library
- [ ] 9.3 Créer tests pour composants UI
- [ ] 9.4 Créer tests pour hooks

## Phase 10: Documentation

- [ ] 10.1 Créer README.md complet
- [ ] 10.2 Créer CONTRIBUTING.md
- [ ] 10.3 Créer ARCHITECTURE.md
- [ ] 10.4 Documenter les hooks et composants

## Phase 11: Cart Improvements

- [ ] 11.1 Validation stock avant ajout panier
- [ ] 11.2 Optimistic updates pour panier
- [ ] 11.3 Système de codes promo
- [ ] 11.4 Minimum de commande validation

## Phase 12: Security & Performance

- [ ] 12.1 Configurer CSP headers
- [ ] 12.2 Optimiser images (lazy loading)
- [ ] 12.3 Ajouter bundle analyzer
- [ ] 12.4 Configurer rate limiting feedback
