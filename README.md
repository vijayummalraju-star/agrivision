<h1 align="center">🌱 AgriVision AI</h1>

<p align="center"><strong>Smart Plant Health Assistant</strong><br>Scan. Detect. Protect.</p>

<p align="center">
  <a href="https://github.com/vijayummalraju-star/agrivision/releases/download/v1.2.0/AgriVision-AI-v1.2.0.apk"><strong>⬇ Download Android APK</strong></a>
</p>

## Project architecture

AgriVision AI is organized into three layers:

| Layer | Directory | Responsibility |
|---|---|---|
| Frontend | `frontend/` plus Expo Router's root `app/` routes | Expo / React Native screens, UI, hooks, state, localization and client services |
| Backend | `backend/functions/` | Supabase Edge Functions and server-side AI/business logic |
| Database | `database/` | Supabase configuration, SQL migrations and seed data |

The root `app/` directory stays in place because Expo Router requires it as its route entry point. Shared build and tool configuration also stays at the root.

## Run from source

1. Install Node.js LTS and Git.
2. Run `npm install`.
3. Copy `.env.example` to `.env`. Add only the Supabase project URL and public anon key. Never add service-role or AI provider secrets to the mobile app.
4. Start the app using `npm start`, then press `a` for an Android emulator or scan the QR code with Expo Go.

## Local backend and database

Install Docker Desktop, then run:

```bash
npx supabase start --workdir database
npx supabase db reset --workdir database
npm run test:integration
```

Deploy a backend function after linking your Supabase project:

```bash
npx supabase functions deploy analyze-plant --workdir database
```

AI provider credentials belong in Supabase Edge Function secrets, never in frontend environment variables.

## Useful commands

| Command | Purpose |
|---|---|
| `npm start` | Start Expo |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Frontend unit and component tests |
| `npm run test:db` | Offline database and RLS tests |
| `npm run test:edge` | Backend Edge Function tests |
| `npm run typecheck:edge` | Backend type check |
| `npm run test:integration` | Local Supabase integration tests |

## Product and safety

Plant scan results are educational, not a lab diagnosis. Consult a local agricultural expert before making treatment decisions. User photos are private, and access is protected by database Row Level Security.
