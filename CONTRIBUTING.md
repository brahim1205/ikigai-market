# Guide de contribution - IKIGAÏ Market

Bienvenue ! Nous sommes ravis que vous souhaitiez contribuer à IKIGAÏ Market. Ce guide explique comment participer au développement de ce projet e-commerce moderne.

## 📋 Table des matières

- [Code de conduite](#code-de-conduite)
- [Comment contribuer](#comment-contribuer)
- [Configuration de l'environnement](#configuration-de-lenvironnement)
- [Workflow de développement](#workflow-de-développement)
- [Standards de code](#standards-de-code)
- [Tests](#tests)
- [Pull Requests](#pull-requests)
- [Reporting des bugs](#reporting-des-bugs)

## 🤝 Code de conduite

Ce projet suit un code de conduite pour assurer un environnement inclusif et respectueux. En participant, vous acceptez de :

- Traiter tous les participants avec respect
- Utiliser un langage inclusif et non offensant
- Accepter la responsabilité de vos actions
- Montrer de l'empathie envers les autres
- Aider à résoudre les conflits de manière constructive

## 🚀 Comment contribuer

### Types de contributions

- **🐛 Corrections de bugs** : Signaler et corriger des problèmes
- **✨ Nouvelles fonctionnalités** : Ajouter des fonctionnalités demandées
- **📚 Documentation** : Améliorer la documentation
- **🎨 UI/UX** : Améliorer l'interface utilisateur
- **⚡ Performance** : Optimisations et améliorations de performance
- **🔧 Maintenance** : Mise à jour des dépendances, refactoring

### Premiers pas

1. **Fork** le repository
2. **Clone** votre fork localement
3. Créez une **branche feature** (`git checkout -b feature/ma-fonctionnalite`)
4. **Commit** vos changements (`git commit -m 'Ajout de ma fonctionnalité'`)
5. **Push** vers votre fork (`git push origin feature/ma-fonctionnalite`)
6. Ouvrez une **Pull Request**

## 🛠️ Configuration de l'environnement

### Prérequis

- Node.js 18+ et npm
- Git
- Un éditeur de code (VS Code recommandé)
- Compte Supabase (pour la base de données)

### Installation

```bash
# Cloner le repository
git clone https://github.com/your-username/ikigaimarket.git
cd ikigaimarket

# Installer les dépendances
npm install

# Copier le fichier d'environnement
cp .env.example .env

# Remplir les variables d'environnement (voir README.md)
# ... configuration Supabase, Stripe, etc.

# Démarrer le serveur de développement
npm run dev
```

### Extensions VS Code recommandées

- **ESLint** : Lint automatique du code
- **Prettier** : Formatage automatique
- **TypeScript Importer** : Import automatique des types
- **Tailwind CSS IntelliSense** : Autocomplétion Tailwind
- **Auto Rename Tag** : Renommage automatique des balises

## 🔄 Workflow de développement

### Branches

- `main` : Branche principale (production)
- `develop` : Branche de développement
- `feature/*` : Nouvelles fonctionnalités
- `bugfix/*` : Corrections de bugs
- `hotfix/*` : Corrections urgentes

### Commits

Utilisez des messages de commit clairs et descriptifs :

```bash
# Bon exemple
git commit -m "feat: ajouter validation du panier avant checkout"

# Mauvais exemple
git commit -m "fix bug"
```

**Format recommandé** : `type(scope): description`

Types :

- `feat` : Nouvelle fonctionnalité
- `fix` : Correction de bug
- `docs` : Documentation
- `style` : Formatage/style
- `refactor` : Refactorisation
- `test` : Tests
- `chore` : Maintenance

### Pull Requests

1. **Titre descriptif** : Expliquez clairement ce que fait la PR
2. **Description détaillée** : Décrivez les changements et pourquoi ils sont nécessaires
3. **Tests** : Assurez-vous que tous les tests passent
4. **Screenshots** : Pour les changements UI
5. **Breaking changes** : Mentionnez les changements cassants

## 📏 Standards de code

### TypeScript

- Utilisez des types explicites plutôt que `any`
- Préférez les interfaces aux types pour les objets complexes
- Utilisez les types utilitaires de TypeScript

```typescript
// ✅ Bon
interface User {
  id: string;
  name: string;
  email: string;
}

// ❌ Éviter
type User = any;
```

### React

- Utilisez des hooks fonctionnels
- Préférez les custom hooks pour la logique réutilisable
- Utilisez `useCallback` et `useMemo` pour optimiser les performances

```typescript
// ✅ Bon
const handleSubmit = useCallback((data: FormData) => {
  // logique
}, []);

// ❌ Éviter
const handleSubmit = (data: FormData) => {
  // logique
};
```

### Styling

- Utilisez Tailwind CSS pour le styling
- Suivez la convention de nommage BEM-like
- Utilisez les classes utilitaires de Tailwind

```html
<!-- ✅ Bon -->
<button className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg transition-colors">
  Bouton
</button>

<!-- ❌ Éviter -->
<button style={{ backgroundColor: 'orange' }}>
  Bouton
</button>
```

### Nommage des fichiers

- **Composants** : `PascalCase` (ex: `ProductCard.tsx`)
- **Hooks** : `camelCase` avec préfixe `use` (ex: `useCartStore.ts`)
- **Utilitaires** : `camelCase` (ex: `formatPrice.ts`)
- **Pages** : `kebab-case` (ex: `product-detail.tsx`)

## 🧪 Tests

### Configuration

Le projet utilise Vitest et React Testing Library.

```bash
# Lancer tous les tests
npm run test

# Tests en mode watch
npm run test:watch

# Couverture des tests
npm run test:coverage
```

### Écriture des tests

- Testez les composants UI avec React Testing Library
- Testez les hooks avec des tests d'intégration
- Mockez les appels API externes

```typescript
// Exemple de test de composant
import { render, screen, fireEvent } from "@testing-library/react";
import { Button } from "./Button";

test("renders button with text", () => {
  render(<Button>Click me</Button>);
  expect(screen.getByText("Click me")).toBeInTheDocument();
});
```

## 🐛 Reporting des bugs

### Template de bug report

**Titre** : Description claire et concise du problème

**Description** :

- Étapes pour reproduire
- Comportement attendu
- Comportement actuel
- Screenshots si applicable
- Environnement (OS, navigateur, version)

**Exemple** :

```
Titre: Le bouton "Ajouter au panier" ne fonctionne pas sur mobile

Description:
1. Aller sur la page produit
2. Cliquer sur "Ajouter au panier"
3. Rien ne se passe

Attendu: L'article devrait être ajouté au panier
Actuel: Aucune action

Navigateur: Chrome 120, Mobile
```

## 📚 Ressources

- [Documentation React](https://react.dev/)
- [Guide TypeScript](https://www.typescriptlang.org/docs/)
- [Documentation Tailwind CSS](https://tailwindcss.com/docs)
- [Guide Supabase](https://supabase.com/docs)

## 🙏 Remerciements

Merci de contribuer à IKIGAÏ Market ! Votre temps et vos efforts sont très appréciés.

Pour toute question, n'hésitez pas à ouvrir une issue ou contacter les mainteneurs.
