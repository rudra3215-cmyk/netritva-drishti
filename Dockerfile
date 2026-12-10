# Netritva Drishti: one image for Railway or any Docker host.
# Needs a Postgres database in DATABASE_URL. Runs in demo mode with zero keys.
FROM node:22-bookworm-slim

# Chromium for the brief PDF export. Fonts so Hindi prints properly.
RUN apt-get update \
  && apt-get install -y --no-install-recommends chromium fonts-noto-core ca-certificates \
  && rm -rf /var/lib/apt/lists/*

ENV PW_CHROMIUM_PATH=/usr/bin/chromium \
    NEXT_TELEMETRY_DISABLED=1 \
    DEMO_MODE=true

WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

ENV NODE_ENV=production
EXPOSE 3000
# Apply migrations, load sample data on first boot, then serve on Railway's PORT.
CMD ["sh", "-c", "pnpm -s db:migrate && pnpm exec tsx scripts/seed-if-empty.ts && pnpm exec next start -H 0.0.0.0 -p ${PORT:-3000}"]
