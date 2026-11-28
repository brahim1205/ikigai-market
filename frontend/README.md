# IKIGAÏ Market 🛒

Une plateforme e-commerce moderne et élégante pour l'achat de produits frais, bio et locaux. Application frontend React/TypeScript avec architecture modulaire et données mockées pour le développement.

## 🌟 Fonctionnalités

### 🛍️ Catalogue & Produits
- **Catalogue complet** : Fruits, légumes, viandes, produits laitiers, boulangerie, épicerie
- **Promotions & Réductions** : Système de remises et offres spéciales
- **Recherche & Filtrage** : Recherche avancée avec filtres par catégorie, prix, stock
- **Tri intelligent** : Tri par prix, popularité, nouveauté

### 👤 Gestion des Comptes
- **Authentification** : Inscription, connexion sécurisée avec JWT
- **Profils utilisateurs** : Gestion des informations personnelles
- **Historique des commandes** : Suivi des achats passés
- **Préférences** : Paramètres personnalisables (langue, notifications)

### 🛒 Expérience d'Achat
- **Panier intelligent** : Gestion du panier avec calcul automatique des totaux
- **Liste de souhaits** : Sauvegarde des produits favoris
- **Calcul des frais** : TVA, frais de livraison, remises automatiques
- **Validation temps réel** : Vérification des stocks et disponibilité

### 📊 Panel Administrateur Complet
- **Tableau de bord** : Métriques en temps réel (ventes, clients, produits)
- **Gestion du catalogue** : CRUD complet des produits et catégories
- **Gestion des clients** : Liste des utilisateurs avec actions administratives
- **Gestion des commandes** : Suivi et mise à jour des statuts
- **Analyses & Rapports** : Graphiques de ventes, tendances, performances
- **Paramètres système** : Configuration globale de l'application

### 🎨 Interface Utilisateur
- **Design responsive** : Optimisé pour mobile, tablette et desktop
- **UI moderne** : Composants élégants avec Tailwind CSS
- **Animations fluides** : Transitions et micro-interactions
- **Accessibilité** : Conformité WCAG avec navigation clavier

### 🌐 Internationalisation
- **Support multilingue** : Français et anglais
- **Formatage local** : Monnaie, dates, nombres selon la locale
- **RTL support** : Prêt pour les langues de droite à gauche

### 🔧 Architecture Technique
- **Frontend-only** : Fonctionne avec données mockées (pas de backend requis pour le développement)
- **TypeScript strict** : Sécurité des types et autocomplétion
- **State management** : Zustand avec persistance automatique
- **Routing avancé** : React Router avec protection des routes
- **Validation robuste** : Schémas Zod pour la validation des données
- **Error boundaries** : Gestion globale des erreurs

## 🚀 Démarrage rapide

### Prérequis

- **Node.js 18+** : Runtime JavaScript moderne
- **npm ou yarn** : Gestionnaire de paquets
- **Backend API** (optionnel) : Pour les fonctionnalités complètes (voir section Backend)

### Installation

1. **Cloner le repository**

    ```bash
    git clone https://github.com/your-username/ikigaimarket.git
    cd ikigaimarket
    ```

2. **Installer les dépendances**

    ```bash
    npm install
    # ou
    yarn install
    ```

3. **Configuration de l'environnement** (optionnel)

    ```bash
    cp .env.example .env
    ```

    Variables disponibles dans `.env` :

    ```env
    # URL de l'API backend (optionnel - mock data par défaut)
    VITE_API_BASE_URL=http://localhost:5000/api/v1

    # URL du site pour le SEO et les métadonnées
    VITE_SITE_URL=http://localhost:3000

    # Clés de paiement (pour intégration future)
    # VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_key_here
    ```

4. **Démarrer le serveur de développement**

    ```bash
    npm run dev
    # ou
    yarn dev
    ```

    L'application sera disponible sur `http://localhost:3000`

### 🧪 Comptes de test

L'application inclut des comptes de test pré-configurés :

#### Administrateurs
- **Admin Principal** : `+221771234567` / `password123`
- **Admin Secondaire** : `+221772345678` / `password123`

