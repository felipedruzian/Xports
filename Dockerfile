FROM node:24-bookworm-slim AS base

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
# The root preinstall guard checks npm_config_user_agent to reject npm/yarn.
# Corepack's pnpm shim in this Docker image does not propagate that value into
# lifecycle scripts, so make the intended package manager explicit for builds.
ENV npm_config_user_agent="pnpm/docker"

RUN corepack enable

FROM base AS deps
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json tsconfig.json .npmrc ./
COPY artifacts/api-server/package.json artifacts/api-server/package.json
COPY artifacts/twitter-bookmarks/package.json artifacts/twitter-bookmarks/package.json
COPY lib/api-client-react/package.json lib/api-client-react/package.json
COPY lib/db/package.json lib/db/package.json
COPY lib/shared/package.json lib/shared/package.json
COPY scripts/package.json scripts/package.json

RUN pnpm install --frozen-lockfile

FROM deps AS build
WORKDIR /app
COPY . .
RUN pnpm run build

FROM base AS runtime
WORKDIR /app

ENV NODE_ENV=production

COPY --from=build /app /app

CMD ["sh", "-c", "pnpm run migrate && pnpm run start"]
