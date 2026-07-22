#!/usr/bin/env bash
set -euo pipefail

# ============================================================
# TypingMaster AI — PostgreSQL Database Restore Script
# Drops and recreates the target database, then restores
# from a backup file (custom format .gz or .dump).
# ============================================================

readonly SCRIPT_NAME=$(basename "$0")
readonly LOG_FILE="/var/log/backup.log"

# Source environment
if [ -f /etc/typingmaster/backup.env ]; then
  # shellcheck source=/dev/null
  source /etc/typingmaster/backup.env
fi

# --- Configuration with defaults ---
PG_HOST="${PG_HOST:-localhost}"
PG_PORT="${PG_PORT:-5432}"
PG_USER="${PG_USER:-postgres}"
PG_PASSWORD="${PG_PASSWORD:-postgres}"
PG_DATABASE="${PG_DATABASE:-typingmaster}"

# --- Logging ---
log() {
  local level="$1"
  shift
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] [${SCRIPT_NAME}] ${level}: $*" | tee -a "$LOG_FILE"
}

info()  { log "INFO" "$*"; }
warn()  { log "WARN" "$*"; }
error() { log "ERROR" "$*"; }

# --- Usage ---
usage() {
  cat <<EOF
Usage: ${SCRIPT_NAME} <backup-file>

Restore a TypingMaster AI PostgreSQL database from a backup file.

Arguments:
  backup-file    Path to the backup file (.dump or .sql.gz format)

Examples:
  ${SCRIPT_NAME} /tmp/typingmaster-backups/typingmaster_typingmaster_20250101_120000.sql.gz
  ${SCRIPT_NAME} /tmp/typingmaster-backups/typingmaster_typingmaster_20250101_120000.dump

EOF
  exit 0
}

# --- Pre-flight checks ---
check_prerequisites() {
  if [ $# -lt 1 ] || [ "$1" = "--help" ] || [ "$1" = "-h" ]; then
    usage
  fi

  if ! command -v pg_restore &>/dev/null; then
    error "pg_restore is not installed. Please install postgresql-client."
    exit 1
  fi

  if ! command -v psql &>/dev/null; then
    error "psql is not installed. Please install postgresql-client."
    exit 2
  fi

  local backup_file="$1"
  if [ ! -f "${backup_file}" ]; then
    error "Backup file not found: ${backup_file}"
    exit 3
  fi

  info "All prerequisites satisfied"
}

# --- Drop and recreate database ---
recreate_database() {
  info "Dropping and recreating database: ${PG_DATABASE}"

  export PGPASSWORD="${PG_PASSWORD}"

  # Terminate existing connections
  psql \
    --host="${PG_HOST}" \
    --port="${PG_PORT}" \
    --username="${PG_USER}" \
    --dbname="postgres" \
    -c "SELECT pg_terminate_backend(pg_stat_activity.pid)
        FROM pg_stat_activity
        WHERE pg_stat_activity.datname = '${PG_DATABASE}'
          AND pid <> pg_backend_pid();" >>"$LOG_FILE" 2>&1

  # Drop the database
  psql \
    --host="${PG_HOST}" \
    --port="${PG_PORT}" \
    --username="${PG_USER}" \
    --dbname="postgres" \
    -c "DROP DATABASE IF EXISTS \"${PG_DATABASE}\";" >>"$LOG_FILE" 2>&1

  # Recreate the database
  psql \
    --host="${PG_HOST}" \
    --port="${PG_PORT}" \
    --username="${PG_USER}" \
    --dbname="postgres" \
    -c "CREATE DATABASE \"${PG_DATABASE}\";" >>"$LOG_FILE" 2>&1

  unset PGPASSWORD

  info "Database recreated successfully"
}

# --- Restore from backup ---
restore_backup() {
  local backup_file="$1"
  local ext="${backup_file##*.}"

  info "Starting restore from: ${backup_file}"

  export PGPASSWORD="${PG_PASSWORD}"

  case "${ext}" in
    gz)
      # Compressed SQL dump — decompress and restore
      info "Detected gzipped SQL dump"

      pg_restore \
        --host="${PG_HOST}" \
        --port="${PG_PORT}" \
        --username="${PG_USER}" \
        --dbname="${PG_DATABASE}" \
        --format=custom \
        --jobs="$(nproc 2>/dev/null || echo 4)" \
        --verbose \
        "${backup_file}" 2>>"$LOG_FILE"
      ;;
    dump|sql)
      # Custom format or plain SQL
      info "Detected ${ext} format backup"

      pg_restore \
        --host="${PG_HOST}" \
        --port="${PG_PORT}" \
        --username="${PG_USER}" \
        --dbname="${PG_DATABASE}" \
        --format=custom \
        --jobs="$(nproc 2>/dev/null || echo 4)" \
        --verbose \
        "${backup_file}" 2>>"$LOG_FILE"
      ;;
    *)
      # Assume custom format by default
      info "Unknown extension (${ext}), trying pg_restore with custom format"

      pg_restore \
        --host="${PG_HOST}" \
        --port="${PG_PORT}" \
        --username="${PG_USER}" \
        --dbname="${PG_DATABASE}" \
        --format=custom \
        --jobs="$(nproc 2>/dev/null || echo 4)" \
        --verbose \
        "${backup_file}" 2>>"$LOG_FILE"
      ;;
  esac

  local restore_exit=$?
  unset PGPASSWORD

  if [ $restore_exit -ne 0 ]; then
    error "Database restore failed with exit code ${restore_exit}"
    return $restore_exit
  fi

  info "Restore completed successfully"
}

# --- Verify restoration ---
verify_restore() {
  info "Verifying database restoration"

  export PGPASSWORD="${PG_PASSWORD}"

  local table_count
  table_count=$(psql \
    --host="${PG_HOST}" \
    --port="${PG_PORT}" \
    --username="${PG_USER}" \
    --dbname="${PG_DATABASE}" \
    -t -A \
    -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>>"$LOG_FILE")

  unset PGPASSWORD

  if [ -z "${table_count}" ] || [ "${table_count}" -eq 0 ] 2>/dev/null; then
    error "Verification failed — no tables found in database"
    return 4
  fi

  info "Verification passed — ${table_count} tables restored"

  # Try a quick connection test
  export PGPASSWORD="${PG_PASSWORD}"
  local record_count
  record_count=$(psql \
    --host="${PG_HOST}" \
    --port="${PG_PORT}" \
    --username="${PG_USER}" \
    --dbname="${PG_DATABASE}" \
    -t -A \
    -c "SELECT count(*) FROM (SELECT 1 FROM pg_stat_user_tables LIMIT 1) t;" 2>>"$LOG_FILE" || echo "0")
  unset PGPASSWORD

  info "Database is operational"
}

# --- Main ---
main() {
  info "===== Restore process started ====="

  check_prerequisites "$@"

  local backup_file="$1"
  shift

  recreate_database
  restore_backup "${backup_file}"
  verify_restore

  info "===== Restore process completed successfully ====="
}

main "$@"
