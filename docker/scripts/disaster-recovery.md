# TypingMaster AI — Disaster Recovery Plan

## 1. Recovery Objectives

| Metric | Target |
|--------|--------|
| **RPO (Recovery Point Objective)** | 1 hour |
| **RTO (Recovery Time Objective)** | 30 minutes |
| **Maximum data loss** | 1 hour of writes |
| **Maximum outage** | 30 minutes |

## 2. Prerequisites

### 2.1 Infrastructure
- PostgreSQL 15+ client tools (`pg_dump`, `pg_restore`, `psql`) on the recovery host
- AWS CLI v2 configured with appropriate IAM credentials
- Network access to the S3-compatible backup endpoint
- Access to the production Docker Compose / Kubernetes manifests

### 2.2 Credentials Required
- `PG_HOST`, `PG_PORT`, `PG_USER`, `PG_PASSWORD` — database credentials
- `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` — S3 credentials
- Application secrets (JWT secrets, API keys, etc.) from secure vault

### 2.3 Files & Artifacts
- Latest database backup from S3: `s3://typingmaster-ai-backups/database/`
- Application environment file: `.env.production` (stored in vault)
- Docker Compose / Kubernetes manifests (version-controlled)

## 3. Recovery Steps

### 3.1 Assess the Situation

```bash
# Check the scope of the failure
kubectl get pods --all-namespaces  # or docker ps
kubectl logs -n production deployment/api --tail=100

# Check database connectivity
psql -h $PG_HOST -U $PG_USER -d $PG_DATABASE -c "SELECT 1"
```

### 3.2 Stop Incoming Traffic

```bash
# Scale down API and worker replicas to prevent data corruption
kubectl scale deployment/api --replicas=0 -n production
kubectl scale deployment/worker --replicas=0 -n production

# For Docker Compose deployments:
# docker-compose -f docker-compose.prod.yml stop api worker
```

### 3.3 Fetch the Latest Backup

```bash
# List available backups
aws s3 ls s3://typingmaster-ai-backups/database/ \
  --endpoint-url $S3_ENDPOINT

# Download the most recent backup
LATEST=$(aws s3 ls s3://typingmaster-ai-backups/database/ \
  --endpoint-url $S3_ENDPOINT \
  | sort | tail -1 | awk '{print $4}')

aws s3 cp "s3://typingmaster-ai-backups/database/${LATEST}" \
  /tmp/restore/ \
  --endpoint-url $S3_ENDPOINT
```

### 3.4 Restore the Database

```bash
# Run the restore script
bash docker/scripts/restore-db.sh /tmp/restore/${LATEST}

# Verify restoration
psql -h $PG_HOST -U $PG_USER -d $PG_DATABASE -c "\dt"
psql -h $PG_HOST -U $PG_USER -d $PG_DATABASE -c "SELECT count(*) FROM users;"
```

### 3.5 Restore Application Secrets (if needed)

```bash
# Restore environment file from vault
# Example using 1Password CLI:
# op read "op://Engineering/TypingMaster/notes" > .env.production

# Or using AWS Secrets Manager:
# aws secretsmanager get-secret-value --secret-id typingmaster/prod/env \
#   --query SecretString --output text > .env.production
```

### 3.6 Bring Services Back Online

```bash
# Restore API and worker replicas
kubectl scale deployment/api --replicas=3 -n production
kubectl scale deployment/worker --replicas=2 -n production

# For Docker Compose:
# docker-compose -f docker-compose.prod.yml up -d api worker
```

### 3.7 Verify Application Health

```bash
# Health check endpoints
curl -f http://localhost:4000/health
curl -f http://localhost:4000/api/health/ready

# Check pod status
kubectl get pods -n production

# Check application logs for errors
kubectl logs -n production deployment/api --tail=50
```

## 4. Validation Steps

| Check | Command | Expected Result |
|-------|---------|-----------------|
| Database connectivity | `psql -h $PG_HOST -U $PG_USER -d $PG_DATABASE -c "SELECT 1"` | Returns 1 |
| Table count | `psql -h $PG_HOST -U $PG_USER -d $PG_DATABASE -c "\dt"` | Tables listed |
| User data exists | `psql -h $PG_HOST -U $PG_USER -d $PG_DATABASE -c "SELECT count(*) FROM users;"` | Count > 0 |
| API health | `curl -f http://localhost:4000/health` | HTTP 200 |
| API readiness | `curl -f http://localhost:4000/api/health/ready` | HTTP 200 |
| WebSocket | Test typing session creation | Session created |

## 5. Post-Recovery Tasks

- [ ] Verify all critical data is present (users, typing sessions, achievements)
- [ ] Check monitoring dashboards (Grafana, Sentry) for anomalies
- [ ] Notify users of recovery (if outage occurred)
- [ ] Run a fresh backup immediately after recovery
- [ ] Document the incident: root cause, timeline, lessons learned
- [ ] Update this DR plan if gaps were identified

## 6. Backup Retention Policy

| Location | Retention | Description |
|----------|-----------|-------------|
| Local (`/tmp/typingmaster-backups/`) | 7 days | Recent backups for quick restore |
| S3 (`s3://typingmaster-ai-backups/database/`) | 30 days | Off-site backups for DR |
| S3 (monthly snapshot) | 12 months | Long-term archival (manual) |

## 7. Contact Information

| Role | Name | Contact |
|------|------|---------|
| Incident Response Lead | On-call Engineer | ops@typingmaster.ai |
| Database Admin | DBA Team | dba@typingmaster.ai |
| Engineering Lead | Engineering Team | eng@typingmaster.ai |
| Security Lead | Security Team | security@typingmaster.ai |
| VP Engineering | Engineering Management | vp-eng@typingmaster.ai |

## 8. Failure Scenarios

### 8.1 Database Corruption
- **Symptoms**: Query errors, constraint violations, application crashes
- **Action**: Full restore from most recent clean backup

### 8.2 Data Center Outage
- **Symptoms**: Complete service unavailability
- **Action**: Deploy to secondary region using cross-region backup copy

### 8.3 Accidental Data Deletion
- **Symptoms**: Missing records, user reports
- **Action**: Point-in-time recovery (if available) or restore from pre-deletion backup

### 8.4 Backup Failure
- **Symptoms**: Missing or corrupted backup files
- **Action**: Alert on-call engineer immediately; investigate root cause before next backup window

---

*Last updated: $(date +%Y-%m-%d)*
