# 🚀 Guide de Déploiement - IKIGAÏ Market Frontend

Ce guide détaille les différentes méthodes de déploiement de l'application frontend IKIGAÏ Market.

## 📋 Prérequis

### Environnements requis

- **Node.js** : 18+ (recommandé 20+)
- **npm** : 8+
- **Git** : Pour le versioning

### Variables d'environnement

Créer les fichiers suivants selon l'environnement :

#### Production (`.env.production`)

```env
# API Configuration
VITE_API_URL=https://votre-api-production.com/
VITE_API_BASE_URL=https://votre-api-production.com/api/v1

# Site Configuration
VITE_SITE_URL=https://votre-domaine.com

# Analytics (optionnel)
VITE_GA_TRACKING_ID=GA_MEASUREMENT_ID

# Monitoring (optionnel)
VITE_SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id
```

#### Staging (`.env.staging`)

```env
# API Configuration
VITE_API_URL=https://api-staging.votre-domaine.com/
VITE_API_BASE_URL=https://api-staging.votre-domaine.com/api/v1

# Site Configuration
VITE_SITE_URL=https://staging.votre-domaine.com
```

## 🌐 Plateformes de déploiement

### 1. Vercel (Recommandé)

#### Configuration automatique

1. **Connecter le repository GitHub**
   - Aller sur [vercel.com](https://vercel.com)
   - Importer le projet depuis GitHub
   - Sélectionner la branche `main`

2. **Configuration du build**

   ```json
   {
     "buildCommand": "npm run build",
     "outputDirectory": "dist",
     "installCommand": "npm install",
     "framework": null
   }
   ```

3. **Variables d'environnement**
   - Ajouter toutes les variables `VITE_*` dans les settings Vercel
   - Configurer pour les environnements Production/Staging/Preview

4. **Domaines personnalisés**
   - Ajouter votre domaine dans les settings
   - Configurer le DNS selon les instructions Vercel

#### Déploiement manuel

```bash
# Installer Vercel CLI
npm i -g vercel

# Se connecter
vercel login

# Déployer
vercel --prod

# Ou pour staging
vercel --prod --yes
```

### 2. Netlify

#### Configuration

1. **Connecter le repository**
   - Aller sur [netlify.com](https://netlify.com)
   - Importer depuis Git

2. **Build settings**

   ```
   Build command: npm run build
   Publish directory: dist
   ```

3. **Variables d'environnement**
   - Ajouter dans Site settings > Environment variables

4. **Domaines**
   - Configurer dans Domain management

### 3. Docker

#### Dockerfile

```dockerfile
# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci --only=production

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Production stage
FROM nginx:alpine

# Copy built application
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

#### nginx.conf

```nginx
events {
    worker_connections 1024;
}

http {
    include       /etc/nginx/mime.types;
    default_type  application/octet-stream;

    # Enable gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types
        text/plain
        text/css
        text/xml
        text/javascript
        application/javascript
        application/xml+rss
        application/json;

    server {
        listen 80;
        server_name localhost;
        root /usr/share/nginx/html;
        index index.html;

        # Security headers
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-XSS-Protection "1; mode=block" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "no-referrer-when-downgrade" always;
        add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;

        # Handle client-side routing
        location / {
            try_files $uri $uri/ /index.html;
        }

        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }

        # API proxy (if needed)
        location /api/ {
            proxy_pass http://api-server:5000;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
        }
    }
}
```

#### Construction et exécution

```bash
# Build the image
docker build -t ikigai-market-frontend .

# Run the container
docker run -p 80:80 ikigai-market-frontend
```

### 4. Serveur traditionnel

#### Build de production

```bash
# Build pour production
npm run build

# Générer le sitemap
npm run generate-sitemap

# Le dossier dist/ contient les fichiers optimisés
```

#### Configuration Apache

```apache
<VirtualHost *:80>
    ServerName votre-domaine.com
    DocumentRoot /var/www/ikigai-market/dist

    # Enable gzip compression
    <IfModule mod_deflate.c>
        AddOutputFilterByType DEFLATE text/plain
        AddOutputFilterByType DEFLATE text/html
        AddOutputFilterByType DEFLATE text/xml
        AddOutputFilterByType DEFLATE text/css
        AddOutputFilterByType DEFLATE application/xml
        AddOutputFilterByType DEFLATE application/xhtml+xml
        AddOutputFilterByType DEFLATE application/rss+xml
        AddOutputFilterByType DEFLATE application/javascript
        AddOutputFilterByType DEFLATE application/x-javascript
    </IfModule>

    # SPA routing
    <Directory "/var/www/ikigai-market/dist">
        RewriteEngine On
        RewriteBase /
        RewriteRule ^index\.html$ - [L]
        RewriteCond %{REQUEST_FILENAME} !-f
        RewriteCond %{REQUEST_FILENAME} !-d
        RewriteRule . /index.html [L]
    </Directory>

    # Security headers
    <IfModule mod_headers.c>
        Header always set X-Frame-Options SAMEORIGIN
        Header always set X-Content-Type-Options nosniff
        Header always set X-XSS-Protection "1; mode=block"
        Header always set Referrer-Policy "strict-origin-when-cross-origin"
    </IfModule>

    # Cache headers
    <FilesMatch "\.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$">
        Header set Cache-Control "max-age=31536000, public"
    </FilesMatch>
</VirtualHost>
```

## 🔄 CI/CD

### GitHub Actions

Créer `.github/workflows/deploy.yml` :

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: "20"
          cache: "npm"

      - run: npm ci
      - run: npm run lint
      - run: npm run type-check
      - run: npm run test:run
      - run: npm run build

  deploy:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3
      - uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: "--prod"
```

### Variables GitHub Secrets

```
VERCEL_TOKEN
VERCEL_ORG_ID
VERCEL_PROJECT_ID
VITE_API_URL
VITE_SITE_URL
```

## 📊 Monitoring et Analytics

### Performance Monitoring

```typescript
// Ajouter dans main.tsx
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  integrations: [new Sentry.BrowserTracing(), new Sentry.Replay()],
  tracesSampleRate: 1.0,
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
});
```

### Analytics

```typescript
// Google Analytics
import ReactGA from "react-ga4";

ReactGA.initialize(import.meta.env.VITE_GA_TRACKING_ID);
```

## 🔒 Sécurité

### Headers de sécurité

Vérifier que ces headers sont présents :

```
X-Frame-Options: SAMEORIGIN
X-Content-Type-Options: nosniff
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Content-Security-Policy: default-src 'self' ...
```

### Variables sensibles

- ✅ Utiliser `VITE_` prefix pour les variables exposées au client
- ✅ Ne jamais exposer de secrets dans le frontend
- ✅ Valider les URLs d'API côté serveur

## 🚨 Troubleshooting

### Build failures

```bash
# Vérifier les types TypeScript
npm run type-check

# Vérifier le linting
npm run lint

# Build avec verbose
npm run build -- --verbose
```

### Performance issues

```bash
# Analyser le bundle
npm run analyze-bundle

# Vérifier la taille des chunks
npm run build && ls -lh dist/assets/
```

### SEO problems

```bash
# Générer le sitemap
npm run generate-sitemap

# Vérifier les meta tags
curl -s https://votre-domaine.com | grep -i "og:title\|description"
```

## 📞 Support

Pour les problèmes de déploiement :

1. Vérifier les logs de build
2. Tester localement avec `npm run build`
3. Vérifier les variables d'environnement
4. Consulter la documentation Vercel/Netlify

---

_Dernière mise à jour : Décembre 2024_
