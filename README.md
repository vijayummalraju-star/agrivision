# AgriVision AI — Smart Plant Health Assistant

**Scan. Detect. Protect.**

Educational plant health guidance for farmers and gardeners.  
This app is **not** a lab diagnosis and does **not** replace local agricultural experts.

## What you get

- Expo (React Native) Android-first mobile app with TypeScript
- Supabase Auth, database, private photo storage, Edge Functions
- AI plant scan via OpenAI or Gemini (keys stay on the server)
- My Plants, scan history with search, disease library, plant assistant chat, local reminders
- English, Telugu, and Hindi (the disease library text itself is English only for now)
- Works offline for reading saved information; photos taken offline are sent later
- Demo mode for UI preview without AI keys (always labelled as demo)

### Current status

- The November 18 automated test results are in [development progress](docs/development-progress.md).
- Profile photos, email changes, Google sign-in, and home-screen language switching are implemented.
  Google sign-in requires the Google provider and app redirect URLs to be configured in Supabase.
- Check the live project's migrations, Edge Functions, and redirect URLs against the
  [deployment checklist](docs/deployment-checklist.md) before testing against it.
- Physical Android verification is pending for signed-in scans, auth links, Google sign-in,
  reminders, and account deletion.
- `eas.json` defines an Android preview APK profile. See the
  [EAS Build setup](docs/deployment-checklist.md#6-eas-build-optional--needs-expo-account).
- The privacy policy and terms inside the app are drafts and need the owner's review.

## Quick start (Windows + Cursor beginner)

### 1. Install tools

1. **Node.js LTS** — https://nodejs.org (you already need this for Cursor/Expo)
2. **Git** — https://git-scm.com
3. **Android Studio** (for emulator) *or* a physical Android phone with **Expo Go**
4. Optional: [Supabase CLI](https://supabase.com/docs/guides/cli) when you are ready for a real backend

### 2. Install project packages

Open a terminal in this folder (`C:\Users\yashwitha\agri`) and run:

```bash
npm install
```

### 3. Create your `.env` file

1. Copy `.env.example` and rename the copy to `.env`
2. For a first look **without** Supabase, add:

```env
EXPO_PUBLIC_DEMO_MODE=true
EXPO_PUBLIC_SUPABASE_URL=https://placeholder.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=placeholder
```

3. For **real** auth and AI scans, create a Supabase project and put only the **public** URL + **anon** key here.  
   Never put `service_role` or OpenAI/Gemini keys in `.env`.

### 4. Run on Android

```bash
npm start
```

Then:

- Press `a` if an Android emulator is running, **or**
- Scan the QR code with Expo Go on your phone (same Wi‑Fi as your PC)

### 5. Try the backend on your PC (free, needs Docker Desktop)

1. Install **Docker Desktop** (WSL 2 backend) and wait for “Engine running” — details in `docs/deployment-checklist.md` part 1.
2. Start the local Supabase and load the database:

```bash
npx supabase start
npx supabase db reset
npm run test:integration
```

3. To use it from the app, create `.env.local` (keeps your demo `.env` untouched):

```env
EXPO_PUBLIC_DEMO_MODE=false
EXPO_PUBLIC_SUPABASE_URL=http://10.0.2.2:54321
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key from `npx supabase status`>
```

`10.0.2.2` is for the Android emulator. On a real phone use your PC's IPv4 address from `ipconfig` (same Wi‑Fi). Delete `.env.local` to go back to demo mode.

### 6. Connect real Supabase cloud + AI (when ready)

1. Create a free project at https://supabase.com (Free plan) and note the **Project ref**.
2. Run these yourself (the first one opens your browser to log in):

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push --include-seed
npx supabase functions deploy analyze-plant agricultural-assistant delete-scan delete-account
npx supabase secrets set AI_PROVIDER=gemini GEMINI_API_KEY=your-key
```

3. Put the cloud **Project URL** and **anon** key in `.env` and set `EXPO_PUBLIC_DEMO_MODE=false`.
4. In the Supabase dashboard → Authentication → URL Configuration, add the redirect URLs
   `agrivision://**` and, for Expo Go, the `exp://…/--/**` address that `npm start` prints.
   Without them the email confirmation and password-reset links cannot open the app.

Full step-by-step: **`docs/deployment-checklist.md`**. AI keys go only in Supabase Edge Function secrets — never in `.env`.

## Useful commands

| Command | Purpose |
|---------|---------|
| `npm start` | Start Expo dev server |
| `npm run android` | Open on Android |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Jest unit and component tests (includes the check that en/te/hi have the same keys) |
| `npx expo-doctor` | Expo project health check |
| `npm run test:db` | Apply real migrations to an in-memory Postgres and check RLS (no Docker) |
| `npm run test:edge` | Edge Function tests in Deno (mocked AI, no keys) |
| `npm run typecheck:edge` | Type-check Edge Functions with Deno |
| `npm run test:integration` | Live tests against local Supabase (needs Docker + `npx supabase start`) |
| `npm run format` | Prettier format |
| `npm run security` | Semgrep, Opengrep, Trivy and npm audit (install the scanners first, see below) |
| `npm run security:sonar` | Coverage + SonarQube analysis (needs `sonar-scanner`, `SONAR_HOST_URL`, `SONAR_TOKEN`) |

## Security and code review scanning

`.github/workflows/code-review.yml` runs on every pull request and push to `master`:

| Job | What it checks | Fails the build on |
|-----|----------------|--------------------|
| Typecheck, lint and tests | `tsc`, ESLint, Jest (with coverage), DB/RLS tests, Deno Edge tests | Any error or failing test |
| Semgrep | Security and bug patterns (`p/default`, `p/typescript`, `p/react`, `p/secrets`) | Any finding |
| Opengrep | Cross-file taint tracking (untrusted input reaching dangerous calls) | Any finding |
| Trivy | Vulnerable dependencies, committed secrets, misconfiguration (`trivy.yaml`) | High or critical |
| npm audit | Known npm advisories | High or critical |
| SonarQube | Bugs, vulnerabilities, code smells, coverage, duplication (`sonar-project.properties`) | Quality gate failure |

SonarQube runs only when the repository secrets `SONAR_TOKEN` and `SONAR_HOST_URL` are set (a self-hosted SonarQube Community Build or SonarQube Cloud). Scanner reports are saved as SARIF workflow artifacts. GitHub CodeQL is not included: on a private repository it needs a paid GitHub Code Security licence.

To run them locally, install the scanners, then `npm run security` (or one of `security:semgrep`, `security:opengrep`, `security:trivy`):

- Semgrep: `pipx install semgrep`
- Opengrep: `curl -fsSL https://raw.githubusercontent.com/opengrep/opengrep/main/install.sh | bash`
- Trivy: see [trivy.dev](https://trivy.dev/latest/getting-started/installation/)

## AI code review with Ponytail

[Ponytail](https://github.com/DietrichGebert/ponytail) (MIT, `.cursor/PONYTAIL-LICENSE`) is installed for Cursor agents:

- `.cursor/rules/ponytail.mdc` is always on: agents write the smallest complete change and never cut validation, error handling, security or accessibility.
- `/ponytail-review` reviews the current diff, a branch or a PR: bugs, security, load, missing tests, speed, and code to cut.
- `/ponytail-audit` runs the same checks on the whole repo, ranked.

## Project folders

| Path | Purpose |
|------|---------|
| `app/` | Screens (Expo Router) |
| `src/` | Components, services, theme, i18n |
| `supabase/` | SQL migrations, seed, Edge Functions |
| `tests/` | Unit tests (`tests/db` offline DB, `tests/integration` live stack) |
| `supabase/functions/tests/` | Deno Edge Function tests + AI fixtures |
| `docs/` | Architecture, progress, deployment |

## Safety & privacy

- Plant photos are private per user (RLS + private storage)
- Scan results include an educational disclaimer
- No confidence percentages are invented for diagnoses
- Account deletion removes/anonymizes user data (Edge Function)
- Before the first scan the app asks for consent to send the photo to the server and an AI service
- Signing out removes unsent photos, cached summaries and scheduled reminders from the phone
- Reminders are local notifications on one phone; they do not monitor the plant

## Where things are in the app code

| Path | Purpose |
|------|---------|
| `app/_layout.tsx` | Starts auth once, guards routes, registers every screen title |
| `src/hooks/` | One hook per feature (`useScans`, `usePlants`, `useReminders`, `useAssistant`, …) |
| `src/services/` | Supabase calls, image rules, offline queue, cache, notifications |
| `src/i18n/locales/` | `en.json`, `te.json`, `hi.json` — add a key to all three or the tests fail |
| `src/utils/errors.ts` | Turns server error codes into translated messages |

## Docs

- [Architecture](docs/architecture.md)
- [Progress checklist](docs/development-progress.md)
- [Deployment checklist](docs/deployment-checklist.md)
- [Edge Functions + error codes](docs/edge-functions.md)
- [AGENTS.md](AGENTS.md) — guidance for AI coding agents
