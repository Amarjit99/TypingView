# TypingKing (TypeQuest) — Project Rules & Known Issues

## Known Issues (Found 2026-07-21)

These bugs were identified via a full codebase audit. Fix before shipping to production.

### 🔴 Critical Bugs

1. **Streak never resets** — `typing.service.ts:99` — [FIXED]
   - Checked yesterday's `dailyActivity` to calculate `newStreak` and compared `newStreak` to `longestStreak`.

2. **Password reset uses wrong table** — `auth.service.ts:90`
   - `forgotPassword()` writes reset tokens into the `refreshToken` table — needs its own table or a `type` discriminator

3. **Tournament join duplicate check is wrong** — `multiplayer.service.ts:469` — [FIXED]
   - Scoped duplicate check to active (`WAITING`/`IN_PROGRESS`) tournament matches.

4. **`match_start` gateway never updates DB** — `typing.gateway.ts:242` — [FIXED]
   - Updates match `status = IN_PROGRESS` and `startedAt` timestamp in DB on `match_start`.

5. **`match_end` accepts client-fabricated results** — `typing.gateway.ts:296`
   - No server-side score validation; any connected socket can send fake WPM/rank

6. **Raw password reset token logged** — `auth.service.ts:94`
   - Email sending is NOT implemented — the `logger.log()` is a placeholder that exposes tokens in logs

### 🟠 Security Issues

7. **WebSocket CORS `origin: '*'`** — `typing.gateway.ts:50`, `chat.gateway.ts:68` — [FIXED]
   - Replaced wildcard origin with `config.cors.origins` in both WebSocket gateways.

8. **OAuth tokens in redirect URL** — `auth.controller.ts:93`
   - Access + refresh tokens leaked via query params → browser history, server logs, referrer headers
   - Use short-lived auth codes or a POST-based handoff instead

9. **Weak default JWT secret** — `app.config.ts:9` — [FIXED]
   - Added production guard throwing Error if `JWT_SECRET` is missing in production environment.

### 🟡 Logic Bugs

10. **Average WPM rounding drift** — `typing.service.ts:83`
    - Incremental integer rounding accumulates error over thousands of tests
    - Consider computing from DB aggregation instead of maintaining in user row

11. **Module-level `particles` array** — `apps/web/src/app/page.tsx:6` — [FIXED]
    - Scoped particle creation and animation loop inside canvas `useEffect` to prevent memory leaks in React Strict Mode.

### 🔵 Architecture / Performance

12. **In-memory match state won't scale** — `typing.gateway.ts:56`
    - `matchParticipants` and `userMatchMap` are process-local Maps
    - Must use Socket.IO Redis adapter for multi-pod deployments

13. **N+1 achievement queries per typing result** — `typing.service.ts:421-477`
    - Loops through all achievements, issuing `findUnique` + `upsert` per item inside a transaction
    - Bulk-fetch `userAchievements` once, then batch-upsert

14. **Access tokens in `localStorage`** — `authSlice.ts:22`, `api.ts:12`
    - XSS-accessible; should use `httpOnly` cookies for the refresh token at minimum

### ℹ️ Minor

15. **Inconsistent app name** — config says `TypeQuest`, repo/branding says `TypingKing`, package says `typingmaster-ai`
    - Standardize across `app.config.ts`, `layout.tsx` metadata, `package.json`

---

## Architecture Notes

- **Monorepo**: Turborepo / pnpm workspaces
- **API**: NestJS (`apps/api`) — 29 modules, GraphQL + REST
- **Web**: Next.js 14 app router (`apps/web`)
- **DB**: PostgreSQL via Prisma (`packages/database`)
- **Cache/Queue**: Redis + BullMQ
- **Real-time**: Socket.IO (two gateways: `/typing`, `/chat`)
- **Auth**: JWT (15m access / 7d refresh) + Google + GitHub OAuth
- **State**: Redux Toolkit (web)
