#!/bin/bash

# Database backup script for IKIGA Market
# Usage: ./scripts/backup.sh [database_name] [backup_dir]

set -e

# Default values
DB_NAME=${1:-"ikigai_market"}
BACKUP_DIR=${2:-"./backups"}
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sql"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

echo -e "${YELLOW}Starting database backup...${NC}"
echo "Database: $DB_NAME"
echo "Backup file: $BACKUP_FILE"

# Perform the backup
if docker-compose exec -T db pg_dump -U user -d "$DB_NAME" > "$BACKUP_FILE" 2>/dev/null; then
    echo -e "${GREEN}✅ Backup completed successfully!${NC}"
    echo "File: $BACKUP_FILE"
    echo "Size: $(du -h "$BACKUP_FILE" | cut -f1)"

    # Compress the backup
    gzip "$BACKUP_FILE"
    echo -e "${GREEN}✅ Backup compressed!${NC}"
    echo "Compressed file: ${BACKUP_FILE}.gz"

    # Clean up old backups (keep last 7 days)
    echo -e "${YELLOW}Cleaning up old backups...${NC}"
    find "$BACKUP_DIR" -name "*.sql.gz" -mtime +7 -delete
    echo -e "${GREEN}✅ Old backups cleaned up!${NC}"

else
    echo -e "${RED}❌ Backup failed!${NC}"
    rm -f "$BACKUP_FILE"
    exit 1
fi

echo -e "${GREEN}🎉 Backup process completed!${NC}"