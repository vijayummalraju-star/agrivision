# AgriVision AI — Agent guide

Educational plant health assistant (Expo + Supabase). Tagline: **Scan. Detect. Protect.**

## Product rules (do not violate)

- Educational guidance only — never claim lab diagnosis or invent confidence %.
- Demo mode must be clearly labeled; never present demo data as real AI analysis.
- Never put AI API keys, Supabase **service_role**, or secrets in the mobile app, committed `.env`, or logs.
- Do not create paid cloud resources without documenting that user approval is required.
- Do not invent credentials, test results, or claim deployment succeeded if it did not.

## Stack

Expo SDK 58, Expo Router, TypeScript strict, Zustand, TanStack Query, Zod, RHF, i18next (en/te/hi), Supabase (Auth/DB/Storage/Edge), Jest + RNTL.

## Expo caution

Expo APIs change every SDK. Before using Expo/EAS APIs:

1. Read `expo` major version in `package.json`
2. Prefer `npx expo install <pkg>` for native modules
3. Check https://docs.expo.dev/llms.txt when unsure

## Layout

- Routes: `app/` (not `src/app/`)
- App code: `src/`
- Backend: `supabase/migrations`, `supabase/functions`
- Tests: `tests/` (never inside `app/`)

## Commands

```bash
npx expo install <package>
npm start
npm run typecheck
npm run lint
npm test
npm run test:db
npm run typecheck:edge
npm run test:edge
npm run security
npx expo-doctor
```

## AI scan contract

`analyze-plant` response must validate against `src/schemas/aiResult.ts` / Edge `schemas.ts`:

`schemaVersion`, `plantName`, `assessmentStatus`, `issues`, `educationalNotes`, `careSuggestions`, `disclaimer`, `sourcesSuggested`.

`analyze-plant` accepts up to two `additionalPaths` (more photos of the same plant), stored in `scans.extra_paths`. Anything that deletes a scan's photo must also delete those.

## Library content

`diseases.translations` holds te/hi text and is read only through `localizeDisease()`. It never contains chemical guidance. Seed entries must cite a real source and give no doses. Matching a scan issue to an entry (`findRelatedDiseases`) is "related reading", never a diagnosis.

## Security

RLS ownership, JWT on Edge Functions, private `plant-images`, rate limits, prompt-injection hardening, account deletion path.

- **PKCE-only deep links:** Supabase Auth uses `flowType: 'pkce'` (`src/services/supabase.ts`). Deep links (`src/utils/authLinks.ts`, `createSessionFromLink`) accept only a PKCE `code` (plus optional `sb_flow_id`) via `exchangeCodeForSession` and ignore URL `access_token` / `token_hash` parameters to block session fixation. Cross-device links map `AuthPKCECodeVerifierMissingError` to `errors.linkWrongDevice`.
- **Edge Functions:** Run with `verify_jwt = false` (`supabase/config.toml`) and verify the user themselves: every handler must call `requireUser()` from `_shared/auth.ts` first. Pin `npm:@supabase/supabase-js@2.119.0` (no floating versions) and log unexpected errors only via `describeError(err)` (`_shared/errors.ts`).
- **Database least privilege:** `anon` has zero grants on `public` tables/views/sequences (including default privileges for future tables). Clients never write `scans`, `scan_results`, `chat_messages`, `usage_limits`, `diseases` or the `ai_*_daily_usage` tables, and can only insert into `app_errors`; on `profiles`, `authenticated` has no `INSERT`/`DELETE` and column-level `UPDATE (display_name, locale, ai_consent_at, avatar_url)` only. Every `public` function sets `search_path = ''`, and `SECURITY DEFINER` helpers revoke `EXECUTE` from `PUBLIC`, `anon`, and `authenticated` (`service_role` / auth trigger only). Enforced by catalog checks in `tests/db/security.hardening.test.ts`.
- **Client & Android hardening:** User-facing errors come from `errorMessageKey` (`src/utils/errors.ts`); never show raw server text. Do not log images, tokens or chat content. `app.json` sets Android `allowBackup: false`, blocks `RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW` and `READ_EXTERNAL_STORAGE` (`blockedPermissions`; `expo-camera` also has `recordAudioAndroid: false`), and uses the Android system photo picker without `READ_MEDIA_IMAGES`. Do not block `WRITE_EXTERNAL_STORAGE`: `expo-image-picker` refuses to open the camera without it on Android 9 and older.

## i18n

All user-facing text comes from `src/i18n/locales/{en,te,hi}.json`. The three files must have identical keys and placeholders (`tests/i18n.locales.test.ts`). No plural keys and no `count` placeholder. Schema messages are i18n keys (`validation.*`).

## When blocked

If credentials/billing are missing: document the blocker, keep building offline-capable code, and use labeled demo mode for UI verification.
