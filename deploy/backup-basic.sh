#!/usr/bin/env bash
# ============================================================
#  BASIC - backup diario do banco (mysqldump + gzip)
#  Instale em /usr/local/sbin/basic-backup.sh (chmod 750) e use com
#  basic-backup.service + basic-backup.timer (executados como root).
#  Variaveis opcionais: BACKUP_DIR, KEEP_DAYS, DB_NAME.
# ============================================================
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/var/backups/basic}"
KEEP_DAYS="${KEEP_DAYS:-30}"
DB_NAME="${DB_NAME:-basic_bot}"

umask 077
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

stamp="$(date +%F_%H%M%S)"
file="$BACKUP_DIR/${DB_NAME}_${stamp}.sql.gz"

mysqldump --single-transaction --quick --routines --events "$DB_NAME" | gzip -9 > "$file"

# Remove backups mais antigos que KEEP_DAYS
find "$BACKUP_DIR" -maxdepth 1 -type f -name "${DB_NAME}_*.sql.gz" -mtime +"$KEEP_DAYS" -delete

echo "Backup criado: $file"
