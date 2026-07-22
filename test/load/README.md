# TypeQuest Load Tests

Load testing suite using [k6](https://k6.io/) for the TypeQuest typing platform.

## Prerequisites

- Install [k6](https://grafana.com/docs/k6/latest/get-started/installation/)
- API server running (default: `http://localhost:4000/api/v1`)

## Quick Start

```bash
# Run all scenarios sequentially
pnpm test:all

# Run individual scenarios
pnpm test:auth      # Authentication flow
pnpm test:api       # API endpoint read operations
pnpm test:typing    # Typing result submissions
pnpm test:arena     # Arena match creation and racing
pnpm test:stress    # Full stress test (ramp to 500 users)
```

## Configuration

Set environment variables to override defaults:

| Variable    | Default                        | Description          |
| ----------- | ------------------------------ | -------------------- |
| `BASE_URL`  | `http://localhost:4000/api/v1` | API base URL         |
| `WS_URL`    | `ws://localhost:4000`          | WebSocket URL        |
| `DURATION`  | `30s`                          | Test duration        |
| `VUS`       | `10`                           | Virtual users        |

Example:

```bash
BASE_URL=https://api.typequest.io/api/v1 k6 run scenarios/auth.js
```

## Scenarios

### Auth (`auth.js`)
- POST /auth/register — user registration
- POST /auth/login — user login
- GET /auth/profile — fetch profile
- Threshold: 95% success rate, p95 < 500ms

### API (`api.js`)
- GET /users/:id/profile
- GET /leaderboard/*
- GET /guilds, /shop, /inventory
- GET /achievements, /notifications
- Threshold: 99% success rate, p95 < 200ms

### Typing (`typing.js`)
- POST /typing/results — submit multiple results
- GET /typing/stats, /typing/weak-keys, /typing/results
- Mixed read/write patterns
- AI analysis endpoints
- Threshold: 95% success rate, p95 < 1000ms

### Arena (`arena.js`)
- Match creation
- Match joining
- Race result submission
- Arena stats and leaderboard
- Match history
- Threshold: 90% success rate, p95 < 2000ms

### Stress (`stress.js`)
- Ramp 0 → 100 → 500 users
- Mixed endpoint selection with weighted distribution
- 15% auth, 35% read, 25% write, 15% arena, 10% leaderboard
- Sustained 500 users for 10 minutes
- Threshold: 90% overall, p99 < 5000ms

### Full Suite (`full-suite.js`)
Runs all scenarios sequentially with aggregate thresholds:
- p95 < 3s
- p99 < 8s
- Error rate < 10%

## Writing Custom Tests

```javascript
import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL } from '../config.js';
import { registerAndLogin, authHeaders } from '../helpers.js';

export default function () {
  const { token } = registerAndLogin();
  const headers = authHeaders(token);

  const res = http.get(`${BASE_URL}/leaderboard/global`, headers);
  check(res, { 'leaderboard loads': (r) => r.status === 200 });
}
```

## Reports

Generate HTML reports:

```bash
k6 run --out json=results.json scenarios/auth.js
k6 run --out csv=results.csv scenarios/auth.js
```
