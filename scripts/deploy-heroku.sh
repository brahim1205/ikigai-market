#!/bin/bash

# Script de déploiement Heroku pour IKIGA-Market-BACKEND
# Utilisation: ./scripts/deploy-heroku.sh [nom-app-heroku]

set -e

# Couleurs pour les logs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Fonction de log
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

error() {
    echo -e "${RED}[ERROR] $1${NC}"
}

warn() {
    echo -e "${YELLOW}[WARNING] $1${NC}"
}

# Vérifier si Heroku CLI est installé
if ! command -v heroku &> /dev/null; then
    error "Heroku CLI n'est pas installé. Veuillez l'installer depuis https://devcenter.heroku.com/articles/heroku-cli"
    exit 1
fi

# Vérifier si l'utilisateur est connecté à Heroku
if ! heroku auth:whoami &> /dev/null; then
    error "Vous n'êtes pas connecté à Heroku. Veuillez exécuter 'heroku login'"
    exit 1
fi

# Nom de l'app Heroku (par défaut ou passé en paramètre)
HEROKU_APP_NAME=${1:-"ikiga-market-backend"}

log "Déploiement sur Heroku - App: $HEROKU_APP_NAME"

# Vérifier si l'app existe, sinon la créer
if ! heroku apps:info --app="$HEROKU_APP_NAME" &> /dev/null; then
    log "Création de l'app Heroku: $HEROKU_APP_NAME"
    heroku create "$HEROKU_APP_NAME"
else
    log "L'app Heroku $HEROKU_APP_NAME existe déjà"
fi

# Configurer les variables d'environnement
log "Configuration des variables d'environnement..."

# Variables obligatoires
heroku config:set NODE_ENV=production --app="$HEROKU_APP_NAME"
heroku config:set PORT=3000 --app="$HEROKU_APP_NAME"

# Variables de base de données (à configurer manuellement ou via add-on)
warn "⚠️  Variables de base de données à configurer manuellement:"
warn "   - DATABASE_URL: URL de connexion PostgreSQL"
warn "   - REDIS_URL: URL Redis (optionnel)"
warn "   - JWT_SECRET: Clé secrète JWT"
warn "   - CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET: Config Cloudinary"
warn "   - PAYTECH_API_KEY, PAYTECH_SECRET_KEY: Config PayTech"

# Ajouter PostgreSQL add-on si demandé
read -p "Voulez-vous ajouter PostgreSQL Hobby Dev (gratuit) ? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    log "Ajout de PostgreSQL Hobby Dev..."
    heroku addons:create heroku-postgresql:hobby-dev --app="$HEROKU_APP_NAME"
fi

# Ajouter Redis add-on si demandé
read -p "Voulez-vous ajouter Redis (gratuit) ? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    log "Ajout de Redis..."
    heroku addons:create heroku-redis:hobby-dev --app="$HEROKU_APP_NAME"
fi

# Build et déploiement
log "Build et déploiement de l'application..."
git push heroku main 2>/dev/null || git push heroku master

# Exécuter les migrations Prisma
log "Exécution des migrations de base de données..."
heroku run npx prisma migrate deploy --app="$HEROKU_APP_NAME"

# Exécuter le seeding si demandé
read -p "Voulez-vous exécuter le seeding de la base de données ? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    log "Exécution du seeding..."
    heroku run npm run db:seed --app="$HEROKU_APP_NAME"
fi

# Ouvrir l'app dans le navigateur
log "Ouverture de l'application dans le navigateur..."
heroku open --app="$HEROKU_APP_NAME"

log "✅ Déploiement terminé avec succès !"
log "📱 URL de l'app: https://$HEROKU_APP_NAME.herokuapp.com"
log "📊 Logs: heroku logs --tail --app=$HEROKU_APP_NAME"