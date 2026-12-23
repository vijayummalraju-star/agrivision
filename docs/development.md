# Development guide

How to run, test and find your way around AgriVision AI. For an overview of the app, see the [README](../README.md).

The app uses Expo, React Native and TypeScript. Supabase provides authentication, private photo storage, the database, and Edge Functions that call OpenAI or Gemini.

## 1. Install tools

1. **Node.js LTS** — https://nodejs.org
2. **Git** — https://git-scm.com
3. **Android Studio** (for emulator) *or* a physical Android phone with **Expo Go**
4. Optional: [Supabase CLI](https://supabase.com/docs/guides/cli) when you are ready for a real backend

## 2. Install project packages

Open a terminal in the repository folder and run:

```bash
npm install
```

## 3. Create your `.env` file

Copy `.env.example`, rename the copy to `.env`, and add the **public** URL and **anon** key of a Supabase project. Step 5 sets up a free local project and step 6 a cloud one.

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Add `EXPO_PUBLIC_DEMO_MODE=true` to get a labelled sample scan result without calling the AI service. Demo mode replaces only the scan: signing in still needs a working Supabase project, so placeholder values stop at the sign-in screen.

Never put `service_role` or OpenAI/Gemini keys in `.env`.

## 4. Run on Android

```bash
npm start
```

Then:

- Press `a` if an Android emulator is running, **or**
- Scan the QR code with Expo Go on your phone (same Wi‑Fi as your PC)

## 5. Try the backend on your PC (free, needs Docker Desktop)

1. Install **Docker Desktop** (WSL 2 backend) and wait for “Engine running” — details in [deployment checklist](deployment-checklist.md) part 1.
2. Start the local Supabase and load the database:

```bash
npx supabase start
npx supabase db reset
npm run test:integration
```

3. To use it from the app, create `.env.local` (keeps your `.env` untouched):

```env
EXPO_PUBLIC_DEMO_MODE=false
EXPO_PUBLIC_SUPABASE_URL=http://10.0.2.2:54321
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key from `npx supabase status`>
```

`10.0.2.2` is for the Android emulator. On a real phone use your PC's IPv4 address from `ipconfig` (same Wi‑Fi). Delete `.env.local` to use `.env` again.

## 6. Connect real Supabase cloud + AI (when ready)

1. Create a free project at https://supabase.com (Free plan) and note the **Project ref**.
2. Run these yourself (the first one opens your browser to log in):

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push --include-seed
npx supabase functions deploy analyze-plant translate-scan agricultural-assistant delete-scan delete-account
npx supabase secrets set AI_PROVIDER=gemini GEMINI_API_KEY=your-key
```

3. Put the cloud **Project URL** and **anon** key in `.env` and set `EXPO_PUBLIC_DEMO_MODE=false`.
4. In the Supabase dashboard → Authentication → URL Configuration, add the redirect URLs
   `agrivision://**` and, for Expo Go, the `exp://…/--/**` address that `npm start` prints.
   Without them the email confirmation and password-reset links cannot open the app.

Full step-by-step: [deployment checklist](deployment-checklist.md). AI keys go only in Supabase Edge Function secrets — never in `.env`.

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

SonarQube runs only when the repository secrets `SONAR_TOKEN` and `SONAR_HOST_URL` are set (a self-hosted SonarQube Community Build or SonarQube Cloud). Scanner reports are saved as SARIF workflow artifacts. GitHub CodeQL is not set up.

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

## Where things are in the app code

| Path | Purpose |
|------|---------|
| `app/_layout.tsx` | Starts auth once, guards routes, registers every screen title |
| `src/hooks/` | One hook per feature (`useScans`, `usePlants`, `useReminders`, `useAssistant`, …) |
| `src/services/` | Supabase calls, image rules, offline queue, cache, notifications |
| `src/i18n/locales/` | `en.json`, `te.json`, `hi.json` — add a key to all three or the tests fail |
| `src/utils/errors.ts` | Turns server error codes into translated messages |
