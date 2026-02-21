# Runbook VPS Hostinger (Backend + Frontend)

Ce guide applique un déploiement stable pour:
- Backend: `IKIGA-Market-BACKEND`
- Frontend: `ikigaifrontend`

## 1) Pré-requis serveur

```bash
sudo apt update
sudo apt install -y nginx certbot python3-certbot-nginx curl
npm install -g pm2
```

## 2) Variables d'environnement

Backend (`IKIGA-Market-BACKEND/.env`):
- `NODE_ENV=production`
- `PORT=3001`
- `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `ENCRYPTION_KEY` obligatoires
- `FRONTEND_URL=https://ikigaimarketsn.com`
- `CORS_ORIGINS=https://ikigaimarketsn.com,https://www.ikigaimarketsn.com`
- `TRUST_PROXY=1`
- Remplacer toutes les valeurs placeholder `your_*` avant go-live (Cloudinary/PayTech/Sentry)

Frontend (`ikigaifrontend/.env`):
- `VITE_SITE_URL=https://ikigaimarketsn.com`
- `VITE_API_BASE_URL=https://api.ikigaimarketsn.com/api/v1`

Validation rapide:

```bash
cd ~/Bureau/Bakary/IKIGA-Market-BACKEND && npm run validate:prod-env
cd ~/Bureau/Bakary/ikigaifrontend && npm run validate:prod-env
```

Déploiement full stack (automatisé):

```bash
cd ~/Bureau/Bakary/IKIGA-Market-BACKEND
npm run deploy:fullstack
```

## 3) Bootstrap applicatif (1 commande par app)

```bash
cd ~/Bureau/Bakary/IKIGA-Market-BACKEND
./scripts/bootstrap-prod.sh

cd ~/Bureau/Bakary/ikigaifrontend
./scripts/bootstrap-prod.sh
```

Option seed backend (si nécessaire):

```bash
cd ~/Bureau/Bakary/IKIGA-Market-BACKEND
RUN_DB_SEED=1 ./scripts/bootstrap-prod.sh
```

## 4) Vérifications

```bash
pm2 list
curl -s http://127.0.0.1:3001/health
curl -s "http://127.0.0.1:3001/api/v1/campaigns/public/home?limit=6"
curl -I http://127.0.0.1:4173
npm run smoke:prod
```

## 5) Nginx reverse proxy

Créer `/etc/nginx/sites-available/ikigai.conf`:

```nginx
server {
  server_name ikigaimarketsn.com www.ikigaimarketsn.com;

  location / {
    proxy_pass http://127.0.0.1:4173;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}

server {
  server_name api.ikigaimarketsn.com;

  location / {
    proxy_pass http://127.0.0.1:3001;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Activer:

```bash
sudo ln -s /etc/nginx/sites-available/ikigai.conf /etc/nginx/sites-enabled/ikigai.conf
sudo nginx -t
sudo systemctl reload nginx
```

## 6) SSL (Let's Encrypt)

```bash
sudo certbot --nginx -d ikigaimarketsn.com -d www.ikigaimarketsn.com -d api.ikigaimarketsn.com
```

## 7) Auto-start PM2

```bash
pm2 startup
pm2 save
```

## 8) Rollback rapide

```bash
cd ~/Bureau/Bakary/IKIGA-Market-BACKEND
git log --oneline -n 5
git checkout <commit_stable>
./scripts/bootstrap-prod.sh

cd ~/Bureau/Bakary/ikigaifrontend
git log --oneline -n 5
git checkout <commit_stable>
./scripts/bootstrap-prod.sh
```
