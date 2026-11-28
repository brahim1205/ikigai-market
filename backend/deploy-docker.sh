#!/bin/bash
# Script de déploiement Docker pour IKIGAI Market VPS

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "========================================="
echo "   DEPLOIEMENT DOCKER - IKIGAI MARKET"
echo "========================================="

# couleurs
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# ============================================
# ETAPE 1: Mettre à jour le code depuis GitHub
# ============================================
echo -e "${YELLOW}1) Mise à jour du code depuis GitHub...${NC}"

# Mettre à jour le backend
cd /var/www/IKIGA-Market-BACKEND
git pull origin main
npm run build

# Mettre à jour le frontend
cd /var/www/ikigaifrontend
git pull origin main
npm run build

# ============================================
# ETAPE 2: Copier les fichiers Docker
# ============================================
echo -e "${YELLOW}2) Configuration des fichiers Docker...${NC}"

# Copier les fichiers de config Docker
cp "$SCRIPT_DIR/docker-compose.vps.yml" /var/www/
cp "$SCRIPT_DIR/nginx.vps.conf" /var/www/
cp "$SCRIPT_DIR/docker-compose.vps.env.example" /var/www/.env.example

# Créer le dossier SSL
mkdir -p /var/www/ssl

# Copier les certificats SSL existants
if [ -d "/etc/letsencrypt/live/ikigaimarketsn.com" ]; then
    cp /etc/letsencrypt/live/ikigaimarketsn.com/fullchain.pem /var/www/ssl/
    cp /etc/letsencrypt/live/ikigaimarketsn.com/privkey.pem /var/www/ssl/
    echo -e "${GREEN}✓ Certificats SSL copiés${NC}"
else
    echo -e "${RED}✗ Certificats SSL non trouvés!${NC}"
    echo "Veuillez configurer SSL manuellement ou avec Certbot"
fi

# ============================================
# ETAPE 3: Configurer le fichier .env
# ============================================
echo -e "${YELLOW}3) Configuration des variables d'environnement...${NC}"

if [ ! -f /var/www/.env ]; then
    echo "Créez le fichier .env avec vos valeurs:"
    echo "  cp /var/www/.env.example /var/www/.env"
    echo "  nano /var/www/.env"
    exit 1
fi

# ============================================
# ETAPE 4: Arrêter les services PM2 existants
# ============================================
echo -e "${YELLOW}4) Arrêt des services PM2...${NC}"
pm2 stop all || true
pm2 delete all || true

# ============================================
# ETAPE 5: Lancer Docker Compose
# ============================================
echo -e "${YELLOW}5) Lancement des containers Docker...${NC}"

cd /var/www
docker-compose -f docker-compose.vps.yml down || true
docker-compose -f docker-compose.vps.yml build --no-cache
docker-compose -f docker-compose.vps.yml up -d

# ============================================
# ETAPE 6: Vérification
# ============================================
echo -e "${YELLOW}6) Vérification des services...${NC}"
sleep 10

docker-compose -f docker-compose.vps.yml ps

# Test de l'API
echo -e "${YELLOW}Test de l'API...${NC}"
curl -I http://localhost:3000/health || echo -e "${RED}API non joignable${NC}"

echo -e "${GREEN}========================================="
echo "   DEPLOIEMENT TERMINE!"
echo "========================================="
echo ""
echo "Services disponibles:"
echo "  - Frontend: https://ikigaimarketsn.com"
echo "  - API: https://ikigaimarketsn.com/api"
echo ""
echo "Commandes utiles:"
echo "  docker-compose -f docker-compose.vps.yml logs -f"
echo "  docker-compose -f docker-compose.vps.yml restart"
echo "  docker-compose -f docker-compose.vps.yml down"
