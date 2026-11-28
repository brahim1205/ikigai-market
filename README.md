# IKIGAÏ Market

Boutique en ligne (épicerie, Sénégal) : site client, back-office admin et API.

| Dossier | Contenu |
|---|---|
| [`backend/`](backend/) | API Express 5 + Prisma (PostgreSQL), paiements PayTech, notifications SSE |
| [`frontend/`](frontend/) | Site React 19 + Vite + Tailwind (boutique et administration) |
| [`deploy/`](deploy/) | Scripts serveur, configuration Nginx, sauvegarde de la base |
| [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml) | Tests, build et déploiement automatique |

## Développement local

Prérequis : Node 22, PostgreSQL.

```bash
# API (http://localhost:3000)
cd backend
cp .env.example .env          # renseigner DATABASE_URL et les secrets
npm ci
npx prisma migrate deploy
npm run dev

# Site (http://localhost:5180)
cd frontend
cp .env.example .env          # VITE_API_BASE_URL=http://localhost:3000/api/v1
npm ci
npx vite --port 5180
```

Tests : `npm test` dans chaque dossier.

## Base de données

Le schéma évolue **uniquement par migrations** (`npx prisma migrate dev --name ...` en local).
`prisma db push` est à proscrire sur une base partagée : la CI vérifie que les migrations
correspondent exactement à `schema.prisma`, et la production les applique avec `prisma migrate deploy`.

## Déploiement

Chaque push sur `main` lance le workflow **CI/CD** :

1. **backend** : migrations sur une base vierge, lint, typecheck, tests, build ;
2. **frontend** : lint, typecheck, tests, build (pointé sur `https://api.ikigaimarketsn.com`) ;
3. **deploy** (si tout est vert) : envoie une release sur le VPS et lance
   [`deploy/remote-deploy.sh`](deploy/remote-deploy.sh) : dépendances, `prisma migrate deploy`,
   bascule atomique, rechargement PM2, healthcheck, et **retour automatique à la release
   précédente** si l'API ne répond pas.

Organisation sur le serveur (utilisateur `deploy`) :

```
/var/www/ikigai/
├── current -> releases/<date>-<sha>   release servie (Nginx + PM2)
├── releases/                          5 dernières releases
└── shared/
    ├── backend.env                    secrets de production (hors Git)
    ├── logs/                          logs du backend
    └── backups/                       dumps quotidiens de la base (14 jours)
```

- Site : `https://ikigaimarketsn.com` → `current/frontend` (statique, Nginx)
- API : `https://api.ikigaimarketsn.com` → PM2 `ikigai-market` (port 3000)

### Secrets GitHub (environnement `production`)

| Secret | Valeur |
|---|---|
| `VPS_HOST` | IP du VPS |
| `VPS_USER` | `deploy` |
| `VPS_SSH_KEY` | clé privée autorisée pour `deploy` |
| `VPS_KNOWN_HOSTS` | sortie de `ssh-keyscan <IP>` |

### Opérations courantes

```bash
ssh deploy@VPS
pm2 status / pm2 logs ikigai-market         # état et logs de l'API
ls -1t /var/www/ikigai/releases             # releases disponibles
```

Revenir à une release précédente :

```bash
cd /var/www/ikigai
ln -sfn releases/<id> .current.tmp && mv -Tf .current.tmp current
IKIGAI_APP_DIR=/var/www/ikigai/current/backend pm2 startOrReload current/backend/ecosystem.config.cjs --env production --update-env
```

Installer un nouveau serveur : [`deploy/server-setup.sh`](deploy/server-setup.sh).
