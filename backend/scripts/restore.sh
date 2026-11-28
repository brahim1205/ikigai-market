#!/bin/bash

# Database restore script for IKIGA Market
# Usage: ./scripts/restore.sh <backup_file.sql.gz> [database_name]

set -e

# Check arguments
if [ $# -lt 1 ]; then
    echo "Usage: $0 <backup_file.sql.gz> [database_name]"
    echo "Example: $0 ./backups/ikigai_market_20231201_120000.sql.gz"
    exit 1
fi

BACKUP_FILE=$1
DB_NAME=${2:-"ikigai_market"}

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if backup file exists
if [ ! -f "$BACKUP_FILE" ]; then
    echo -e "${RED}❌ Backup file not found: $BACKUP_FILE${NC}"
    exit 1
fi

echo -e "${YELLOW}Starting database restore...${NC}"
echo "Backup file: $BACKUP_FILE"
echo "Database: $DB_NAME"

# Confirm restoration
echo -e "${RED}⚠️  WARNING: This will overwrite the current database!${NC}"
read -p "Are you sure you want to continue? (yes/no): " -r
if [[ ! $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
    echo "Restore cancelled."
    exit 0
fi

# Decompress and restore
echo -e "${YELLOW}Decompressing backup...${NC}"
gunzip -c "$BACKUP_FILE" | docker-compose exec -T db psql -U user -d "$DB_NAME" > /dev/null 2>&1

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Database restored successfully!${NC}"
    echo "From: $BACKUP_FILE"
    echo "To: $DB_NAME"
else
    echo -e "${RED}❌ Restore failed!${NC}"
    exit 1
fi

echo -e "${GREEN}🎉 Restore process completed!${NC}"