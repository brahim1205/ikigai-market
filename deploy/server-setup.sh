#!/usr/bin/env bash
# Préparation (idempotente) du VPS pour le monorepo IKIGAÏ Market. À lancer en root :
#   scp -r deploy root@VPS:/tmp/ikigai-deploy && ssh root@VPS bash /tmp/ikigai-deploy/server-setup.sh
#
# Prérequis : Node 22 + npm, pm2 (global), Nginx, PostgreSQL, certificats Let's Encrypt.
# Les secrets du backend vont dans /var/www/ikigai/shared/backend.env (voir backend/.env.example).
set -euo pipefail

APP_ROOT=/var/www/ikigai
DEPLOY_USER=deploy
HERE="$(cd "$(dirname "$0")" && pwd)"

id "$DEPLOY_USER" >/dev/null 2>&1 || useradd --create-home --shell /bin/bash "$DEPLOY_USER"

install -d -o "$DEPLOY_USER" -g "$DEPLOY_USER" -m 755 "$APP_ROOT" "$APP_ROOT/releases" "$APP_ROOT/shared" "$APP_ROOT/incoming"
install -d -o "$DEPLOY_USER" -g "$DEPLOY_USER" -m 750 "$APP_ROOT/shared/logs"

if [ -f "$APP_ROOT/shared/backend.env" ]; then
  chown "$DEPLOY_USER:$DEPLOY_USER" "$APP_ROOT/shared/backend.env"
  chmod 600 "$APP_ROOT/shared/backend.env"
else
  echo "À FAIRE : créer $APP_ROOT/shared/backend.env (propriétaire $DEPLOY_USER, mode 600)"
fi

# PM2 propre à l'utilisateur deploy, relancé au démarrage (service pm2-deploy)
pm2 startup systemd -u "$DEPLOY_USER" --hp "/home/$DEPLOY_USER" >/dev/null
systemctl enable "pm2-$DEPLOY_USER" >/dev/null

# Sauvegarde quotidienne de la base (03:15), 14 jours conservés
install -m 755 "$HERE/backup-db.sh" /usr/local/bin/ikigai-backup-db
install -d -o "$DEPLOY_USER" -g "$DEPLOY_USER" -m 700 "$APP_ROOT/shared/backups"
( { crontab -u "$DEPLOY_USER" -l 2>/dev/null || true; } | { grep -v ikigai-backup-db || true; }; echo "15 3 * * * /usr/local/bin/ikigai-backup-db >> $APP_ROOT/shared/logs/backup.log 2>&1" ) | crontab -u "$DEPLOY_USER" -

# deploy n'a besoin d'aucun droit sudo : il pilote son propre PM2
rm -f /etc/sudoers.d/ikigai-deploy

# Nginx : uniquement quand une release existe, sinon le site pointerait sur un dossier vide
if [ -e "$APP_ROOT/current/frontend/index.html" ]; then
  for site in ikigaimarketsn.com api.ikigaimarketsn.com; do
    install -m 644 "$HERE/nginx/$site.conf" "/etc/nginx/sites-available/$site"
    ln -sfn "/etc/nginx/sites-available/$site" "/etc/nginx/sites-enabled/$site"
  done
  nginx -t
  systemctl reload nginx
  echo "Serveur prêt."
else
  echo "Aucune release encore : lancez un premier déploiement puis relancez ce script pour Nginx."
fi
