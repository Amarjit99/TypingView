# TypeQuest Monitoring

## Architecture

```
                          +------------------+
                          |   Grafana:3002   |
                          +--------+---------+
                                   |
                          +--------+---------+
                          |  Prometheus:9090  |
                          +--+---+---+---+---+
                             |   |   |   |
                    +--------+   |   |   +--------+
                    |            |   |            |
            +-------+----+  +---+---+---+  +-----+------+
            | NodeExport |  |  API:3001  |  | PostgresEx |
            +------------+  +-----+------+  +------------+
                                  |
                          +-------+-------+
                          | Redis Exporter |
                          +---------------+
```

## Services

| Service | Port | Description |
|---------|------|-------------|
| Prometheus | 9090 | Metrics collection and alerting |
| Grafana | 3002 | Visualization dashboards |
| Node Exporter | 9100 | Host-level metrics |
| Postgres Exporter | 9187 | Database metrics |
| API | 3001 | Application metrics endpoint |

## Custom Metrics

| Metric | Type | Labels |
|--------|------|--------|
| `typequest_typing_sessions_total` | Counter | game_type |
| `typequest_active_users` | Gauge | - |
| `typequest_arena_matches_total` | Counter | mode |
| `typequest_api_requests_total` | Counter | method, path, status |
| `typequest_api_duration_seconds` | Histogram | method, path, status |
| `typequest_ws_connections_active` | Gauge | - |
| `typequest_gold_earned_total` | Counter | source |
| `typequest_games_completed_total` | Counter | game_type |

## Grafana Dashboards

- **TypeQuest Overview** - Main operational dashboard
- Alerts configured for high error rates, response times, memory, and WebSocket drops

## Access

- Grafana: `http://localhost:3002` (admin / ${GRAFANA_ADMIN_PASSWORD})
- Prometheus: `http://localhost:9090`

## Backup System

The backup container runs daily at 3 AM UTC:

- Full database dump (custom format)
- Schema-only dump
- Data-only dump (excluding raw events)
- Optional AES-256 encryption
- Optional S3 upload
- 30-day retention (configurable)

### Manual Restore

```bash
docker exec typequest-backup restore /backups/20250101_030000.tar.gz
```
