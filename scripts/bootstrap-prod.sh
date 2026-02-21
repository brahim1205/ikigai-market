#!/usr/bin/env bash
set -euo pipefail

echo "== IKIGAI Frontend bootstrap (production) =="

cd "$(dirname "$0")/.."

if [[ ! -f ".env" ]]; then
  echo "WARN: .env introuvable dans ikigaifrontend (la build peut encore réussir selon la conf Vite)"
fi

echo "1) Validation variables d'environnement"
npm run validate:prod-env

echo "2) Installation dépendances"
npm install

echo "3) Build frontend"
npm run build

echo "4) PM2 start/reload"
npm run pm2:start
pm2 save

echo "OK: Frontend production bootstrap terminé."
