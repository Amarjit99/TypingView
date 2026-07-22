# Stage 1: Install dependencies
FROM node:20-alpine AS deps
LABEL stage=deps

RUN apk add --no-cache libc6-compat openssl

RUN npm install -g pnpm@11.15.0

WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml .npmrc turbo.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/database/package.json ./packages/database/
COPY packages/types/package.json ./packages/types/
COPY packages/utils/package.json ./packages/utils/
COPY packages/validation/package.json ./packages/validation/
COPY packages/config/package.json ./packages/config/
COPY packages/ui/package.json ./packages/ui/
COPY packages/shared/database ./packages/shared/database
COPY packages/shared/types ./packages/shared/types
COPY packages/shared/utils ./packages/shared/utils
COPY packages/shared/validation ./packages/shared/validation

RUN pnpm install --frozen-lockfile --prefer-offline

# Stage 2: Build all packages and apps
FROM node:20-alpine AS builder
LABEL stage=builder

RUN apk add --no-cache libc6-compat openssl

RUN npm install -g pnpm@11.15.0

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN pnpm db:generate
RUN pnpm build

# Stage 3: Production image
FROM node:20-alpine AS runner
LABEL stage=runner

RUN apk add --no-cache openssl libc6-compat

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 appuser

RUN npm install -g pnpm@11.15.0

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/pnpm-lock.yaml ./
COPY --from=deps /app/package.json ./
COPY --from=deps /app/pnpm-workspace.yaml ./

RUN pnpm deploy --filter=@typingmaster/api --prod ./apps/api
RUN pnpm deploy --filter=@typingmaster/web --prod ./apps/web

COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/web/.next ./apps/web/.next
COPY --from=builder /app/apps/web/public ./apps/web/public
COPY --from=builder /app/apps/web/next.config.ts ./apps/web/
COPY --from=builder /app/apps/web/package.json ./apps/web/
COPY --from=builder /app/packages/database/dist ./packages/database/dist
COPY --from=builder /app/packages/types/dist ./packages/types/dist
COPY --from=builder /app/packages/utils/dist ./packages/utils/dist
COPY --from=builder /app/packages/validation/dist ./packages/validation/dist
COPY --from=builder /app/packages/config ./packages/config
COPY --from=builder /app/node_modules/.pnpm/@prisma+client*/node_modules/.prisma ./node_modules/.prisma

USER appuser

EXPOSE 3000 4000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:4000/api/health || exit 1

CMD ["node", "apps/api/dist/main"]
