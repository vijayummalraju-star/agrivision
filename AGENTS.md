# AgriVision AI — Agent guide

Educational plant health assistant (Expo + Supabase). Tagline: **Scan. Detect. Protect.**

## Architecture

- **Frontend:** `frontend/` contains reusable app source; `app/` at the repository root contains Expo Router routes and must remain there.
- **Backend:** `backend/functions/` contains Supabase Edge Functions and shared server code.
- **Database:** `database/` contains Supabase CLI configuration, SQL migrations, and seed data.
- **Tests:** `tests/` contains Jest tests; backend Deno tests live in `backend/functions/tests/`.

## Product rules

- Educational guidance only — never claim lab diagnosis or invent confidence percentages.
- Demo mode must be clearly labeled; never present demo data as real AI analysis.
- Never put AI API keys, Supabase service_role keys, or secrets in frontend code, committed environment files, or logs.
- Do not create paid cloud resources without documenting that user approval is required.
- Do not invent credentials, test results, or claim deployment succeeded if it did not.

## Stack

Expo SDK 58, Expo Router, TypeScript strict, Zustand, TanStack Query, Zod, React Hook Form, i18next (en/te/hi), Supabase (Auth/DB/Storage/Edge), Jest + React Native Testing Library.

## Commands

```bash
npm install
npm start
npm run typecheck
npm run lint
npm test
npm run test:db
npm run typecheck:edge
npm run test:edge
npx supabase start --workdir database
```

## Security rules

- Maintain RLS ownership and private photo storage.
- Edge handlers must call `requireUser()` before handling user requests.
- Never log images, tokens, or chat content.
- AI credentials are configured as Supabase Edge Function secrets only.

## i18n

All user-facing text comes from `frontend/i18n/locales/{en,te,hi}.json`. The three files must have identical keys and placeholders.

## Expo caution

Expo Router expects its route directory at the root `app/`; do not move it under `frontend/`. Keep `package.json`, `app.json`, and Expo/EAS configuration at the repository root.
