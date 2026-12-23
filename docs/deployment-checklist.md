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
Email confirmation is enabled locally (`enable_confirmations = true`, `minimum_password_length = 8`, `[api] schemas = ["public", "graphql_public"]`); confirmation and password-reset emails appear at http://127.0.0.1:54324.
To return to demo mode, delete or rename `.env.local`.

## 4. Supabase cloud (free project — needs your account)

1. Go to https://supabase.com → **Sign up** → **New project** → choose the **Free** plan, a region near your users (for India: Mumbai), and a strong database password (save it in a password manager).
2. Wait for the project to finish setting up. Copy the **Project ref** (the part before `.supabase.co` in the Project URL, also in Project Settings → General).
3. In the project folder:
   ```powershell
   npx supabase login                                # opens your browser — you approve it
   npx supabase link --project-ref YOUR_PROJECT_REF  # asks for the database password
   npx supabase db push --include-seed               # applies all migrations + idempotent disease seed
   npx supabase functions deploy analyze-plant translate-scan agricultural-assistant delete-scan delete-account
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
5. Dashboard → **Authentication → URL Configuration → Redirect URLs** — the owner must add
   these by hand; without them the links in the confirmation and password-reset emails do not
   open the app:
   - `agrivision://**` — development builds and release builds (the app's own scheme; also configured in `supabase/config.toml` locally).
   - The Expo Go address, when testing in Expo Go. `npm start` prints it, for example
     `exp://192.168.1.5:8081`. Add it with `/--/**` at the end:
     `exp://192.168.1.5:8081/--/**`. It changes when your PC's IP address changes, so update
     it then. Remove `exp://` entries before a public release.

   The app uses **PKCE-only** auth links (`flowType: 'pkce'`): Supabase sends a single-use `?code=...` back to `/login` (email confirmation) or `/reset-password` (password reset), which must be opened on the same device where the email was requested (raw `access_token` / `token_hash` links are ignored). Also enable email confirmations and set minimum password length to `8` under **Authentication → Providers → Email**, and remove `storage` from **Settings → API → Exposed schemas** so only `public` and `graphql_public` are exposed.

   Before rolling out the Android build, enable **Require current password when changing password** in the hosted Supabase Auth settings and verify ordinary password change and verified recovery with test accounts. The local `require_current_password` setting is not applied to a hosted project by this repository. Apply the consent storage policy migration and deploy the updated `analyze-plant` function; verify a consented scan works and a scan without current consent stays blocked. Installed clients that have only a historical device-local grant must reconnect and explicitly grant consent to send again.
