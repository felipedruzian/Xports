# Xports

Self-hosted viewer for X/Twitter bookmarks exported by the FieldTheory pipeline. The app runs locally on the LAN, reads the synced FieldTheory bookmark dataset, and keeps local annotations/session data in Postgres.

## What This Version Includes

- Read-only FieldTheory bookmark source from `FT_DATA_DIR`
- Dashboard, bookmark browser, sync status, and JSON/CSV export screens
- Local annotations/tags stored in Postgres
- Open LAN access with lightweight local session tokens
- Media URLs surfaced from the captured bookmark metadata

This refactor intentionally focuses on browsing and exporting bookmarks from the current FieldTheory dataset. The old collector/import/AI categorization/profile-tweets flows are not active in this branch.

## Data Source

- Default host source: `/home/felip/syncthing/ft-bookmarks`
- Default container mount: `/data/ft-bookmarks`
- Required files: `bookmarks.db`, `bookmarks.jsonl`, `bookmarks-meta.json`
- Current smoke target: `FT_OWNER_HANDLE=fieldtheory`

## Quick Start With Docker Compose

1. Copy `.env.example` to `.env`.
2. Set the Postgres credentials and `SESSION_SECRET` in `.env`.
3. Confirm `FT_DATA_DIR_HOST` points to the synced FieldTheory data directory, or keep the default.
4. Start the stack:

```bash
docker compose up --build -d
```

The app will be available at `http://<your-host>:3000` unless you changed `APP_PORT`.

## Local Development

1. Copy `.env.example` to `.env`.
2. Point `DATABASE_URL` to your local Postgres instance and `FT_DATA_DIR` to the FieldTheory data directory.
3. Install dependencies:

```bash
pnpm install
```

4. Run migrations:

```bash
pnpm run migrate
```

5. Start the API and frontend:

```bash
pnpm run dev
```

Frontend dev server defaults to `http://localhost:5173` and proxies `/api` to the backend.

## Useful Commands

```bash
pnpm run typecheck
pnpm run build
pnpm run migrate
pnpm run start
docker compose up --build -d app
docker compose logs --tail=160 app db
```

## Notes

- The app is intentionally open on the LAN; do not expose it directly to the public internet.
- Media files are not mirrored by this app yet. It currently shows captured media URLs from the FieldTheory metadata.
- In production, access it through the same host/port the backend serves, usually `http://<host>:3000`.
