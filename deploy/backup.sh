#!/usr/bin/env bash
# Backup harian database + folder uploads. Simpan 14 hari terakhir.
# Pasang di cron (crontab -e):  0 2 * * * bash /var/www/Web_MPM_Unand/deploy/backup.sh
set -euo pipefail

APP_DIR="/var/www/Web_MPM_Unand"
BACKUP_DIR="/var/backups/mpm"
STAMP="$(date +%Y%m%d-%H%M)"

mkdir -p "$BACKUP_DIR"

# Baca kredensial database dari backend/.env
set -a
# shellcheck disable=SC1091
source "$APP_DIR/backend/.env"
set +a

PGPASSWORD="$PGPASSWORD" pg_dump -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -Fc "$PGDATABASE" \
  > "$BACKUP_DIR/db-$STAMP.dump"

tar -czf "$BACKUP_DIR/uploads-$STAMP.tar.gz" -C "$APP_DIR/backend" uploads

find "$BACKUP_DIR" -type f -mtime +14 -delete
echo "Backup selesai: $BACKUP_DIR (*-$STAMP)"