#### Utilisateurs
- **Jean Dupont** : `+221783456789` / `password123`
- **Marie Martin** : `+221784567890` / `password123`
- **Pierre Durand** : `+221785678901` / `password123`

### 🔧 Backend (Optionnel)

Pour les fonctionnalités complètes, configurez le backend :

1. **Aller dans le dossier backend**
    ```bash
    cd ../backend
    ```

2. **Installer les dépendances**
    ```bash
    npm install
    ```

3. **Configurer la base de données**
    ```bash
    # Configuration PostgreSQL dans .env
    npm run db:migrate
    npm run db:seed  # Créer les comptes de test
    ```

4. **Démarrer le backend**
    ```bash
    npm run dev
    ```

Le backend sera disponible sur `http://localhost:5000`

## 📜 Scripts disponibles

```bash
# 🚀 Développement
npm run dev              # Démarre le serveur de développement Vite
npm run preview          # Prévisualise la version de production

# 🏗️ Build & Déploiement
npm run build            # Construit l'application pour la production
npm run generate-sitemap # Génère le sitemap.xml automatiquement

# 🔍 Qualité du code
npm run lint             # Vérifie le code avec ESLint
npm run lint:fix         # Corrige automatiquement les erreurs ESLint
npm run type-check       # Vérifie les types TypeScript

# 🧪 Tests (à implémenter)
npm run test             # Lance la suite de tests
npm run test:watch       # Tests en mode watch
npm run test:coverage    # Rapport de couverture des tests

# 📦 Maintenance
npm run clean            # Nettoie les dossiers de build
npm run analyze          # Analyse la taille du bundle
```

## 🏗️ Architecture

### Structure du projet

```
ikigaimarket/
├── src/
│   ├── components/          # Composants réutilisables
│   │   ├── ui/             # Bibliothèque de composants de base
│   │   │   ├── Button.tsx  # Boutons stylisés
│   │   │   ├── Input.tsx   # Champs de formulaire
│   │   │   ├── Modal.tsx   # Modales et dialogs
│   │   │   ├── Toast.tsx   # Notifications toast
│   │   │   └── ...
│   │   ├── AdminLayout.tsx # Layout pour le panel admin
│   │   ├── ProtectedRoute.tsx # Protection des routes
│   │   ├── ErrorBoundary.tsx  # Gestion des erreurs
│   │   └── ...
│   ├── pages/              # Pages de l'application
│   │   ├── home/           # Page d'accueil avec composants
│   │   ├── cart/           # Gestion du panier
│   │   ├── login/          # Authentification
│   │   ├── register/       # Inscription
│   │   ├── account/        # Profil utilisateur
│   │   ├── admin/          # Panel administrateur complet
│   │   │   ├── page.tsx    # Dashboard admin
│   │   │   ├── catalog/    # Gestion du catalogue
│   │   │   ├── sales/      # Analyses des ventes
│   │   │   ├── customers/  # Gestion clients
│   │   │   └── ...
│   │   └── ...
│   ├── store/              # Gestion d'état (Zustand)
│   │   ├── useAuthStore.ts # Authentification & sessions
│   │   ├── useCartStore.ts # État du panier
│   │   └── useWishlistStore.ts # Liste de souhaits
│   ├── lib/                # Utilitaires et configurations
│   │   ├── useAdminCheck.ts # Hook de vérification admin
│   │   ├── validations.ts  # Schémas Zod
│   │   ├── data/           # Données mockées
│   │   │   ├── products.ts # Catalogue fictif
│   │   │   ├── users.ts    # Utilisateurs de test
│   │   │   └── ...
│   │   └── ...
│   ├── router/             # Configuration du routage
│   │   ├── config.tsx      # Définition des routes
│   │   └── index.ts        # Export du router
│   ├── services/           # Services API (mock ou réel)
│   │   └── authService.ts  # Service d'authentification
│   ├── i18n/               # Internationalisation
│   │   ├── index.ts        # Configuration i18n
│   │   └── local/          # Fichiers de traduction
│   └── ...
├── public/                 # Assets statiques
├── .env.example           # Variables d'environnement
├── package.json           # Dépendances et scripts
├── tailwind.config.ts     # Configuration Tailwind
├── vite.config.ts         # Configuration Vite
└── ...
```

