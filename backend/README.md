# IKIGAÏ Market Backend

Backend API pour l'application IKIGAÏ Market, développé avec Node.js, TypeScript, Express et Prisma.

## 🚀 Fonctionnalités

- **Authentification JWT** : Inscription, connexion, déconnexion, rafraîchissement de token
- **Sécurité** : Hashage des mots de passe, validation des entrées, protection OWASP, rate limiting
- **Architecture propre** : Pattern Repository, Services, Controllers
- **Validation** : Zod pour la validation des données
- **Base de données** : PostgreSQL avec Prisma ORM
- **Cache Redis** : Cache haute performance pour les sessions et données fréquentes
- **Monitoring complet** : Prometheus, Grafana, Loki, Alertmanager
- **Tests automatisés** : Jest avec tests unitaires et d'intégration
- **Qualité du code** : ESLint, Prettier, Husky pre-commit hooks
- **Documentation API** : Swagger/OpenAPI interactive
- **Logs structurés** : Winston avec rotation automatique
- **Compression** : Gzip automatique pour les réponses

## 🛠️ Stack Technique

- **Runtime** : Node.js
- **Langage** : TypeScript (strict mode)
- **Framework** : Express.js
- **ORM** : Prisma
- **Base de données** : PostgreSQL
- **Validation** : Zod
- **Authentification** : JWT + bcrypt
- **Sécurité** : Helmet, CORS

## 📁 Structure du Projet

```
src/
├── api/
│   └── v1/
│       ├── routes/
│       ├── controllers/
│       ├── services/
│       ├── repositories/
│       ├── validators/
│       └── dtos/
├── core/
│   ├── config/
│   ├── prisma/
│   ├── enums/
│   ├── errors/
│   ├── middlewares/
│   ├── security/
│   └── utils/
├── database/
├── app.ts
└── server.ts
```

## 🔧 Installation

1. **Installer les dépendances**

   ```bash
   npm install
   ```

2. **Configuration de l'environnement**

   ```bash
   cp .env.example .env
   # Modifier les variables d'environnement
   ```

3. **Configuration de la base de données**

   ```bash
   # Assurez-vous que PostgreSQL est installé et configuré
   npm run db:push
   ```

4. **Générer le client Prisma**
   ```bash
   npm run db:generate
   ```

## 🚀 Démarrage

**Développement**

```bash
npm run dev
```

**Production**

```bash
npm run build
npm start
```

**Tests**

```bash
# Tests rapides sans base externe
npm test

# Tests d'intégration avec une base isolée
cp .env.test.example .env.test
export DATABASE_URL="postgresql://username:password@localhost:5432/ikigai_market_test"
npm run db:migrate:deploy
npm run test:integration
```

## 📚 API Endpoints

### Authentification

- `POST /api/v1/auth/register` - Inscription
- `POST /api/v1/auth/login` - Connexion
- `POST /api/v1/auth/logout` - Déconnexion
- `POST /api/v1/auth/refresh` - Rafraîchir le token

## 🔐 Variables d'Environnement

| Variable             | Description                                | Défaut      |
| -------------------- | ------------------------------------------ | ----------- |
| `DATABASE_URL`       | URL de connexion PostgreSQL                | -           |
| `JWT_ACCESS_SECRET`  | Secret pour les tokens d'accès             | -           |
| `JWT_REFRESH_SECRET` | Secret pour les tokens de rafraîchissement | -           |
| `PORT`               | Port du serveur                            | 3000        |
| `NODE_ENV`           | Environnement                              | development |
| `FRONTEND_URL`       | URL frontend autorisée (CORS)              | -           |
| `CORS_ORIGINS`       | Origines CORS additionnelles (csv)         | -           |
| `COOKIE_DOMAIN`      | Domaine cookie refresh token               | -           |
| `TRUST_PROXY`        | Proxy trust level Express                  | 1           |

## 🗄️ Configuration Base de Données

1. **Installer PostgreSQL** (si pas déjà fait)
2. **Créer la base de données** :
   ```sql
   CREATE DATABASE ikigai_market;
   ```
3. **Mettre à jour `.env`** avec vos credentials PostgreSQL
4. **Appliquer le schéma** :
   ```bash
   npm run db:push
   ```

## 🐳 Docker

### Démarrage rapide avec Docker Compose

