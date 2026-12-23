# AgriVision AI — Architecture

## Product

Educational plant health assistant for farmers and gardeners.  
Tagline: **Scan. Detect. Protect.**  
Not a laboratory diagnosis or medical/veterinary product.

## Stack

| Layer | Choice |
|-------|--------|
| Mobile | React Native + Expo SDK 58, Expo Router, TypeScript strict |
| State | Zustand (auth/settings/offline), TanStack Query (server data) |
| Backend | Supabase Auth, PostgreSQL, Storage, Edge Functions (Deno) |
| AI | Provider abstraction: OpenAI or Google Gemini (keys only on Edge) |
| Forms / validation | React Hook Form + Zod |
| i18n | i18next (`en`, `te`, `hi`) |
| Secure storage | Expo SecureStore (session), AsyncStorage (prefs/offline queue) |

## App structure

```
app/                 Expo Router screens
src/components/      UI + feature components
src/services/        Supabase, scans, plants, AI invoke, offline
src/store/           Zustand stores
src/schemas/         Zod schemas shared with client validation
src/i18n/            Translations
supabase/migrations  Schema + RLS + storage
supabase/functions   analyze-plant, agricultural-assistant, delete-*
```

## Scan flow (priority path)

1. User captures or picks a photo (`app/scan/capture`, preview).
2. Client validates MIME/size and compresses (`src/services/image.ts`).
3. Image uploads to private bucket `plant-images/{userId}/…`.
4. Client invokes Edge Function `analyze-plant` with JWT.
5. Function downloads image, calls AI provider, validates response schema, upserts `scan_results`.
6. Result screen shows assessment + **educational disclaimer** — no fabricated confidence %.

Demo mode (`EXPO_PUBLIC_DEMO_MODE=true`) returns labeled sample data and never claims real analysis.

## Security model

- Row Level Security on all user-owned tables; diseases readable to authenticated users.
- `scans`, `scan_results`, `usage_limits`, `diseases` are read-only for users; only Edge Functions (service role) write them.
- SECURITY DEFINER SQL helpers are executable only by `service_role` (Supabase grants EXECUTE to `anon`/`authenticated` by default, so each helper revokes it explicitly).
- Private storage; clients use signed URLs / authenticated download. Each user can store about 200 MB of photos (restrictive policy on `storage.objects`).
- Edge Functions verify JWT, check storage path ownership (no traversal), enforce rate limits via `usage_limits`.
- Prompt-injection heuristics + fixed system instructions on Edge; user notes are passed to the model as labeled untrusted input.
- AI failures return coded errors (`docs/edge-functions.md`) and never produce a placeholder result.
- Account deletion removes storage objects via the Storage API, user rows via SQL, then the auth user via the Admin API.
- Never put service-role or AI API keys in the mobile app.

## Offline

Queued scan uploads live in AsyncStorage. `useOfflineSync` replays them when the network returns and a session exists.

## Themes & accessibility

Design tokens in `src/theme` (brand greens). Light/dark via settings. Large tap targets and plain-language copy for field use.
