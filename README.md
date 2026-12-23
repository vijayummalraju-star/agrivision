<h1 align="center">🌱 AgriVision AI</h1>

<p align="center"><strong>Smart Plant Health Assistant</strong><br>
Scan. Detect. Protect.</p>

<p align="center">
  <img src="docs/assets/plant-scan.svg" alt="A glowing scan line sweeps across a green seedling" width="880">
</p>

<p align="center">
  <a href="https://github.com/vijayummalraju-star/agrivision/releases/download/v1.1.0/AgriVision-AI-v1.1.0.apk"><strong>⬇ Download Android APK</strong></a>
  · <a href="#what-you-can-do">Features</a>
  · <a href="#run-from-source">Developer setup</a>
  · <a href="#safety--privacy">Privacy</a>
  · <a href="#docs">Project docs</a>
</p>

<p align="center">
  <img alt="Platform: Android" src="https://img.shields.io/badge/Platform-Android-3DDC84?style=flat-square&logo=android&logoColor=white">
  <img alt="Built with Expo" src="https://img.shields.io/badge/Mobile-Expo-111827?style=flat-square&logo=expo">
  <img alt="Backend: Supabase" src="https://img.shields.io/badge/Backend-Supabase-16865B?style=flat-square&logo=supabase&logoColor=white">
</p>

---

Take a photo of a plant to explore visible signs of common diseases and get educational care guidance. AgriVision AI is designed for farmers and gardeners.

> Scan results are educational. Consult a local agricultural expert for diagnosis and treatment decisions.

## What you can do

<p align="center"><img src="docs/assets/readme-features.svg" alt="" width="880" height="86"></p>

| Feature | How it helps |
| --- | --- |
| 📷 **Scan a plant** | Photograph visible symptoms (up to three photos of the same plant) and see possible issues, care suggestions, related reading and next steps. |
| 🌿 **Track your plants** | Keep a plant collection, compare two scans of a plant side by side, and see a crop calendar for eight crops. |
| 📚 **Learn about diseases** | Browse the disease library or ask the plant assistant a question. |
| 🔔 **Set reminders** | Schedule plant care reminders on your phone and mark them as done to build a care history. |
| 🌦️ **Weather tips** | Choose a town to see its forecast and what is worth checking. Phone location is not used. |
| ☎️ **Find expert help** | Call the Kisan Call Centre or open the Krishi Vigyan Kendra portal. |
| 📶 **Keep working offline** | Read saved information and queue photos for upload when you reconnect. |
| 🌐 **Choose your language** | Use the app, the disease library and saved scan results in English, Telugu, or Hindi. Telugu and Hindi library entries are drafts awaiting expert review; chemical guidance stays in English. |

## Listen to scan results

On a completed scan, tap **Listen to scan result**. The app reads the assessment, visible symptoms, possible issues, educational notes, and care suggestions in the result’s language. The built-in demo result is in English. If a voice is missing, install one in your device’s text-to-speech settings. Android users who prefer an open-source engine can install [eSpeak NG](https://f-droid.org/packages/com.reecedunn.espeak/) and select it as their preferred text-to-speech engine. Assistant replies have a **Listen** link that works the same way.

## Android download

<p align="center"><img src="docs/assets/readme-android.svg" alt="" width="880" height="86"></p>

**[Download AgriVision AI v1.1.0 for Android](https://github.com/vijayummalraju-star/agrivision/releases/download/v1.1.0/AgriVision-AI-v1.1.0.apk)** · [Release notes and SHA-256](https://github.com/vijayummalraju-star/agrivision/releases/tag/v1.1.0)

Open the downloaded APK on your Android phone to install AgriVision AI. This arm64 build updates **AgriVision AI New** in place and installs separately from the original v1.0.0 app.

## Run from source

<p align="center"><img src="docs/assets/readme-developer.svg" alt="" width="880" height="86"></p>

The app uses Expo, React Native, and TypeScript. Supabase provides authentication, private photo storage, the database, and Edge Functions for OpenAI or Gemini.

### 1. Install tools

1. **Node.js LTS** — https://nodejs.org (you already need this for Cursor/Expo)
2. **Git** — https://git-scm.com
3. **Android Studio** (for emulator) *or* a physical Android phone with **Expo Go**
4. Optional: [Supabase CLI](https://supabase.com/docs/guides/cli) when you are ready for a real backend

### 2. Install project packages

Open a terminal in the repository folder and run:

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
npx supabase functions deploy analyze-plant translate-scan agricultural-assistant delete-scan delete-account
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

<p align="center"><img src="docs/assets/readme-privacy.svg" alt="" width="880" height="86"></p>

- Plant photos are private per user (RLS + private storage)
- Scan results include an educational disclaimer
- No confidence percentages are invented for diagnoses
- Account deletion removes/anonymizes user data (Edge Function)
- Before the first scan the app asks for consent to send the photo to the server and an AI service
- Consent to AI photo analysis can be withdrawn in Settings
- Signing out removes unsent photos, cached summaries and scheduled reminders from the phone; reminders come back at the next sign-in
- AI use is limited per user and for the whole project, each hour or day (`docs/edge-functions.md`)
- App errors are saved to `app_errors` without links, emails, ids or tokens
- Reminders are local notifications on one phone; they do not monitor the plant

## Where things are in the app code

| Path | Purpose |
|------|---------|
| `app/_layout.tsx` | Starts auth once, guards routes, registers every screen title |
| `src/hooks/` | One hook per feature (`useScans`, `usePlants`, `useReminders`, `useAssistant`, …) |
| `src/services/` | Supabase calls, image rules, offline queue, cache, notifications |
| `src/i18n/locales/` | `en.json`, `te.json`, `hi.json` — add a key to all three or the tests fail |
| `src/utils/errors.ts` | Turns server error codes into translated messages |

## Project status

See the [development progress](docs/development-progress.md) and [deployment checklist](docs/deployment-checklist.md) for the verification status, Google sign-in setup, and EAS preview build instructions. Signed-in scans, authentication links, Google sign-in, reminders, and account deletion still require physical Android verification according to the project notes. The in-app privacy policy and terms are drafts.

## Docs

<p align="center"><img src="docs/assets/readme-docs.svg" alt="" width="880" height="86"></p>

- [Architecture](docs/architecture.md)
- [Progress checklist](docs/development-progress.md)
- [Deployment checklist](docs/deployment-checklist.md)
- [Edge Functions + error codes](docs/edge-functions.md)
- [AGENTS.md](AGENTS.md) — guidance for AI coding agents
