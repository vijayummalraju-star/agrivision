# Development progress

Last verification: 18 Nov 2026 on Windows (PowerShell). Every result in the "Checks" table
comes from a command that was actually run on that date.

Status legend

- **Done** — written and covered by a check that was run (type-check, lint, tests, bundle).
- **Done, not verified on a device** — written, compiles, bundles and passes the automated
  checks, but nobody has tried it on a phone against the live project yet.
- **Not done** — not implemented.

## Added 23 Dec 2026 (done, not verified on a device)

Next steps on results, reminder completion and care history, voice for assistant replies, Telugu
and Hindi library drafts, plant timeline and comparison, up to three photos per scan, 13 library
entries (sugarcane, pests, nutrients), weather tips, expert contacts, and a crop calendar (no
potato, mango or banana). The live weather service was not reachable from the build environment,
so only its documented reply format was tested. The migration, library content and two
changed functions are live since 23 Dec 2026; no scan with extra photos has been run there yet. See the
deployment checklist for the content that still needs review. 183 Hindi texts that had lost their last
letter were repaired.

## Checks

| Command | What it covers | Result (18 Nov 2026) |
|---------|----------------|----------------------|
| `npm run typecheck` | TypeScript strict, app + tests | passed, 0 errors |
| `npm run lint` | ESLint (expo config, React hooks/compiler rules) | passed, 0 errors, 0 warnings |
| `npm test -- --ci` | App unit and component tests (Jest + RNTL) | 18 suites / 167 tests passed |
| `npm run test:db` | Real migrations + seed on PGlite: RLS, grants, RPCs, column drift | 2 suites / 111 tests passed |
| `npm run typecheck:edge` | `deno check` of all Edge Functions + their tests | passed |
| `npm run test:edge` | Deno: analyze-plant handler, AI provider, error logging (mocked, no keys) | 70 passed, 0 failed |
| `npx expo-doctor` | Expo project health | 20/20 checks passed |
| `npx expo export -p android --output-dir <temp>` | Whole app bundles for Android (Hermes) | passed, one 6.4 MB bundle; temp folder deleted |
| `npm run test:integration` | Live local Supabase (two real users, real functions) | **not run — Docker is not installed** |

## Done (covered by the checks above)

### Backend (`supabase/`)

- Migrations `…000000` to `…000005` and `20261118174606_security_hardening_2` apply cleanly
  on PGlite, seed loads.
- RLS: a user cannot read, change, delete or create another user's rows in profiles, plants,
  scans, scan_results, conversations, chat_messages, reminders, feedback, usage_limits; `anon`
  can read nothing.
- Feedback can only be attached to the user's own scan (insert and later update).
- Chat messages are written by the server only: clients cannot insert, update or delete them;
  deleting a conversation removes its messages.
- Scans and scan results are server-written; SECURITY DEFINER helpers are callable by
  `service_role` only; private `plant-images` policies (folder = user id).
- `src/types/database.ts` matches the migrated columns for profiles, plants, scans,
  scan_results, diseases, conversations, chat_messages, reminders and feedback.
- Edge Functions: JWT check inside every function, ownership, path checks, rate limits,
  prompt-injection filter, idempotency, image type check (`INVALID_IMAGE`), plant ownership
  (`PLANT_NOT_FOUND`), reply language, AI failures never produce a fake result.

### App foundation (`src/services`, `src/schemas`, `src/utils`, `src/constants`)

- Session stored in the device keystore in chunks; auth link parsing; image rules;
  user-scoped offline queue; offline cache with fallback; error-code → message mapping;
  reminder time and trigger calculation; search-term cleaning; plant date validation.

### App layer (`app/`, `src/hooks`, `src/store`, `src/components`, `src/i18n`)

- One auth bootstrap in the root layout (`useAuthBootstrap`): try/finally so the splash screen
  always ends, profile loaded outside the auth callback. `useAuth` only exposes actions.
- Route guard in `app/_layout.tsx` based on route segments; `reset-password` stays reachable
  while a recovery link is being handled; legal pages are readable when signed out.
- Sign-out and account deletion clear the shared query client, offline drafts (and their
  files), the user cache, scheduled reminders and the scan in progress.
- Every user-facing string comes from i18n. `en`, `te` and `hi` have identical key sets and
  placeholders (test-enforced), and every key named in the code exists (test-enforced).
