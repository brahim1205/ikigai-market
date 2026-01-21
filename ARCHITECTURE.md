# Architecture - IKIGAÏ Market

Ce document décrit l'architecture technique d'IKIGAÏ Market, une plateforme e-commerce moderne construite avec React et TypeScript.

## 🏛️ Vue d'ensemble

IKIGAÏ Market est une application web monopage (SPA) qui suit une architecture modulaire et scalable. L'application est organisée autour de plusieurs couches : présentation, logique métier, données et infrastructure.

```
┌─────────────────┐
│   Présentation  │  ← Composants React, UI
├─────────────────┤
│  Logique métier │  ← Hooks, Stores, Services
├─────────────────┤
│     Données     │  ← API, Base de données
├─────────────────┤
│ Infrastructure  │  ← Supabase, Stripe, etc.
└─────────────────┘
```

## 📁 Structure du projet

```
ikigaimarket/
├── src/
│   ├── components/          # Composants UI réutilisables
│   │   ├── ui/             # Bibliothèque de composants de base
│   │   ├── AdminLayout.tsx # Layouts spécialisés
│   │   ├── ProtectedRoute.tsx
│   │   └── ...
│   ├── pages/              # Pages/routes de l'application
│   │   ├── home/
│   │   ├── cart/
│   │   ├── admin/
│   │   └── ...
│   ├── store/              # Gestion d'état globale
│   │   ├── useAuthStore.ts
│   │   ├── useCartStore.ts
│   │   ├── useWishlistStore.ts
│   │   └── index.ts
│   ├── lib/                # Utilitaires et configurations
│   │   ├── supabase.ts     # Client base de données
│   │   ├── validations.ts  # Schémas de validation
│   │   └── ...
│   ├── router/             # Configuration du routage
│   ├── i18n/               # Internationalisation
│   ├── App.tsx             # Point d'entrée React
│   └── main.tsx            # Point d'entrée Vite
├── public/                 # Assets statiques
├── .env.example           # Variables d'environnement
├── package.json           # Dépendances et scripts
├── vite.config.ts         # Configuration Vite
├── tailwind.config.ts     # Configuration Tailwind
└── tsconfig.json          # Configuration TypeScript
```

## 🧩 Patterns et principes

### 1. Architecture en couches

#### Couche Présentation

- **Composants React** : Interfaces utilisateur
- **Pages** : Routes et layouts
- **Hooks UI** : Logique de présentation

#### Couche Logique métier

- **Stores Zustand** : État global de l'application
- **Custom Hooks** : Logique métier réutilisable
- **Services** : Appels API et logique métier

#### Couche Données

- **API Client** : Communication avec les services externes
- **Cache** : Gestion du cache avec React Query
- **Validation** : Schémas Zod pour la validation des données

#### Couche Infrastructure

- **Base de données** : Supabase (PostgreSQL)
- **Authentification** : Supabase Auth
- **Paiements** : Stripe
- **Stockage** : Supabase Storage

### 2. Patterns de conception

#### Compound Components

Utilisé pour les composants complexes comme Modal et Toast :

```typescript
// src/components/ui/Modal.tsx
export function Modal({ children, ...props }: ModalProps) {
  // Logique du modal
}

export function ConfirmDialog({ ...props }: ConfirmDialogProps) {
  // Logique de confirmation
}
```

#### Custom Hooks

Extraction de la logique métier dans des hooks réutilisables :

```typescript
// src/store/useCartStore.ts
export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      // État et actions du panier
    }),
    { name: "cart-storage" }
  )
);
```

#### Provider Pattern

Utilisé pour les fonctionnalités globales :

```typescript
// src/components/QueryProvider.tsx
export function QueryProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
```

#### Error Boundaries

Gestion globale des erreurs :

```typescript
// src/components/ErrorBoundary.tsx
export class ErrorBoundary extends Component {
  // Gestion des erreurs non capturées
}
```

## 🗂️ Organisation des composants

### Bibliothèque UI (Atomic Design)

```
components/ui/
├── Button.tsx          # Atome - Bouton de base
├── Input.tsx           # Atome - Champ de saisie
├── Card.tsx            # Molécule - Carte conteneur
├── Modal.tsx           # Organisme - Fenêtre modale
├── Toast.tsx           # Organisme - Notifications
└── index.ts            # Barrel export
```

### Pages (Route-based)

```
pages/
├── home/               # Page d'accueil
│   ├── page.tsx        # Composant principal
│   └── components/     # Composants spécifiques
├── cart/               # Page panier
├── product/            # Page produit
└── admin/              # Section admin
    ├── sales/
    ├── customers/
    └── ...
```

## 🔄 Flux de données

### État global (Zustand)