```bash
# Construire et démarrer tous les services
npm run docker:up

# Arrêter tous les services
npm run docker:down

# Voir les logs
npm run docker:logs
```

### Services disponibles

- **App** : http://localhost:3000
- **PostgreSQL** : localhost:5432
- **Redis** : localhost:6379
- **Prometheus** : http://localhost:9090
- **Grafana** : http://localhost:3001 (admin/admin)
- **Loki** : http://localhost:3100

## 📊 Monitoring

### Démarrer le monitoring

```bash
npm run monitoring:start
```

### Accès aux outils

- **Grafana** : http://localhost:3001 (utilisateur: admin, mot de passe: admin)
- **Prometheus** : http://localhost:9090
- **Loki** : http://localhost:3100
- **Alertmanager** : http://localhost:9093

### Métriques disponibles

- **Métriques HTTP** : Requêtes, latence, taux d'erreur
- **Métriques base de données** : Connexions actives, temps de requête
- **Métriques business** : Produits créés, commandes créées
- **Métriques système** : CPU, mémoire, Redis
- **Logs centralisés** : Avec Loki et Promtail

### Alertes configurées

- Taux d'erreur élevé (>10%)
- Temps de réponse élevé (>2s)
- Base de données indisponible
- Utilisation CPU/mémoire élevée

## 🚀 CI/CD et déploiement

Le backend fait partie du monorepo IKIGAÏ Market : tests, build et déploiement sont décrits dans le [README racine](../README.md#déploiement).

## 🧪 Tests

Le projet inclut une suite de tests complète avec Jest :

```bash
# Exécuter tous les tests
npm test

# Tests en mode watch
npm run test:watch

# Rapport de couverture
npm run test:coverage
```

### Tests inclus :

- Tests d'authentification (inscription, connexion)
- Tests d'intégration avec base de données
- Setup/teardown automatique
- Mocks pour les services externes

## 📖 Scripts Disponibles

### Développement

- `npm run build` - Compiler TypeScript
- `npm run start` - Démarrer en production
- `npm run dev` - Démarrer en développement

### Base de données

- `npm run db:generate` - Générer le client Prisma
- `npm run db:migrate` - Appliquer les migrations
- `npm run db:push` - Pousser le schéma vers la DB
- `npm run db:studio` - Ouvrir Prisma Studio

### Docker

- `npm run docker:build` - Construire l'image Docker
- `npm run docker:run` - Démarrer le conteneur
- `npm run docker:up` - Démarrer tous les services
- `npm run docker:down` - Arrêter tous les services
- `npm run docker:logs` - Voir les logs des conteneurs

### Monitoring

- `npm run monitoring:start` - Démarrer les outils de monitoring
- `npm run monitoring:stop` - Arrêter les outils de monitoring

### Qualité du code

- `npm run lint` - Vérifier le code avec ESLint
- `npm run lint:fix` - Corriger automatiquement les erreurs ESLint
- `npm run format` - Formater le code avec Prettier
- `npm run format:check` - Vérifier le formatage
- `npm run typecheck` - Vérifier les types TypeScript

### Backup & Restauration

- `npm run backup` - Créer un backup de la base de données
- `npm run restore <file>` - Restaurer un backup

### Keep-Alive (Render)

- `npm run keep-alive` - Maintenir l'application Render active en envoyant des pings toutes les 5 minutes

### Déploiement

- `npm run deploy:staging` - Déployer en staging
- `npm run deploy:production` - Déployer en production

## 🔒 Sécurité

- Hashage des mots de passe avec bcrypt
- Tokens JWT avec expiration
- Validation stricte des entrées
- Protection contre les injections SQL (Prisma)
- Headers de sécurité (Helmet)
- Gestion des CORS

## 📋 Format de Réponse API

### Succès

```json
{
  "success": true,
  "code": "AUTH_LOGIN_SUCCESS",
  "message": "Connexion réussie",
  "data": { ... }
}
```

### Erreur

```json
{
  "success": false,
  "code": "VALIDATION_ERROR",
  "message": "Données invalides",
  "errors": [{ "field": "email", "message": "Email invalide" }]
}
```

## 🤝 Contribution

1. Fork le projet
2. Créer une branche feature (`git checkout -b feature/AmazingFeature`)
3. Commit les changements (`git commit -m 'Add some AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrir une Pull Request

## 📄 Licence

Ce projet est sous licence MIT.
