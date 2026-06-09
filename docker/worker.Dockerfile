FROM node:20-alpine AS deps
RUN corepack enable
WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* .npmrc ./
COPY apps/worker/package.json ./apps/worker/
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/prisma/package.json ./packages/prisma/
COPY packages/shared/package.json ./packages/shared/

RUN pnpm install --frozen-lockfile=false

FROM node:20-alpine AS build
RUN corepack enable
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm --filter @doc-desk/prisma generate
RUN pnpm --filter @doc-desk/worker build

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

# Dependências do Chromium (puppeteer)
RUN apk add --no-cache \
    chromium nss freetype harfbuzz ca-certificates ttf-freefont

ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser

COPY --from=build /app/apps/worker/dist ./dist
COPY --from=build /app/apps/worker/package.json ./
COPY --from=build /app/packages ./packages
COPY --from=build /app/node_modules ./node_modules

CMD ["node", "dist/index.js"]