```mermaid
graph TD
    A[User Action] --> B[Component]
    B --> C[Custom Hook]
    C --> D[Zustand Store]
    D --> E[Local Storage]
    D --> F[Supabase]
    F --> D
    D --> C
    C --> B
    B --> G[UI Update]
```

### Gestion des requêtes (React Query)

```mermaid
graph TD
    A[Component] --> B[useQuery/useMutation]
    B --> C[React Query Cache]
    C --> D[API Call]
    D --> E[Supabase]
    E --> D
    D --> C
    C --> B
    B --> A
```

## 🛡️ Sécurité

### Authentification

- **Supabase Auth** : Gestion des sessions utilisateur
- **JWT Tokens** : Authentification stateless
- **Row Level Security** : Sécurité au niveau base de données

### Autorisation

- **Protected Routes** : Vérification des permissions
- **Role-based Access** : Différents niveaux d'accès (user, admin)

### Validation

- **Zod Schemas** : Validation côté client
- **Supabase Policies** : Validation côté serveur
- **Input Sanitization** : Nettoyage des entrées utilisateur

## 🚀 Performance

### Optimisations

#### Code Splitting

- **Lazy Loading** : Chargement des routes à la demande
- **Dynamic Imports** : Importation conditionnelle des composants

#### Mise en cache

- **React Query** : Cache intelligent des requêtes API
- **Local Storage** : Persistance de l'état utilisateur
- **Service Worker** : Cache des assets statiques

#### Optimisation des bundles

- **Tree Shaking** : Suppression du code inutilisé
- **Minification** : Réduction de la taille des bundles
- **Compression** : Gzip/Brotli pour les réponses HTTP

### Métriques de performance

- **Core Web Vitals** : Mesures de performance utilisateur
- **Bundle Size** : Taille des chunks JavaScript
- **Time to Interactive** : Temps jusqu'à interactivité

## 🔧 Technologies et outils

### Core Framework

- **React 19** : Bibliothèque UI avec Concurrent Features
- **TypeScript** : Typage statique pour la fiabilité
- **Vite** : Outil de build rapide avec HMR

### State Management

- **Zustand** : Gestion d'état légère et performante
- **React Query** : Cache et synchronisation des données

### Styling

- **Tailwind CSS** : Framework CSS utilitaire
- **PostCSS** : Traitement CSS avancé
- **Remix Icon** : Bibliothèque d'icônes

### Backend & APIs

- **Supabase** : Backend-as-a-Service (DB, Auth, Storage)
- **Stripe** : Traitement des paiements
- **React Hook Form** : Gestion des formulaires

### Qualité & DX

- **ESLint** : Linting du code
- **TypeScript** : Vérification des types
- **Vitest** : Tests unitaires et d'intégration
- **Auto-import** : Import automatique des modules

## 📊 Décisions techniques

### Choix technologiques

#### Pourquoi React ?

- Écosystème mature et riche
- Composants réutilisables
- Performance avec Virtual DOM
- Adoption massive dans l'industrie

#### Pourquoi TypeScript ?

- Sécurité des types à la compilation
- Meilleure DX avec autocomplétion
- Documentation vivante du code
- Maintenance facilitée

#### Pourquoi Zustand ?

- API simple et intuitive
- Performance native (pas de context)
- Persistance intégrée
- Bundle size réduit

#### Pourquoi Supabase ?

- Solution complète (DB + Auth + Storage)
- PostgreSQL sous le capot
- RLS (Row Level Security)
- API REST et GraphQL

#### Pourquoi Tailwind CSS ?

- Développement rapide
- Cohérence du design
- Optimisation automatique
- Adoption croissante

### Trade-offs et compromis

#### Avantages

- **Développement rapide** : Outils modernes et productifs
- **Maintenance facile** : Code typé et bien structuré
- **Performance** : Optimisations intégrées
- **Scalabilité** : Architecture modulaire

#### Inconvénients

- **Courbe d'apprentissage** : TypeScript et écosystème React
- **Bundle size** : Dépendances nombreuses
- **Complexité** : Architecture en couches

## 🔮 Évolutivité

### Extensions futures

#### Microservices

- Séparation des services (auth, cart, orders)
- API Gateway pour l'orchestration
- Communication asynchrone avec queues

#### Micro-frontends

- Découpage en applications indépendantes
- Partage de composants via Module Federation
- Déploiement indépendant

#### Performance

- CDN pour les assets statiques
- Edge computing pour les API
- Service Worker avancé

#### Monitoring

- Logging structuré
- Métriques applicatives
- Alertes automatiques

Cette architecture fournit une base solide et évolutive pour IKIGAÏ Market, permettant une croissance future tout en maintenant la qualité et les performances.
