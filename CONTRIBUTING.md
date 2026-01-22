# 🤝 Guide de Contribution - IKIGAÏ Market Frontend

Bienvenue dans le guide de contribution pour IKIGAÏ Market ! Nous sommes ravis que vous souhaitiez contribuer à notre plateforme e-commerce.

## 📋 Table des matières

- [Code de conduite](#code-de-conduite)
- [Comment contribuer](#comment-contribuer)
- [Configuration de l'environnement](#configuration-de-lenvironnement)
- [Structure du projet](#structure-du-projet)
- [Standards de développement](#standards-de-développement)
- [Tests](#tests)
- [Pull Requests](#pull-requests)
- [Reporting des bugs](#reporting-des-bugs)

## 🤝 Code de conduite

Ce projet suit un code de conduite pour assurer un environnement accueillant pour tous. En participant, vous acceptez de :

- Respecter tous les contributeurs
- Utiliser un langage inclusif et bienveillant
- Accepter les feedbacks constructifs
- Se concentrer sur ce qui est meilleur pour la communauté

## 🚀 Comment contribuer

### Types de contributions

1. **🐛 Corrections de bugs** : Signaler et corriger des bugs
2. **✨ Nouvelles fonctionnalités** : Ajouter des fonctionnalités
3. **📚 Documentation** : Améliorer la documentation
4. **🎨 UI/UX** : Améliorer l'interface utilisateur
5. **⚡ Performance** : Optimisations de performance
6. **🔧 Maintenance** : Améliorer la maintenabilité du code

### Processus de contribution

1. **Fork** le repository
2. **Clone** votre fork localement
3. **Créez une branche** pour votre contribution
4. **Développez** votre fonctionnalité/correction
5. **Testez** vos changements
6. **Commitez** avec des messages clairs
7. **Push** vers votre fork
8. **Créez une Pull Request**

## 🛠️ Configuration de l'environnement

### Prérequis

- **Node.js** : Version 18+ (recommandé 20+)
- **npm** : Version 8+ (inclus avec Node.js)
- **Git** : Pour le contrôle de version

### Installation

```bash
# Cloner le repository
git clone https://github.com/votre-username/ikigai-market-frontend.git
cd ikigai-market-frontend

# Installer les dépendances
npm install

# Configurer les variables d'environnement
cp .env.example .env.local
# Éditer .env.local avec vos valeurs

# Démarrer le serveur de développement
npm run dev
```

### Variables d'environnement

Créer un fichier `.env.local` avec :

```env
# API Configuration
VITE_API_URL=http://localhost:5000/
VITE_API_BASE_URL=http://localhost:5000/api/v1

# Site Configuration
VITE_SITE_URL=http://localhost:3001

# Autres variables selon vos besoins
```

## 🏗️ Structure du projet

```
ikigaifrontend/
├── public/                 # Assets statiques
│   ├── robots.txt         # Configuration SEO
│   └── sitemap.xml        # Sitemap généré
├── src/
│   ├── components/        # Composants réutilisables
│   │   ├── ui/           # Bibliothèque de composants de base
│   │   └── admin/        # Composants d'administration
│   ├── pages/            # Pages de l'application
│   ├── services/         # Services API
│   ├── store/            # Gestion d'état (Zustand)
│   ├── hooks/            # Hooks personnalisés
│   ├── lib/              # Utilitaires
│   ├── i18n/             # Internationalisation
│   ├── router/           # Configuration du routage
│   └── test/             # Tests et configuration
├── e2e/                  # Tests end-to-end
└── docs/                 # Documentation
```

## 📏 Standards de développement

### Code Style

- **TypeScript strict** : Utilisation obligatoire de TypeScript
- **ESLint + Prettier** : Formatage automatique du code
- **Conventional Commits** : Messages de commit structurés

### Linting et formatage

```bash
# Vérifier le code
npm run lint

# Corriger automatiquement
npm run lint:fix

# Formater le code
npm run format
```

### Types TypeScript

- Utiliser des types explicites plutôt que `any`
- Créer des interfaces pour les objets complexes
- Utiliser des types utilitaires quand approprié

```typescript
// ✅ Bon
interface Product {
  id: number;
  name: string;
  price: number;
}

// ❌ Éviter
interface Product {
  id: any;
  name: any;
  price: any;
}
```

### Nommage des composants

- **PascalCase** pour les noms de composants
- **camelCase** pour les props et variables
- **kebab-case** pour les fichiers

```typescript
// ✅ Bon
interface ProductCardProps {
  product: Product;
  onAddToCart: (id: number) => void;
}

// ❌ Éviter
interface productCardProps {
  Product: Product;
  onaddtocart: (id: number) => void;
}
```

## 🧪 Tests

### Exécution des tests

```bash
# Tests unitaires
npm run test:run

# Tests avec couverture
npm run test:coverage

# Tests E2E
npm run test:e2e

# Tous les tests
npm run test:all
```

### Écriture de tests

- **Tests unitaires** : Pour les composants et hooks
- **Tests d'intégration** : Pour les interactions complexes
- **Tests E2E** : Pour les parcours utilisateur complets

```typescript
// Exemple de test unitaire
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import ProductCard from './ProductCard';

describe('ProductCard', () => {
  it('renders product information correctly', () => {
    const product = { id: 1, name: 'Test Product', price: 100 };
    render(<ProductCard product={product} onAddToCart={() => {}} />);

    expect(screen.getByText('Test Product')).toBeInTheDocument();
  });
});
```

### Couverture de code

- **Objectif** : 70% minimum pour chaque métrique
- **Branches** : Logique conditionnelle
- **Fonctions** : Toutes les fonctions exportées
- **Lignes** : Code exécutable

## 🔄 Pull Requests

### Création d'une PR

1. **Titre clair et descriptif**
2. **Description détaillée** :
   - Problème résolu
   - Solution implémentée
   - Tests ajoutés
   - Breaking changes éventuels

3. **Labels appropriés** :
   - `bug` : Correction de bug
   - `feature` : Nouvelle fonctionnalité
   - `documentation` : Documentation
   - `refactor` : Refactorisation
   - `test` : Tests

### Checklist PR

- [ ] Tests passent localement
- [ ] Code respecte les standards ESLint
- [ ] Types TypeScript corrects
- [ ] Documentation mise à jour si nécessaire
- [ ] Breaking changes documentés
- [ ] Tests de régression ajoutés

### Review Process

1. **Auto-review** : Vérifier son propre code
2. **Peer review** : Au moins un reviewer
3. **CI checks** : Tous les tests passent
4. **Merge** : Squash and merge avec message conventionnel

## 🐛 Reporting des bugs

### Template de bug report

```markdown
## Description
Description claire et concise du bug

## Reproduction
Étapes pour reproduire :
1. Aller sur '...'
2. Cliquer sur '....'
3. Voir l'erreur

## Comportement attendu
Description de ce qui devrait se passer

## Screenshots
Si applicable, ajouter des captures d'écran

## Environnement
- OS: [e.g. Windows 10]
- Browser: [e.g. Chrome 91]
- Version: [e.g. 1.0.0]

## Contexte supplémentaire
Toute information supplémentaire
```

## 📚 Ressources

### Documentation utile

- [React Documentation](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Vitest Documentation](https://vitest.dev)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)

### Outils recommandés

- **VS Code** : Éditeur recommandé
- **Extensions** :
  - TypeScript and JavaScript Language Features
  - ESLint
  - Prettier
  - React Extension Pack

## 🙏 Remerciements

Merci de contribuer à IKIGAÏ Market ! Votre temps et expertise sont précieux pour nous.

---

*Ce guide est évolutif. N'hésitez pas à proposer des améliorations !*
