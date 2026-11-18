# Deployment checklist

Do **not** create paid cloud resources without the project owner’s approval.
Everything in parts 1–3 is free and runs only on your PC.

## 1. Install Docker Desktop (needed for a local Supabase)

The Supabase CLI runs the database, auth, storage and Edge Functions in Docker containers.

1. Download **Docker Desktop for Windows**: https://docs.docker.com/desktop/setup/install/windows-install/
   (free for personal use, education and small businesses — read the license page).
2. Run the installer and keep **“Use WSL 2 instead of Hyper-V”** checked. Restart when asked.
   If the installer says WSL is missing, open PowerShell **as Administrator**, run `wsl --install`, restart, then run the installer again.
3. Open Docker Desktop and wait until it says **Engine running**.
4. Check in a new terminal:
   ```powershell
   docker version
   ```
   Both **Client** and **Server** sections must appear.

## 2. Local Supabase (free, offline)

From `C:\Users\yashwitha\agri`:

```powershell
npx supabase start          # first run downloads several GB of images — can take 10+ minutes
npx supabase db reset       # applies supabase/migrations/*.sql + supabase/seed.sql
npx supabase status         # shows API URL, Studio URL, and local keys
```

- Studio (database browser): http://127.0.0.1:54323
- The local `anon` / `service_role` keys printed by `supabase status` are local-only demo keys. Still do not paste them into committed files.

Run the live tests (the runner reads keys from `supabase status` at runtime and refuses non-local URLs):

```powershell
npm run test:integration                    # RLS + storage + rate limit, two real users
```

Edge Functions locally (second terminal):

```powershell
npx supabase functions serve
# then, in the first terminal:
npm run test:integration -- --functions     # JWT, ownership, rate limit, idempotency, no-AI-key path, deletes
```

Without AI secrets, `analyze-plant` must answer **503 `AI_PROVIDER_NOT_CONFIGURED`** (see `docs/edge-functions.md`).
To try real AI locally, create `supabase/functions/.env` (gitignored) with:

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your-key
```

and run `npx supabase functions serve --env-file supabase/functions/.env`.

Generate database types (use `Out-File` — PowerShell's `>` writes UTF-16 and breaks TypeScript):

```powershell
npx supabase gen types typescript --local | Out-File -Encoding utf8 src/types/supabase.ts
npm run typecheck
```

Stop everything with `npx supabase stop`.

## 3. Point the app at the local backend

Keep `.env` as your demo-mode file. Create **`.env.local`** (gitignored; Expo loads it on top of `.env`):

```env
EXPO_PUBLIC_DEMO_MODE=false
EXPO_PUBLIC_SUPABASE_URL=http://10.0.2.2:54321
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon / publishable key from `npx supabase status`>
```

| Where the app runs | `EXPO_PUBLIC_SUPABASE_URL` |
|--------------------|----------------------------|
| Android emulator | `http://10.0.2.2:54321` (emulator alias for your PC) |
| Physical phone (same Wi‑Fi) | `http://<PC LAN IP>:54321` — find the IPv4 address with `ipconfig`; allow port 54321 in Windows Firewall if asked |
| Web / iOS simulator | `http://127.0.0.1:54321` |

Restart Expo with a clean cache after changing env files: `npx expo start -c`.
Email confirmation is off locally (`enable_confirmations = false`); any test emails appear at http://127.0.0.1:54324.
To return to demo mode, delete or rename `.env.local`.

## 4. Supabase cloud (free project — needs your account)

1. Go to https://supabase.com → **Sign up** → **New project** → choose the **Free** plan, a region near your users (for India: Mumbai), and a strong database password (save it in a password manager).
2. Wait for the project to finish setting up. Copy the **Project ref** (the part before `.supabase.co` in the Project URL, also in Project Settings → General).
3. In the project folder:
   ```powershell
   npx supabase login                                # opens your browser — you approve it
   npx supabase link --project-ref YOUR_PROJECT_REF  # asks for the database password
   npx supabase db push --include-seed               # applies all migrations + disease seed
   npx supabase functions deploy analyze-plant agricultural-assistant delete-scan delete-account
   ```
4. Set AI secrets on the server (never in the app). Safest: put them in `supabase/functions/.env` (gitignored) and run
   ```powershell
   npx supabase secrets set --env-file supabase/functions/.env
   ```
   or directly (note: this stays in your PowerShell history):
   ```powershell
   npx supabase secrets set AI_PROVIDER=gemini GEMINI_API_KEY=your-key
   # or: AI_PROVIDER=openai OPENAI_API_KEY=sk-...
   ```
5. Dashboard → **Authentication → URL Configuration**: add `agrivision://reset-password` to Redirect URLs (password-reset deep link).
6. Dashboard → **Project Settings → API Keys**: copy the Project URL and the **anon / publishable** key into `.env`:
   ```env
   EXPO_PUBLIC_DEMO_MODE=false
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
   Never copy the `service_role` / secret key into the app or `.env`.
7. Dashboard → **Advisors → Security Advisor**: should show no SECURITY DEFINER / RLS warnings for our tables.

Do **not** run `npm run test:integration` against the cloud project (it creates and deletes users; the runner refuses non-local URLs).

## 5. Mobile / Expo

1. Copy `.env.example` → `.env` and fill values (or keep `EXPO_PUBLIC_DEMO_MODE=true`).
2. Install Expo Go on Android **or** create a development build (camera plugins may need a dev build depending on SDK/Go support).
3. `npm start`, then press `a` for the Android emulator or scan the QR code.

## 6. EAS Build (optional — needs Expo account)

1. `npx eas-cli@latest login`
2. Update `eas.json` / `app.json` `extra.eas.projectId` after `eas init`.
3. Ask owner before any paid build minutes:
   ```bash
   npx eas-cli@latest build --platform android --profile preview
   ```

## 7. Store release (later)

- [ ] Privacy policy URL (plant photos are personal data)
- [ ] Educational disclaimer in store listing
- [ ] Android package name + signing credentials
- [ ] iOS bundle id + Apple Developer account
- [ ] In-app “Delete account” button wired to the `delete-account` function (function exists; no UI calls it yet)
