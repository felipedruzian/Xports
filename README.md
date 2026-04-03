# Xport

Self-hosted bookmarks organizer for X/Twitter. The app runs locally on your LAN, stores data in Postgres, and can categorize bookmarks with either OpenAI or Ollama.

## What This Version Includes

- Browser-console collector for X/Twitter bookmarks
- Multi-profile organization: each imported account gets its own profile inside Xport
- Local import, browse, edit, categorize and export flows
- Media download proxy for images, GIFs and videos already captured in bookmark metadata
- Open access on the LAN: no login or password screen
- AI categorization with a provider selector in the UI

This refactor intentionally focuses on bookmarks only. The old profile-tweets flow was removed from the active app.

## How Profiles Work

- Each browser on your network can use a different active profile.
- The collector script now exports a `profile` object together with `bookmarks`.
- When you import that JSON, Xport creates or updates the corresponding profile automatically.
- Old JSON files without `profile` metadata can still be imported into the profile currently selected in the UI.

## Quick Start With Docker Compose

1. Copy `.env.example` to `.env`.
2. Set the Postgres credentials in `.env`.
3. If you want OpenAI categorization, set `OPENAI_API_KEY`.
4. If you want Ollama categorization from the Docker container, keep `OLLAMA_BASE_URL=http://host.docker.internal:11434/v1` and make sure Ollama is running on the host.
5. Start the stack:

```bash
docker compose up --build -d
```

The app will be available at `http://<your-host>:3000` unless you changed `APP_PORT`.

## Local Development

1. Copy `.env.example` to `.env`.
2. Point `DATABASE_URL` to your local Postgres instance.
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
```

## Notes

- The app is intentionally open on the LAN. Profile separation is organizational, not a strong security boundary.
- In production, access it through the same host/port the backend serves.
- AI provider/model selection happens in the bookmarks page when running auto-categorization.