6. Dashboard → **Project Settings → API Keys**: copy the Project URL and the **anon / publishable** key into `.env`:
   ```env
   EXPO_PUBLIC_DEMO_MODE=false
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
   Never copy the `service_role` / secret key into the app or `.env`.
7. Dashboard → **Advisors → Security Advisor**: should show no SECURITY DEFINER / RLS warnings for our tables. Offline catalog checks (`npm run test:db`, `tests/db/security.hardening.test.ts`) verify RLS on every `public` table, zero `anon` table/sequence privileges, `profiles` column-level `UPDATE (display_name, locale, ai_consent_at, avatar_url)`, `SECURITY DEFINER` execute revocations, and fixed `search_path = ''` on every `public` function.

Do **not** run `npm run test:integration` against the cloud project (it creates and deletes users; the runner refuses non-local URLs).

### 4a. Pending for the existing live project (owner action)

The app in this repository is ahead of the live project. Nothing below was run by the coding
agent; run it yourself when you are ready.

- [ ] **Migrations pending:** `20260101000005_app_fields.sql` ("migration 0005": new columns
      such as `plants.crop_type`, `plants.planting_date`, `scans.summary`,
      `profiles.ai_consent_at`, `diseases.category`, server-only chat messages, feedback
      ownership) and `20261118174606_security_hardening_2.sql` (`anon` zero grants, `profiles`
      column-level `UPDATE`, `SECURITY DEFINER` + `search_path` hardening, deleted-scan summary
      redaction, and `diseases.category` backfill). See what the live project
      has with `npx supabase migration list`, then apply with `npx supabase db push`
      (optional `--include-seed` safely upserts the disease library). Until this is done, My Plants,
      History, AI consent and the disease category filter fail against the live database.
- [ ] **Functions need a redeploy** (all four changed, pin `npm:@supabase/supabase-js@2.119.0`,
      log via `describeError`, and `supabase/config.toml` sets `verify_jwt = false` — see
      `docs/edge-functions.md`):
      `npx supabase functions deploy analyze-plant agricultural-assistant delete-scan delete-account`
- [x] **Extra photos and library translations** (done 23 Dec 2026 on the live project): migration
      `20261223064221_scan_photos_and_library_translations.sql`, the 13 new library entries, the Telugu
      and Hindi text, then `delete-scan` and `analyze-plant`. The app build with the new screens is
      not released yet.
- [ ] **Content review before public release:** the Telugu and Hindi library text, the 13 newer
      library entries, `src/constants/cropCalendar.ts` and the limits in `weatherTips()` were
      checked against published sources or are general rules of thumb. No native speaker or
      agronomist has reviewed them.
- [ ] **Weather service (owner decision):** forecasts come from Open-Meteo's free service, which is
      for non-commercial use (https://open-meteo.com/en/terms). A commercial release may need their paid
      plan; do not buy it without the owner's approval.
- [ ] Check the helpline number and hours in `src/constants/expertHelp.ts` and the `experts.*` texts.
- [ ] **Redirect URLs** from step 5 above.
- [ ] After deploying, check once that a call without a token is refused: each function must
      answer `401` with `"code":"UNAUTHORIZED"`.
- [ ] Try on a phone: register → confirm email → scan → history → delete scan → delete account.
      None of this has been verified on a device yet (`docs/development-progress.md`).

## 5. Mobile / Expo

1. Copy `.env.example` → `.env` and fill values (or keep `EXPO_PUBLIC_DEMO_MODE=true`).
2. Install Expo Go on Android **or** create a development build (camera plugins may need a dev build depending on SDK/Go support). `app.json` sets Android `allowBackup: false`, blocks `RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW` and `READ_EXTERNAL_STORAGE` (`blockedPermissions`; `expo-camera` also has `recordAudioAndroid: false`), and uses the Android system photo picker without `READ_MEDIA_IMAGES`. Do not block `WRITE_EXTERNAL_STORAGE`: `expo-image-picker` refuses to open the camera without it on Android 9 and older.
3. `npm start`, then press `a` for the Android emulator or scan the QR code.

## 6. EAS Build (optional — needs Expo account)

1. `npx eas-cli@latest login`
2. Update `eas.json` / `app.json` `extra.eas.projectId` after `eas init`.
3. Ask owner before any paid build minutes:
   ```bash
   npx eas-cli@latest build --platform android --profile preview
   ```

## 7. Store release (later)

- [ ] Have the in-app privacy policy and terms reviewed (drafts in `src/i18n/locales/*.json` under `legal`); they are not legal advice
- [ ] Privacy policy URL (plant photos are personal data)
- [ ] Educational disclaimer in store listing
- [ ] Android package name + signing credentials
- [ ] iOS bundle id + Apple Developer account
- [ ] Try the in-app “Delete account” button (Settings) on a device — it calls the `delete-account` function but has not been verified on a phone

## Upgrading an existing project to app version 1.2.0

The order matters: the new functions refuse requests until the database is updated.

1. Back up first (see below).
2. `npx supabase db push`
3. `npx supabase functions deploy analyze-plant translate-scan agricultural-assistant delete-scan delete-account`
4. Set daily limits that fit your AI budget (`docs/edge-functions.md`), and a spending limit at the AI provider.
5. Build and release the app. Use the same Android package name and signing key as v1.1.0; the package in
   `app.json` (`com.agrivision.ai`) may not be the one the published "AgriVision AI New" build used.

## Backups and going back

- Database: before each migration run `npx supabase db dump -f backup.sql` and
  `npx supabase db dump --data-only -f backup-data.sql`. Keep both outside the repository, because they hold
  personal data. Check in the Supabase dashboard whether your plan makes automatic backups.
- Photos are in Storage and are **not** in a database dump. Copy the buckets separately if you need them.
- Edge Functions: check out the previous Git tag and deploy again.
- App: keep every released APK on GitHub Releases. Android does not install an older version over a newer one.
- Practise a restore once in a separate project; an untested backup may not work.

## Watching for problems

In the SQL editor:

```sql
select created_at, name, message, screen, fatal, app_version, platform
from public.app_errors order by created_at desc limit 50;

select * from public.ai_global_daily_usage order by day desc;

-- Optional clean-up
delete from public.app_errors where created_at < now() - interval '90 days';
```

Native Android crashes are not in this table; Google Play Console shows them for store builds.