### Technologies utilisées

#### 🎯 Core Frontend
- **React 19** : Bibliothèque UI moderne avec Concurrent Features
- **TypeScript** : JavaScript typé pour la sécurité et DX
- **Vite** : Build tool ultra-rapide avec HMR

#### 🎨 Styling & UI
- **Tailwind CSS** : Framework CSS utilitaire
- **PostCSS** : Traitement CSS avancé
- **Remix Icon** : Bibliothèque d'icônes moderne
- **Headless UI** : Composants accessibles non-stylisés

#### 📊 State Management
- **Zustand** : State management léger avec persistance
- **LocalStorage** : Persistance automatique des données

#### 🛣️ Routing & Navigation
- **React Router v7** : Routing moderne avec data loading
- **Protected Routes** : Système de protection des routes

#### ✅ Validation & Forms
- **Zod** : Schémas de validation TypeScript-first
- **React Hook Form** : Gestion performante des formulaires

#### 🌐 Internationalisation
- **react-i18next** : Framework i18n complet
- **Support multilingue** : Français et anglais

#### 🔧 Outils de développement
- **ESLint** : Linting du code
- **TypeScript** : Vérification des types
- **Vite SWC** : Compilation ultra-rapide

### Patterns architecturaux

#### 🧩 Composants
- **Atomic Design** : Composants de base réutilisables
- **Compound Components** : Composants composés (Modal, Toast)
- **Render Props** : Pour la flexibilité maximale
- **Custom Hooks** : Extraction de la logique métier

#### 🏪 State Management
- **Store Pattern** : Zustand pour l'état global
- **Persistence** : Sauvegarde automatique localStorage
- **Selectors** : Accès optimisé aux données

#### 🔄 Data Flow
- **Mock Data First** : Développement avec données fictives
- **API Abstraction** : Services interchangeables (mock/réel)
- **Error Boundaries** : Gestion globale des erreurs

#### 🛡️ Sécurité
- **Type Safety** : TypeScript strict
- **Input Validation** : Validation côté client
- **Route Protection** : Accès contrôlé aux pages

## 🔧 Configuration

### Variables d'environnement

Créer un fichier `.env` basé sur `.env.example` :

```env
# 🌐 Configuration générale
VITE_SITE_URL=http://localhost:3000

# 🔗 API Backend (optionnel - mock data par défaut)
VITE_API_BASE_URL=http://localhost:5000/api/v1

# 💳 Paiements (pour intégration future)
# VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_key_here

# 🔍 Analytics (optionnel)
# VITE_GOOGLE_ANALYTICS_ID=GA_MEASUREMENT_ID
```

### 🎭 Mode Mock Data

Par défaut, l'application fonctionne avec des **données fictives** (mock data) :

- ✅ **Aucun backend requis** pour le développement
- ✅ **Toutes les fonctionnalités** disponibles
- ✅ **Données persistées** localement
- ✅ **Interface complète** admin et utilisateur

### 🔗 Intégration Backend (Optionnel)

Pour connecter à un vrai backend :

1. **Démarrer le backend** (voir section Backend)
2. **Configurer l'URL API** dans `.env`
3. **Remplacer les services mock** par des appels API réels

#### Architecture API

```
POST   /api/v1/auth/login       # Connexion
POST   /api/v1/auth/register    # Inscription
GET    /api/v1/products        # Catalogue
POST   /api/v1/orders          # Créer commande
GET    /api/v1/admin/stats     # Stats admin
```

### 🚀 Déploiement

#### Build de production

```bash
npm run build
```

Le build génère :
- `dist/` : Application optimisée
- `dist/assets/` : Assets statiques (CSS, JS, images)
- `sitemap.xml` : Sitemap SEO automatique

#### Options de déploiement

##### Vercel (Recommandé)
```bash
npm i -g vercel
vercel --prod
```

##### Netlify
```bash
npm run build
# Déployer le dossier dist/
```

