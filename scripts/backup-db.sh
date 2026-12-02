#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="/home/azureuser/db-backups"
RETENTION_DAYS=14
STAMP="$(date +%F_%H%M%S)"
OUT_FILE="${BACKUP_DIR}/marketplace_all_${STAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"

docker exec marketplace-postgres pg_dumpall -U postgres | gzip > "${OUT_FILE}"

# Prune backups older than RETENTION_DAYS
find "${BACKUP_DIR}" -name "marketplace_all_*.sql.gz" -type f -mtime +${RETENTION_DAYS} -delete

echo "[$(date -Iseconds)] Backup saved: ${OUT_FILE} ($(du -h "${OUT_FILE}" | cut -f1))"
