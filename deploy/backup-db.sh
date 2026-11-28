#!/usr/bin/env bash
# Sauvegarde quotidienne de la base de production (cron de l'utilisateur deploy).
# Conserve 14 jours de dumps dans /var/www/ikigai/shared/backups.
set -euo pipefail
APP_ROOT="${IKIGAI_ROOT:-/var/www/ikigai}"
DEST="$APP_ROOT/shared/backups"
mkdir -p "$DEST"
DB_URL="$(grep -E '^DATABASE_URL=' "$APP_ROOT/shared/backend.env" | head -1 | cut -d= -f2- | tr -d "\"'" | sed 's/?.*//')"
FILE="$DEST/ikigai-$(date -u +%Y%m%d-%H%M%S).dump"
pg_dump --no-owner -Fc "$DB_URL" -f "$FILE.tmp" && mv "$FILE.tmp" "$FILE"
chmod 600 "$FILE"
find "$DEST" -name 'ikigai-*.dump' -mtime +14 -delete