##### Serveur traditionnel
```bash
npm run preview  # Test local
# Servir dist/ avec nginx/apache
```

#### Variables de production

```env
VITE_SITE_URL=https://yourdomain.com
VITE_API_BASE_URL=https://your-api.com/api/v1
```

### 🔄 Migration Mock → API

Pour passer des données mockées à une vraie API :

1. **Modifier les services** dans `src/services/`
2. **Remplacer les appels fetch** par des vraies requêtes
3. **Gérer les erreurs réseau**
4. **Implémenter la synchronisation** des données

Exemple :
```typescript
// Avant (mock)
const products = mockProducts;

// Après (API)
const products = await api.get('/products');
```

## 🔄 Workflow de développement

### Démarrage rapide

```bash
# 1. Installation
git clone <repository-url>
cd ikigaimarket
npm install

# 2. Développement
npm run dev

# 3. Tests & qualité
npm run lint
npm run type-check

# 4. Build
npm run build
```

### Branches & Commits

- `main` : Code de production
- `develop` : Développement actif
- `feature/*` : Nouvelles fonctionnalités
- `fix/*` : Corrections de bugs

### Commits conventionnels

```
feat: add user authentication
fix: resolve cart calculation bug
docs: update README installation guide
style: format components with Prettier
refactor: simplify product filtering logic
```

## 🤝 Contribution

### Processus de contribution

1. **Fork** le projet
2. **Créer** une branche feature (`git checkout -b feature/amazing-feature`)
3. **Commiter** vos changements (`git commit -m 'feat: add amazing feature'`)
4. **Push** vers la branche (`git push origin feature/amazing-feature`)
5. **Ouvrir** une Pull Request

### Guidelines

- ✅ **TypeScript strict** : Pas de `any`, types explicites
- ✅ **Tests** : Couvrir la logique métier critique
- ✅ **Linting** : Code formaté et sans erreurs ESLint
- ✅ **Commits** : Messages clairs et conventionnels
- ✅ **Documentation** : Mettre à jour la docs si nécessaire

Voir [CONTRIBUTING.md](CONTRIBUTING.md) pour plus de détails.

## 📊 Métriques & Performance

### Bundle Analysis

```bash
npm run analyze
```

### Lighthouse Scores cibles

- **Performance** : > 90
- **Accessibility** : > 95
- **Best Practices** : > 95
- **SEO** : > 90

### Core Web Vitals

- **LCP** : < 2.5s
- **FID** : < 100ms
- **CLS** : < 0.1

## 🔧 Maintenance

### Mise à jour des dépendances

```bash
# Vérifier les vulnérabilités
npm audit

# Mettre à jour les dépendances
npm update

# Mise à jour majeure (avec précaution)
npm install react@latest
```

### Nettoyage

```bash
# Nettoyer le cache
npm run clean

# Supprimer node_modules et reinstaller
rm -rf node_modules package-lock.json
npm install
```

## 📄 Licence

Ce projet est sous licence MIT. Voir le fichier `LICENSE` pour plus de détails.

## 🙏 Remerciements

- **React & Vite** : Pour l'excellente DX
- **Tailwind CSS** : Pour le styling utilitaire
- **Zustand** : Pour la gestion d'état simple
- **React Router** : Pour le routing moderne
- **Remix Icon** : Pour les icônes cohérentes

## 📞 Support & Communauté

### Ressources

- 📖 [Documentation complète](docs/)
- 🐛 [Issues & Bug reports](https://github.com/your-username/ikigaimarket/issues)
- 💬 [Discussions](https://github.com/your-username/ikigaimarket/discussions)
- 📧 [Contact](mailto:contact@ikigaimarket.com)

### Signaler un problème

1. Vérifier les [issues existantes](https://github.com/your-username/ikigaimarket/issues)
2. Utiliser le template approprié
3. Fournir : reproduction steps, environnement, logs

---

<div align="center">

**IKIGAÏ Market** 🛒✨

*Où la qualité rencontre la commodité*

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat&logo=tailwind-css)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite)](https://vitejs.dev/)

**⭐ Star ce repo si le projet vous plaît !**

</div>
