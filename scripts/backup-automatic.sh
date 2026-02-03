#!/bin/bash

# ==============================================
# Script de Backup Automatique pour IKIGAÏ Market
# ==============================================

# Charger les variables d'environnement
set -a
source /home/cherif/Bureau/Bakary/IKIGA-Market-BACKEND/.env
set +a

# Configuration
BACKUP_DIR="/home/cherif/Bureau/Bakary/IKIGA-Market-BACKEND/backups"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="ikigai_market_${DATE}.sql.gz"
RETENTION_DAYS=30
S3_BUCKET=""  # Optionnel: URL S3 ou chemin local pour stockage cloud

# Couleurs pour l'output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Création du répertoire de backup s'il n'existe pas
mkdir -p "$BACKUP_DIR"

log_info "Démarrage du backup IKIGAÏ Market - $DATE"

# Vérification des variables d'environnement
if [ -z "$DATABASE_URL" ]; then
    log_error "DATABASE_URL n'est pas définie!"
    exit 1
fi

log_info "Utilisation de la connexion: $DATABASE_URL"

# Création du backup avec pg_dump en utilisant la connexion complète
log_info "Création du backup de la base de données..."
BACKUP_PATH="$BACKUP_DIR/$BACKUP_FILE"

# Utiliser pg_dump avec la variable d'environnement DATABASE_URL
if pg_dump "$DATABASE_URL" | gzip > "$BACKUP_PATH" 2>&1; then
    log_info "Backup créé avec succès: $BACKUP_PATH"
else
    log_error "Échec de la création du backup!"
    exit 1
fi

# Calcul de la taille du backup
BACKUP_SIZE=$(du -h "$BACKUP_PATH" | cut -f1)
log_info "Taille du backup: $BACKUP_SIZE"

# Upload vers le cloud (optionnel)
if [ -n "$S3_BUCKET" ]; then
    log_info "Upload vers le cloud..."
    if command -v aws &> /dev/null; then
        aws s3 cp "$BACKUP_PATH" "$S3_BUCKET/"
        log_info "Upload S3 terminé"
    elif command -v rclone &> /dev/null; then
        rclone copy "$BACKUP_PATH" "$S3_BUCKET"
        log_info "Upload rclone terminé"
    else
        log_warn "aws-cli ou rclone non installé, skipping cloud upload"
    fi
fi

# Nettoyage des anciens backups
log_info "Nettoyage des backups de plus de $RETENTION_DAYS jours..."
find "$BACKUP_DIR" -name "ikigai_market_*.sql.gz" -mtime +$RETENTION_DAYS -delete

# Nombre de backups conservés
BACKUP_COUNT=$(find "$BACKUP_DIR" -name "ikigai_market_*.sql.gz" | wc -l)
log_info "Nombre de backups conservés: $BACKUP_COUNT"

# Création du lien symbolique vers le dernier backup
ln -sf "$BACKUP_PATH" "$BACKUP_DIR/latest.sql.gz"

# Vérification de l'intégrité du backup
log_info "Vérification de l'intégrité du backup..."
if gzip -t "$BACKUP_PATH" 2>/dev/null; then
    log_info "Intégrité du backup vérifiée"
else
    log_error "Le backup semble corrompu!"
    rm "$BACKUP_PATH"
    exit 1
fi

# Envoyer une notification (optionnel)
if [ -n "$WEBHOOK_URL" ]; then
    curl -X POST "$WEBHOOK_URL" \
        -H "Content-Type: application/json" \
        -d "{\"status\": \"success\", \"file\": \"$BACKUP_FILE\", \"size\": \"$BACKUP_SIZE\", \"backups_count\": $BACKUP_COUNT}" \
        2>/dev/null || true
fi

log_info "=== Backup terminé avec succès ==="
echo ""
echo "Résumé:"
echo "  - Fichier: $BACKUP_FILE"
echo "  - Taille: $BACKUP_SIZE"
echo "  - Emplacement: $BACKUP_PATH"
echo "  - Backups conservés: $BACKUP_COUNT"
echo ""

exit 0
