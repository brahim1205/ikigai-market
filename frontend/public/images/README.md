# 📁 Dossier Images - IKIGA Market

Ce dossier contient toutes les images statiques utilisées dans l'application IKIGA Market.

## 📋 Structure des Images

### Logos de Paiement

- `orange-money-logo.png` - Logo officiel Orange Money
- `wave-logo.png` - Logo officiel Wave

### Instructions d'Utilisation

1. **Placement des images** : Placez vos fichiers image directement dans ce dossier
2. **Chemins d'accès** : Utilisez `/images/nom-du-fichier.ext` dans le code
3. **Formats supportés** : PNG, JPG, JPEG, SVG, WebP
4. **Optimisation** : Préférez des images optimisées (< 100KB) pour de meilleures performances

### Exemples d'Utilisation

```jsx
// Dans les composants React
<img src="/images/orange-money-logo.png" alt="Orange Money" />
<img src="/images/wave-logo.png" alt="Wave" />
```

## 📏 Recommandations

- **Taille** : 64x64px ou 128x128px pour les logos
- **Format** : PNG avec transparence pour les logos
- **Nommage** : Utilisez des noms descriptifs en kebab-case
- **Compression** : Optimisez les images avant l'ajout

## 🚀 Déploiement

Les images dans ce dossier sont automatiquement incluses dans le build et déployées avec l'application.
