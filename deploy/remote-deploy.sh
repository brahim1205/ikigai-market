#!/usr/bin/env bash
# Déploiement d'une release IKIGAÏ Market sur le VPS (exécuté par l'utilisateur `deploy`).
#
#   remote-deploy.sh <release-id> <archive.tgz> [deploy|prepare|activate]
#
# Arborescence :
#   /var/www/ikigai/releases/<id>/{backend,frontend}   une release complète
#   /var/www/ikigai/current -> releases/<id>          release servie (Nginx + PM2)
#   /var/www/ikigai/shared/backend.env                secrets (jamais dans Git)
#   /var/www/ikigai/shared/logs/                      logs persistants du backend
#
# `prepare` installe et migre sans basculer, `activate` bascule et recharge PM2,
# `deploy` (défaut) enchaîne les deux. En cas d'échec du healthcheck, retour automatique
# à la release précédente (les migrations, elles, ne sont pas annulées : elles doivent
# rester compatibles avec la version précédente).
set -euo pipefail

RELEASE_ID="${1:?release id manquant}"
ARCHIVE="${2:-}"
MODE="${3:-deploy}"

APP_ROOT="${IKIGAI_ROOT:-/var/www/ikigai}"
RELEASES="$APP_ROOT/releases"
SHARED="$APP_ROOT/shared"
CURRENT="$APP_ROOT/current"
REL="$RELEASES/$RELEASE_ID"
KEEP_RELEASES=5
HEALTH_URL="http://127.0.0.1:3000/health"

log() { printf '\n==> %s\n' "$*"; }

prepare() {
  [ -f "$SHARED/backend.env" ] || { echo "Fichier $SHARED/backend.env introuvable" >&2; exit 1; }
  [ -n "$ARCHIVE" ] && [ -f "$ARCHIVE" ] || { echo "Archive introuvable : $ARCHIVE" >&2; exit 1; }

  log "Extraction de la release $RELEASE_ID"
  rm -rf "$REL" && mkdir -p "$REL"
  tar -xzf "$ARCHIVE" -C "$REL"
  rm -f "$ARCHIVE"

  cd "$REL/backend"
  ln -sfn "$SHARED/backend.env" .env
  ln -sfn "$SHARED/logs" logs

  local prev
  prev="$(readlink -f "$CURRENT" 2>/dev/null || true)"
  if [ -n "$prev" ] && [ -d "$prev/backend/node_modules" ] && cmp -s "$prev/backend/package-lock.json" package-lock.json; then
    log "Dépendances inchangées : réutilisation de node_modules"
    cp -a "$prev/backend/node_modules" .
  else
    log "Installation des dépendances de production"
    npm ci --omit=dev --no-audit --no-fund
  fi

  log "Génération du client Prisma et migrations"
  npx --no-install prisma generate >/dev/null
  npx --no-install prisma migrate deploy
}

healthy() {
  for _ in $(seq 1 30); do
    curl -fsS --max-time 3 "$HEALTH_URL" >/dev/null 2>&1 && return 0
    sleep 1
  done
  return 1
}

switch_to() {
  ln -sfn "$1" "$APP_ROOT/.current.tmp"
  mv -Tf "$APP_ROOT/.current.tmp" "$CURRENT"
  IKIGAI_APP_DIR="$CURRENT/backend" pm2 startOrReload "$CURRENT/backend/ecosystem.config.cjs" --env production --update-env
}

activate() {
  [ -d "$REL/backend/node_modules" ] || { echo "Release $RELEASE_ID non préparée" >&2; exit 1; }
  local prev
  prev="$(readlink -f "$CURRENT" 2>/dev/null || true)"

  log "Bascule vers $RELEASE_ID"
  switch_to "$REL"

  if ! healthy; then
    echo "Healthcheck en échec après la bascule." >&2
    pm2 logs ikigai-market --nostream --lines 40 >&2 || true
    if [ -n "$prev" ] && [ "$prev" != "$REL" ]; then
      log "Retour à la release précédente : $(basename "$prev")"
      switch_to "$prev"
      healthy || echo "ATTENTION : la release précédente ne répond pas non plus" >&2
    fi
    exit 1
  fi
  pm2 save >/dev/null

  log "Nettoyage des anciennes releases (on garde les $KEEP_RELEASES dernières)"
  ls -1dt "$RELEASES"/*/ | tail -n +$((KEEP_RELEASES + 1)) | while read -r old; do
    [ "$(readlink -f "$old")" = "$(readlink -f "$CURRENT")" ] || rm -rf "$old"
  done

  log "Release $RELEASE_ID en ligne"
}

case "$MODE" in
  prepare) prepare ;;
  activate) activate ;;
  deploy) prepare; activate ;;
  *) echo "Mode inconnu : $MODE" >&2; exit 2 ;;
esac
