# AgriVision AI — project structure

This repository is organized into three application layers:

- `frontend/` — Expo Router screens, UI components, hooks, state, theme, localization, and frontend utilities.
- `backend/` — Supabase Edge Functions and server-side handlers.
- `database/` — Supabase configuration, SQL migrations, and seed data.

## Runtime entry points and configuration

Expo Router requires the root `app/` directory and the root `package.json` / Expo configuration. These remain at the repository root so existing routes, builds, and deployment commands continue to work.

The `frontend/` directory contains the source modules imported by the root Expo Router app. The `backend/` and `database/` directories are the organized source of truth for Edge Functions and SQL respectively. The legacy `supabase/` paths are retained as compatibility symlinks only where supported by Git; see the directory README files for the intended ownership.