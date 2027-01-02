# PETRUS control-plane production image
# Multi-stage: deps → build → minimal runtime

FROM node:22-alpine AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY apps/control-plane/package.json apps/control-plane/package.json
COPY packages/licensing/package.json packages/licensing/package.json
# Prefer frozen lockfile when present; fall back for first-time builds
RUN if [ -f pnpm-lock.yaml ]; then \
      pnpm install --frozen-lockfile --prod=false; \
    else \
      pnpm install --no-frozen-lockfile --prod=false; \
    fi

FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/control-plane/node_modules ./apps/control-plane/node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @petrus/control-plane build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
RUN addgroup -S petrus && adduser -S petrus -G petrus \
  && mkdir -p /var/petrus/storage /app/license \
  && chown -R petrus:petrus /var/petrus /app/license
# Copy only what is required to run
COPY --from=build --chown=petrus:petrus /app/package.json /app/pnpm-workspace.yaml ./
COPY --from=build --chown=petrus:petrus /app/apps/control-plane/.next ./apps/control-plane/.next
COPY --from=build --chown=petrus:petrus /app/apps/control-plane/package.json ./apps/control-plane/package.json
COPY --from=build --chown=petrus:petrus /app/apps/control-plane/public ./apps/control-plane/public
COPY --from=build --chown=petrus:petrus /app/node_modules ./node_modules
COPY --from=build --chown=petrus:petrus /app/apps/control-plane/node_modules ./apps/control-plane/node_modules
COPY --from=build --chown=petrus:petrus /app/packages ./packages
COPY --from=build --chown=petrus:petrus /app/database/migrations ./database/migrations
COPY --from=build --chown=petrus:petrus /app/apps/control-plane/scripts ./apps/control-plane/scripts
USER petrus
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "apps/control-plane/node_modules/next/dist/bin/next", "start", "--hostname", "0.0.0.0", "--port", "3000"]
