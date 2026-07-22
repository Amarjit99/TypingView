#!/usr/bin/env bash
set -euo pipefail

# ============================================================
# TypingMaster AI — PostgreSQL Database Backup Script
# Dumps all databases, compresses, uploads to S3-compatible
# storage, and manages local/S3 retention policies.
# ============================================================

readonly SCRIPT_NAME=$(basename "$0")
readonly LOG_FILE="/var/log/backup.log"
readonly TIMESTAMP=$(date +%Y%m%d_%H%M%S)
readonly BACKUP_DIR="/tmp/typingmaster-backups"
readonly LOCAL_RETENTION_DAYS=7
readonly S3_RETENTION_DAYS=30

# Source environment (DB credentials, S3 config)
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

S3_ENDPOINT="${S3_ENDPOINT:-}"
S3_BUCKET="${S3_BUCKET:-typingmaster-ai-backups}"
S3_REGION="${S3_REGION:-us-east-1}"
S3_PREFIX="${S3_PREFIX:-database}"

# --- Logging ---
log() {
  local level="$1"
  shift
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] [${SCRIPT_NAME}] ${level}: $*" | tee -a "$LOG_FILE"
}

info()  { log "INFO" "$*"; }
warn()  { log "WARN" "$*"; }
error() { log "ERROR" "$*"; }

# --- Pre-flight checks ---
check_prerequisites() {
  if ! command -v pg_dump &>/dev/null; then
    error "pg_dump is not installed. Please install postgresql-client."
    exit 1
  fi

  if ! command -v aws &>/dev/null; then
    error "AWS CLI is not installed. Please install awscli."
    exit 2
  fi

  if [ ! -d "$BACKUP_DIR" ]; then
    mkdir -p "$BACKUP_DIR"
    info "Created backup directory: ${BACKUP_DIR}"
  fi
}

# --- Perform backup ---
run_backup() {
  local filename="typingmaster_${PG_DATABASE}_${TIMESTAMP}.sql.gz"
  local filepath="${BACKUP_DIR}/${filename}"

  info "Starting backup of database: ${PG_DATABASE}"

  export PGPASSWORD="${PG_PASSWORD}"

  pg_dump \
    --host="${PG_HOST}" \
    --port="${PG_PORT}" \
    --username="${PG_USER}" \
    --dbname="${PG_DATABASE}" \
    --format=custom \
    --compress=9 \
    --verbose \
    --file="${filepath}" 2>>"$LOG_FILE"

  local exit_code=$?
  unset PGPASSWORD

  if [ $exit_code -ne 0 ]; then
    error "pg_dump failed with exit code ${exit_code}"
    return $exit_code
  fi

  local file_size
  file_size=$(du -h "${filepath}" | cut -f1)
  info "Backup completed successfully: ${filename} (${file_size})"

  echo "${filepath}"
}

# --- Upload to S3 ---
upload_to_s3() {
  local filepath="$1"
  local filename
  filename=$(basename "$filepath")

  if [ -z "${S3_ENDPOINT}" ]; then
    warn "S3_ENDPOINT not set — skipping S3 upload"
    return 0
  fi

  local s3_key="${S3_PREFIX}/${filename}"
  info "Uploading ${filename} to s3://${S3_BUCKET}/${s3_key}"

  aws s3 cp \
    "${filepath}" \
    "s3://${S3_BUCKET}/${s3_key}" \
    --endpoint-url="${S3_ENDPOINT}" \
    --region="${S3_REGION}" 2>>"$LOG_FILE"

  local exit_code=$?
  if [ $exit_code -ne 0 ]; then
    error "S3 upload failed with exit code ${exit_code}"
    return $exit_code
  fi

  info "S3 upload completed: ${s3_key}"
}

# --- Cleanup old backups ---
cleanup_local() {
  info "Cleaning up local backups older than ${LOCAL_RETENTION_DAYS} days"

  find "${BACKUP_DIR}" \
    -name "typingmaster_${PG_DATABASE}_*.sql.gz" \
    -type f \
    -mtime "+${LOCAL_RETENTION_DAYS}" \
    -delete 2>>"$LOG_FILE"

  info "Local cleanup completed"
}

cleanup_s3() {
  if [ -z "${S3_ENDPOINT}" ]; then
    return 0
  fi

  info "Cleaning up S3 backups older than ${S3_RETENTION_DAYS} days"

  local cutoff_date
  cutoff_date=$(date -d "${S3_RETENTION_DAYS} days ago" +%Y-%m-%d)

  aws s3 ls "s3://${S3_BUCKET}/${S3_PREFIX}/" \
    --endpoint-url="${S3_ENDPOINT}" \
    --region="${S3_REGION}" 2>>"$LOG_FILE" | \
  while read -r line; do
    local file_date
    file_date=$(echo "$line" | awk '{print $1}')
    local file_name
    file_name=$(echo "$line" | awk '{print $4}')

    if [[ "$file_date" < "$cutoff_date" ]] && [[ -n "$file_name" ]]; then
      aws s3 rm "s3://${S3_BUCKET}/${S3_PREFIX}/${file_name}" \
        --endpoint-url="${S3_ENDPOINT}" \
        --region="${S3_REGION}" >>"$LOG_FILE" 2>&1
      info "Deleted old S3 backup: ${file_name}"
    fi
  done

  info "S3 cleanup completed"
}

# --- Main ---
main() {
  info "===== Backup process started ====="

  check_prerequisites

  local backup_path
  backup_path=$(run_backup)
  local backup_exit=$?

  if [ $backup_exit -ne 0 ]; then
    error "Backup process failed"
    exit $backup_exit
  fi

  upload_to_s3 "${backup_path}" || true
  cleanup_local
  cleanup_s3

  info "===== Backup process completed successfully ====="
}

main "$@"
