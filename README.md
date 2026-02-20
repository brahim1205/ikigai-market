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

## ☁️ Déploiement Heroku

### Prérequis

1. **Compte Heroku** : [Créer un compte](https://signup.heroku.com/)
2. **Heroku CLI** : [Installer Heroku CLI](https://devcenter.heroku.com/articles/heroku-cli)
3. **Connexion** : `heroku login`

### Déploiement automatique

```bash
# Rendre le script exécutable (si pas déjà fait)
chmod +x scripts/deploy-heroku.sh

# Déployer (remplacer 'mon-app-backend' par le nom souhaité)
./scripts/deploy-heroku.sh mon-app-backend
```

Le script va automatiquement :

- ✅ Créer l'app Heroku (si elle n'existe pas)
- ✅ Configurer les variables d'environnement de base
- ✅ Proposer d'ajouter PostgreSQL et Redis (add-ons gratuits)
- ✅ Build et déployer l'application
- ✅ Exécuter les migrations Prisma
- ✅ Ouvrir l'app dans votre navigateur

### Configuration manuelle des variables d'environnement

Après le déploiement, configurez ces variables via le dashboard Heroku ou CLI :

```bash
# Variables obligatoires
heroku config:set DATABASE_URL="postgresql://..." --app=votre-app
heroku config:set JWT_ACCESS_SECRET="votre-secret-jwt" --app=votre-app
heroku config:set JWT_REFRESH_SECRET="votre-secret-refresh" --app=votre-app

# Variables optionnelles
heroku config:set REDIS_URL="redis://..." --app=votre-app
heroku config:set CLOUDINARY_CLOUD_NAME="..." --app=votre-app
heroku config:set CLOUDINARY_API_KEY="..." --app=votre-app
heroku config:set CLOUDINARY_API_SECRET="..." --app=votre-app
heroku config:set PAYTECH_API_KEY="..." --app=votre-app
heroku config:set PAYTECH_SECRET_KEY="..." --app=votre-app
```

### Avantages du déploiement Heroku

- 🚀 **Déploiement en 1 commande**
- 💰 **Add-ons gratuits** disponibles (PostgreSQL Hobby Dev, Redis)
- 📊 **Logs en temps réel** : `heroku logs --tail --app=votre-app`
- 🔄 **Déploiements automatiques** depuis Git
- 🌍 **CDN intégré** et SSL automatique
- 📈 **Auto-scaling** disponible
- 👨‍💻 **Développé par khalil-dev**

### Commandes Heroku utiles

```bash
# Voir les logs
heroku logs --tail --app=votre-app

# Ouvrir l'app dans le navigateur
heroku open --app=votre-app

# Accéder à la base de données
heroku pg:psql --app=votre-app

# Exécuter des commandes à distance
heroku run bash --app=votre-app
```

## 🌐 Keep-Alive pour Render

Pour éviter que l'application Render se mette en veille (free tier), vous pouvez utiliser le script keep-alive qui envoie des requêtes périodiques à l'endpoint de santé.

### Utilisation

1. **Définir l'URL de votre app Render** :

   ```bash
   export RENDER_URL="https://votre-app.onrender.com/api/v1/health"
   ```

2. **Lancer le script** :

   ```bash
   npm run keep-alive
   ```

3. **Ou directement avec l'URL** :
   ```bash
   npm run keep-alive https://votre-app.onrender.com/api/v1/health
   ```

Le script enverra automatiquement une requête GET toutes les 5 minutes à l'endpoint `/api/v1/health`. Appuyez `Ctrl+C` pour arrêter.

### Alternatives

- **UptimeRobot** : Service gratuit pour pinger votre app toutes les 5 minutes
- **Cron job local** : `crontab -e` puis ajouter `*/5 * * * * curl https://votre-app.onrender.com/api/v1/health`

## ☁️ Déploiement sur Render

### Prérequis

1. **Compte Render** : [Créer un compte](https://render.com/)
2. **Repository GitHub** avec le code du backend
3. **PostgreSQL** : Créer une base de données PostgreSQL sur Render (plan gratuit)

### Étapes de déploiement

#### 1. Créer la base de données PostgreSQL

1. Allez sur [Render Dashboard](https://dashboard.render.com/)
2. Cliquez sur **New** → **PostgreSQL**
3. Configurez :
   - **Name** : `ikigai-market-db`
   - **Database** : `ikigai_market`
   - **User** : `ikigai_market`
   - **Plan** : Free
4. Cliquez sur **Create Database**
5. Copiez la **Internal Database URL** (vous en aurez besoin pour les variables d'environnement)

#### 2. Créer le service Web

1. Cliquez sur **New** → **Web Service**
2. Connectez votre repository GitHub
3. Configurez :
   - **Name** : `ikigai-market-backend`
   - **Branch** : `main`
   - **Build Command** : `npm install && npm run build`
   - **Start Command** : `npm start`
   - **Plan** : Free

#### 3. Configurer les variables d'environnement

Dans la section **Environment Variables** du service web, ajoutez :

```
DATABASE_URL=postgresql://user:password@host:5432/ikigai_market
JWT_ACCESS_SECRET=generer-un-secret-aleatoire-ici
JWT_REFRESH_SECRET=generer-un-secret-aleatoire-ici
CLOUDINARY_CLOUD_NAME=votre-cloud-name
CLOUDINARY_API_KEY=votre-api-key
CLOUDINARY_API_SECRET=votre-api-secret
PAYMENT_API_KEY=votre-api-key-paiement
PAYMENT_SECRET_KEY=votre-secret-key-paiement
PORT=10000
NODE_ENV=production
```

**Pour générer des secrets JWT aléatoires** :

```bash
# Linux/Mac
openssl rand -base64 32

# Ou utiliser node
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

#### 4. Configurer le Seed (données initiales)

Pour alimenter la base de données avec des données de test, vous avez deux options :

**Option A : Exécuter via la console Render**

1. Dans le dashboard Render, allez dans votre service web
2. Cliquez sur **Shell** pour ouvrir une console
3. Exécutez :

```bash
npm run db:seed
```

**Option B : Créer un script de seed automatique**

Le fichier `package.json` inclut un script `postdeploy` qui s'exécute automatiquement après le build :

```json
{
  "postinstall": "prisma generate",
  "postdeploy": "npm run db:seed"
}
```

Pour activer cette fonctionnalité sur Render :

1. Dans les paramètres du service web, ajoutez une variable d'environnement :
   - **Key** : `RUN_SEED_ON_DEPLOY`
   - **Value** : `true`

2. Ou modifiez le **Start Command** pour inclure le seed :

```bash
npm run db:seed && npm start
```

**⚠️ Note** : Le seed ne s'exécutera que si la base de données est vide. Pour réinitialiser la base de données :

1. Dans Prisma Studio (accessible via `npm run db:studio` en local), supprimez tous les enregistrements
2. Ou utilisez le script de nettoyage :

```bash
npm run db:clean
```

#### 5. Créer un utilisateur admin

Après le déploiement et le seed, créez un utilisateur administrateur :

1. Ouvrez une console Shell sur Render
2. Exécutez :

```bash
npm run create-admin email@exemple.com motdepasse123
```

3. Connectez-vous à l'API avec ces credentials à `/api/v1/auth/login`

### Vérification du déploiement

1. Ouvrez l'URL de votre service web (ex: `https://ikigai-market-backend.onrender.com`)
2. Vérifiez l'endpoint de santé :
   ```bash
   curl https://votre-app.onrender.com/api/v1/health
   ```
3. Vérifiez la documentation Swagger :
   ```bash
   curl https://votre-app.onrender.com/api-docs
   ```

### Résolution des problèmes

**La base de données est vide après le déploiement**

1. Vérifiez que le seed s'est exécuté dans les logs
2. Exécutez manuellement `npm run db:seed` via la console Shell
3. Vérifiez que la `DATABASE_URL` est correcte

**Erreur de connexion à la base de données**

1. Vérifiez que la base de données PostgreSQL est active (dashboard Render)
2. Vérifiez que la `DATABASE_URL` est correcte et n'a pas expiré
3. Les bases de données gratuites Render peuvent se mettre en veille - pingez-les régulièrement

**Erreur 503 (Service Unavailable)**

1. Vérifiez les logs dans le dashboard Render
2. Assurez-vous que le build s'est terminé avec succès
3. Vérifiez que toutes les variables d'environnement sont configurées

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

## 🚀 CI/CD

Le projet inclut un pipeline GitHub Actions qui :

- Exécute les tests sur chaque push/PR
- Construit l'image Docker
- Déploie automatiquement sur la branche main

### Secrets requis pour GitHub

```
DOCKER_USERNAME
DOCKER_PASSWORD
SERVER_HOST
SERVER_USER
SERVER_SSH_KEY
```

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
- `npm run db:seed` - Alimenter la base avec des données de test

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
