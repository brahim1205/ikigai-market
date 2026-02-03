#!/bin/bash
# Script de démarrage avec seed automatique si RUN_SEED_ON_START=true

set -e

echo "🚀 Démarrage de IKIGAÏ Market Backend..."

# Si RUN_SEED_ON_START est défini, exécuter le seed
if [ "$RUN_SEED_ON_START" = "true" ]; then
  echo "🌱 Seed automatique activé..."
  npm run db:seed
  echo "✅ Seed terminé!"
fi

# Démarrer l'application
exec npm start
