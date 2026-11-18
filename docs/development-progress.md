# Development progress checklist

Status legend: **[x] verified by a command that was actually run**, [~] written but only partly verified, [ ] not done.
Last verification: 18 Nov 2026 on Windows (Node 22.23.4, Supabase CLI 3.2.0, Deno 2.9.6 via `npx`).

## Phase 1 — Init

- [x] Expo + TypeScript project
- [x] Core deps (Router, Zustand, TanStack Query, Zod, RHF, i18n, SecureStore)
- [x] Theme + reusable UI components
- [x] AGENTS.md / README / architecture docs
- [x] `npm run lint` clean locally
- [ ] Lint/tests in CI (no CI configured)

## Phase 2 — DB / Backend

- [x] Migrations apply cleanly + seed loads — **on PGlite (Postgres in WASM) with a Supabase shim** (`npm run test:db`, 81 tests)
- [x] RLS: user A cannot read/update/delete/insert user B rows in profiles, plants, scans, scan_results, conversations, chat_messages, reminders, feedback, usage_limits; anon sees nothing (PGlite)
- [x] Private `plant-images` storage policies (folder = user id) (PGlite, `storage.objects` RLS only)
- [x] diseases read-only for users (PGlite)
- [x] `check_and_increment_usage` limit logic (PGlite; concurrency there is serialized, real-race test is in the live suite)
- [x] `src/types/database.ts` columns match the migrated schema (PGlite drift test)
- [~] Same checks against a real `supabase start` stack — written in `tests/integration/rls.test.ts`, **not run: Docker not installed**
- [ ] `supabase gen types typescript --local` (needs Docker)
- [x] Applied to live Supabase project `ebuontkpbbdiulhzkjfi` (`supabase db push --include-seed`): migrations 0000–0004 recorded, 22 diseases seeded, `anon`/`authenticated` have no EXECUTE on the three SECURITY DEFINER helpers (checked with a read-only query)

### Bugs found and fixed by the DB tests (migration `20260101000004_security_hardening.sql`)

1. **Critical:** `delete_user_account`, `delete_scan_cascade`, `check_and_increment_usage` (SECURITY DEFINER) were callable by `anon` and any signed-in user via `/rest/v1/rpc` — any client could delete any account. Supabase grants EXECUTE to `anon`/`authenticated` directly, so `REVOKE … FROM PUBLIC` was not enough.
2. `check_and_increment_usage` failed on every call (`column reference "window_start" is ambiguous`) — every Edge Function would have returned 500.
3. Users could insert/update their own `scans` and `scan_results` (forge AI results). Now server-only.
4. SQL helpers deleted from `storage.objects` directly, which Supabase now blocks; storage removal moved to Edge Functions (Storage API), auth deletion to `auth.admin.deleteUser`.
5. `config.toml`: `auth.email.enable_signup` → `enabled` (CLI deprecation warning).

## Phase 3 — Core mobile

- [x] Splash / routing gate
- [x] Onboarding (3 slides)
- [x] Auth screens (login/register/verify/forgot/reset) + logout/session
- [x] Tabs: Home, My Plants, Scan, History, Profile
- [x] Settings + profile
- [~] “Delete account” button in Settings (confirm dialog → `delete-account`) — typecheck/lint pass; not yet tried on a device

## Phase 4 — AI scanner (priority)

- [x] Camera / gallery capture
- [x] Validate + compress
- [x] Private upload + analyze-plant invoke
- [x] Results + educational disclaimer
- [x] Scan history
- [x] Labeled demo mode
- [x] `analyze-plant` handler logic: JWT, ownership, path traversal, invalid input, rate limit, prompt injection, idempotency, in-progress, AI-key-missing → 503 `AI_PROVIDER_NOT_CONFIGURED` with no fake result (`npm run test:edge`, mocked store)
- [x] AI response parsing with fixtures: healthy, possible issue, blurry/inconclusive, non-plant, multiple conditions, malformed JSON, invalid status + confidence claim, timeout, provider 429/401/500 (`npm run test:edge`, mocked fetch, no keys)
- [x] All Edge Functions type-check under Deno (`npm run typecheck:edge`)
- [~] Edge Functions served locally against real auth/storage — tests written (`npm run test:integration -- --functions`), **not run: Docker not installed**
- [x] All 4 Edge Functions deployed to the live project; `AI_PROVIDER=openai` + `OPENAI_API_KEY` set as Supabase secrets; each function returns 401 without a user JWT
- [ ] End-to-end real AI scan from the app (needs a confirmed user on a device)

## Phase 5 — Plants, library, chat, notifications, i18n, offline

- [x] Plants CRUD screens
- [x] Disease library screens
- [x] Agricultural assistant chat screen
- [x] i18n en / te / hi
- [x] Offline queue + sync hook
- [ ] Push notification scheduling against live device (needs EAS/credentials)

## Phase 6 — Tests

| Command | What it covers | Result (18 Nov 2026) |
|---------|----------------|----------------------|
| `npm test` | App unit tests (Jest) | 8 suites / 28 tests passed |
| `npm run test:db` | Real migrations + seed on PGlite, RLS, grants, RPCs | 1 suite / 81 tests passed |
| `npm run test:edge` | Deno: analyze-plant handler + AI provider | 53 passed |
| `npm run typecheck:edge` | `deno check` of all functions + tests | passed |
| `npm run test:integration` | Live local Supabase | **not run** — `supabase start` fails: `docker: command not found` |

Without a stack, `npm run test:integration` exits with a clear message, and running its Jest config directly skips all 53 live tests.

## Phase 7 — Docs & EAS

- [x] README beginner setup
- [x] Architecture + deployment checklist (Docker, local stack, app → local, cloud steps)
- [x] Edge Function error codes (`docs/edge-functions.md`)
- [x] eas.json profiles
- [ ] Actual EAS Build / store submit (needs Expo account + approval)
