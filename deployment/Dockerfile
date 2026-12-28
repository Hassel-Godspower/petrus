FROM node:22-alpine AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY apps/control-plane/package.json apps/control-plane/package.json
RUN pnpm install --no-frozen-lockfile

FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
COPY --from=deps /app/ ./
COPY . .
RUN pnpm --filter @petrus/control-plane build

FROM node:22-alpine AS runtime
WORKDIR /app
RUN corepack enable
ENV NODE_ENV=production
RUN addgroup -S petrus && adduser -S petrus -G petrus
COPY --from=build --chown=petrus:petrus /app ./
USER petrus
EXPOSE 3000
CMD ["pnpm", "--filter", "@petrus/control-plane", "start"]
