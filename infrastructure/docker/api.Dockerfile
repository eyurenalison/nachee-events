# Production Dockerfile for @nachee/api (Render Starter $7/mo, 512 MB RAM)
# - Multi-stage build using Bun 1.3.14 for workspace install/build and Node.js 22 LTS runtime.
# - Intentionally excludes FFmpeg (transcoding runs on-demand in Google Cloud Run Jobs).
# - Runs as non-root user and exposes /v1/health/live (zero DB/Redis wakeup).

FROM oven/bun:1.3.14-slim AS builder
WORKDIR /app

COPY package.json bun.lock turbo.json tsconfig.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/worker/package.json apps/worker/package.json
COPY apps/web/package.json apps/web/package.json
COPY apps/courses/package.json apps/courses/package.json
COPY packages/backend/package.json packages/backend/package.json
COPY packages/database/package.json packages/database/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/config/package.json packages/config/package.json
COPY packages/observability/package.json packages/observability/package.json
COPY packages/emails/package.json packages/emails/package.json
COPY packages/utils/package.json packages/utils/package.json
COPY packages/api-client/package.json packages/api-client/package.json
COPY packages/auth-client/package.json packages/auth-client/package.json
COPY packages/ui/package.json packages/ui/package.json
COPY packages/video-player/package.json packages/video-player/package.json

RUN bun install --frozen-lockfile

COPY apps/api apps/api
COPY apps/worker apps/worker
COPY packages/backend packages/backend
COPY packages/database packages/database
COPY packages/contracts packages/contracts
COPY packages/config packages/config
COPY packages/observability packages/observability
COPY packages/emails packages/emails
COPY packages/utils packages/utils

RUN bunx turbo run build --filter=@nachee/api

FROM node:22-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY --from=builder --chown=node:node /app/package.json ./package.json
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/packages ./packages
COPY --from=builder --chown=node:node /app/apps/api/package.json ./apps/api/package.json
COPY --from=builder --chown=node:node /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=builder --chown=node:node /app/apps/api/dist ./apps/api/dist

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/v1/health/live').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "apps/api/dist/main.js"]
