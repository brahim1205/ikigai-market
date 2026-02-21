#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
BACK_DIR="${ROOT_DIR}/IKIGA-Market-BACKEND"
FRONT_DIR="${ROOT_DIR}/ikigaifrontend"

if [[ ! -d "$BACK_DIR" || ! -d "$FRONT_DIR" ]]; then
  echo "ERROR: structure attendue introuvable."
  echo "Attendu: $BACK_DIR et $FRONT_DIR"
  exit 1
fi

echo "== Déploiement Full Stack IKIGAI =="

echo "1) Backend bootstrap"
cd "$BACK_DIR"
./scripts/bootstrap-prod.sh

echo "2) Frontend bootstrap"
cd "$FRONT_DIR"
./scripts/bootstrap-prod.sh

echo "3) Smoke test public"
cd "$BACK_DIR"
npm run smoke:prod

echo "OK: déploiement full stack terminé."
