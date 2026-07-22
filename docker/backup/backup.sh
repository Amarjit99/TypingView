#!/bin/bash
set -e

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups"
DB_NAME="${DB_NAME:-typequest}"
DB_USER="${DB_USER:-typequest}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"

mkdir -p "$BACKUP_DIR/$TIMESTAMP"

pg_dump -h postgres -U "$DB_USER" -d "$DB_NAME" -F c -f "$BACKUP_DIR/$TIMESTAMP/full.backup"

pg_dump -h postgres -U "$DB_USER" -d "$DB_NAME" --schema-only -f "$BACKUP_DIR/$TIMESTAMP/schema.sql"

pg_dump -h postgres -U "$DB_USER" -d "$DB_NAME" --data-only \
  --exclude-table-data='typing_session_raw_events' \
  -f "$BACKUP_DIR/$TIMESTAMP/data.sql"

cd "$BACKUP_DIR"
tar czf "$TIMESTAMP.tar.gz" "$TIMESTAMP"
rm -rf "$TIMESTAMP"

if [ -n "$BACKUP_ENCRYPTION_KEY" ]; then
  openssl enc -aes-256-cbc -salt -in "$TIMESTAMP.tar.gz" -out "$TIMESTAMP.tar.gz.enc" -pass pass:"$BACKUP_ENCRYPTION_KEY"
  rm "$TIMESTAMP.tar.gz"
fi

if [ -n "$AWS_S3_BUCKET" ]; then
  aws s3 cp "$TIMESTAMP.tar.gz${BACKUP_ENCRYPTION_KEY:+.enc}" "s3://$AWS_S3_BUCKET/backups/"
fi

find "$BACKUP_DIR" -name "*.tar.gz" -type f -mtime "+$RETENTION_DAYS" -delete
find "$BACKUP_DIR" -name "*.tar.gz.enc" -type f -mtime "+$RETENTION_DAYS" -delete

echo "Backup completed: $TIMESTAMP"
