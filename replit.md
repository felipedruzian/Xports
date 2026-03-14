# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Twitter/X Bookmarks Manager app — import, categorize, and export saved bookmarks from X/Twitter.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS, Recharts, Framer Motion
- **AI**: OpenAI via Replit AI Integrations (auto-categorization)

## Features

- **Dashboard**: Stats overview with charts (total bookmarks, categorized/uncategorized, by category)
- **Bookmarks list**: Search, filter by category, pagination, edit notes/tags/category
- **Import**: Instructions + script to collect bookmarks from twitter.com/bookmarks via browser console, JSON paste/upload area
- **Categories**: Create/edit/delete categories with colors
- **Export**: Export all or filtered bookmarks as JSON or CSV
- **Auto-categorize**: Uses AI (OpenAI gpt-5-mini) to automatically assign categories to bookmarks

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server
│   └── twitter-bookmarks/  # React frontend (Vite)
│       └── public/collector.js  # Browser script to collect bookmarks
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
│       └── src/schema/
│           ├── categories.ts
│           └── bookmarks.ts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## API Routes

- `GET /api/bookmarks` — list with search/filter/pagination
- `POST /api/bookmarks` — import bookmarks (batch)
- `GET /api/bookmarks/export` — export as JSON or CSV
- `POST /api/bookmarks/categorize` — AI auto-categorize
- `GET /api/bookmarks/:id` — get single bookmark
- `PATCH /api/bookmarks/:id` — update category/notes/tags
- `DELETE /api/bookmarks/:id` — delete
- `GET /api/categories` — list categories with counts
- `POST /api/categories` — create category
- `PATCH /api/categories/:id` — update category
- `DELETE /api/categories/:id` — delete category
- `GET /api/stats` — dashboard statistics

## Collector Script

`artifacts/twitter-bookmarks/public/collector.js` — Browser console script users run on twitter.com/bookmarks to collect and export their saved tweets as JSON.

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly`

## Environment Variables

- `DATABASE_URL` — PostgreSQL connection string (auto-provisioned by Replit)
- `AI_INTEGRATIONS_OPENAI_BASE_URL` — OpenAI base URL via Replit AI Integrations
- `AI_INTEGRATIONS_OPENAI_API_KEY` — OpenAI API key via Replit AI Integrations
- `PORT` — assigned by Replit per service