- No screen shows a confidence figure or percentage (test-enforced for all translations).
- Demo mode is labelled with `DemoBanner` on Home, Profile, About and scan results, and the
  share text of a demo result starts with the demo label.

## Done, not verified on a device

These compile, lint, bundle and are partly unit-tested, but have **not** been tried on a phone
or emulator against the live Supabase project.

- **Auth**: register (terms checkbox with links), email-link confirmation screen with resend
  and optional code entry, login, forgot password, reset password through the deep link
  (`createSessionFromLink`) or a code, change password.
- **Home**: greeting, counts, tip of the day, recent scans (with offline copy), plants,
  common issues, shortcuts to assistant and reminders.
- **Scan flow**: capture (camera / gallery, permission-denied messages), preview with crop,
  plant link and notes, AI-processing consent, analysing screen with cancel, result screen
  (share, feedback, delete, retry for failed scans).
- **Offline**: drafts saved per user, sent when the connection returns, drafts with a missing
  file are dropped, scan lists refresh afterwards.
- **History**: search, filter, paging, delete, drafts section.
- **My Plants**: list, add, edit, delete, detail with scans and "add reminder".
- **Disease library**: list with search, crop and category filters, detail, offline copy.
  Library *content* is English only (the screen says so).
- **Assistant**: conversation list, new conversation, open, delete one / all, send in the
  chosen language, loading and error states, disclaimer.
- **Reminders**: list, create (inspect / water / rescan / care; once / daily / weekly;
  optional plant), delete, permission-denied message, "only on this phone" statement,
  reminders that are not scheduled on this phone are marked.
- **Profile / Settings**: edit name, language, theme, notifications switch, change password,
  send feedback, privacy policy, terms, about, sign out, delete account (both with
  confirmation).
- **Accessibility**: labels on icon buttons and cards, 44 pt minimum touch targets, error text
  announced as alerts. Not yet checked with TalkBack / VoiceOver.

Specifically **not verified**:

- A real signed-in scan on a phone (camera → upload → `analyze-plant` → result).
- Delete account on a device.
- Email confirmation and password-reset links opening the app (needs the redirect URLs in
  the Supabase dashboard, see `docs/deployment-checklist.md` part 4).
- Local notifications actually firing.
- `npm run test:integration` (Docker not installed).
- Telugu and Hindi wording has not been reviewed by a native speaker.

## Not done

- Profile photo upload (`profiles.avatar_url` is unused; the avatar shows initials).
- A separate image for a plant (plants have no photo of their own).
- Google sign-in or any other social login.
- EAS builds and store submission.
- CI (no pipeline runs the checks automatically).
- Disease library content in Telugu and Hindi.
- `supabase gen types` (needs Docker); `src/types/database.ts` is hand-written and guarded by
  the column drift test.

## Owner actions before the app works against the live project

1. Apply the pending migrations (`20260101000005_app_fields.sql` and
   `20261118174606_security_hardening_2.sql`) with `npx supabase db push`. Until then the
   live database lacks columns the app now reads and writes (for example `plants.crop_type`,
   `scans.summary`, `profiles.ai_consent_at`), so plants, history and consent will fail.
   Check what is applied with `npx supabase migration list`.
2. Redeploy the four Edge Functions (they changed).
3. Add the redirect URLs in Supabase → Authentication → URL Configuration.
4. Have the privacy policy and terms (`legal.*` in `src/i18n/locales/*.json`) reviewed. They
   are drafts written for this app, not legal advice.

Details for each step are in `docs/deployment-checklist.md`.

## History: bugs found by the DB tests (migration `20260101000004_security_hardening.sql`)

1. **Critical:** `delete_user_account`, `delete_scan_cascade`, `check_and_increment_usage`
   (SECURITY DEFINER) were callable by `anon` and any signed-in user via `/rest/v1/rpc`.
2. `check_and_increment_usage` failed on every call (`column reference "window_start" is ambiguous`).
3. Users could insert/update their own `scans` and `scan_results` (forge AI results). Now server-only.
4. SQL helpers deleted from `storage.objects` directly, which Supabase blocks; storage removal
   moved to Edge Functions, auth deletion to `auth.admin.deleteUser`.
5. `config.toml`: `auth.email.enable_signup` → `enabled`.

An earlier pass recorded that migrations `…000000`–`…000004` were pushed to the live project
and the four functions were deployed. That was not re-checked in this pass, and nothing was
pushed or deployed in this pass.
