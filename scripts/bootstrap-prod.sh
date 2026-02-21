#!/usr/bin/env bash
set -euo pipefail

echo "== IKIGAI Backend bootstrap (production) =="

cd "$(dirname "$0")/.."

if [[ ! -f ".env" ]]; then
  echo "ERROR: .env introuvable dans IKIGA-Market-BACKEND"
  exit 1
fi

echo "1) Validation variables d'environnement"
npm run validate:prod-env

echo "2) Installation dépendances"
npm install

echo "3) Migrations Prisma"
npm run db:migrate:deploy

if [[ "${RUN_DB_SEED:-0}" == "1" ]]; then
  echo "4) Seed base de données (RUN_DB_SEED=1)"
  npm run db:seed
else
  echo "4) Seed ignoré (RUN_DB_SEED!=1)"
fi

echo "5) Build backend"
npm run build

echo "6) PM2 start/reload"
npm run pm2:start
pm2 save

echo "7) Healthcheck post-déploiement"
npm run healthcheck

echo "OK: Backend production bootstrap terminé."
