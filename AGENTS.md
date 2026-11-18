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
npx expo-doctor
```

## AI scan contract

`analyze-plant` response must validate against `src/schemas/aiResult.ts` / Edge `schemas.ts`:

`schemaVersion`, `plantName`, `assessmentStatus`, `issues`, `educationalNotes`, `careSuggestions`, `disclaimer`, `sourcesSuggested`.

## Security

RLS ownership, JWT on Edge Functions, private `plant-images`, rate limits, prompt-injection hardening, account deletion path.

## When blocked

If credentials/billing are missing: document the blocker, keep building offline-capable code, and use labeled demo mode for UI verification.
