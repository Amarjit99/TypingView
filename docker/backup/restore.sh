#!/bin/bash
set -e

if [ -z "$1" ]; then
  echo "Usage: $0 <backup_file>"
  echo "Backups available:"
  ls -1 /backups/*.tar.gz /backups/*.tar.gz.enc 2>/dev/null
  exit 1
fi

BACKUP_FILE="$1"
BACKUP_DIR="/backups"
DB_NAME="${DB_NAME:-typequest}"
DB_USER="${DB_USER:-typequest}"

if [[ "$BACKUP_FILE" == *.enc ]]; then
  echo "Decrypting..."
  openssl enc -d -aes-256-cbc -in "$BACKUP_FILE" -out "${BACKUP_FILE%.enc}" -pass pass:"$BACKUP_ENCRYPTION_KEY"
  BACKUP_FILE="${BACKUP_FILE%.enc}"
fi

TEMP_DIR=$(mktemp -d)
tar xzf "$BACKUP_FILE" -C "$TEMP_DIR"

echo "Restoring database '$DB_NAME'..."
echo "WARNING: This will DROP all existing data!"
read -p "Continue? (y/N) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  exit 1
fi

psql -h postgres -U "$DB_USER" -d postgres -c "DROP DATABASE IF EXISTS $DB_NAME;"
psql -h postgres -U "$DB_USER" -d postgres -c "CREATE DATABASE $DB_NAME;"

BACKUP_FILE=$(ls "$TEMP_DIR"/*/full.backup)
pg_restore -h postgres -U "$DB_USER" -d "$DB_NAME" -c "$BACKUP_FILE"

rm -rf "$TEMP_DIR"
echo "Restore completed successfully!"
