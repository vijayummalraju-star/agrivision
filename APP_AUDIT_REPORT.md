# AgriVision AI — production-readiness audit

Date: 19 Nov 2026. Machine: Windows, PowerShell, repo `C:\Users\yashwitha\agri`.
This pass implemented fixes. It did not commit, push, deploy, or write to the live database.

No confidence percentage is claimed for the product. Status words are only: PASS, FAIL, FIXED, PARTIAL, BLOCKED, NOT TESTED, NOT IMPLEMENTED.

## Executive summary

The app’s automated checks pass after the fixes in this pass: TypeScript, ESLint, Jest (33 suites / 234 tests), PGlite database tests (2 suites / 115 tests), Edge Function type-check, and Deno Edge tests (72 passed). `expo-doctor` is 20/20 and `npx expo install --check` reports dependencies up to date. An Android export bundled and was deleted after a secret-pattern scan.

The live Supabase project is still behind this repo. Until the owner applies the two pending migrations and redeploys the four Edge Functions, plants, history, AI consent, and the new server checks will fail or be absent against production. A signed-in scan, email links, reminders firing, and delete-account were not exercised on a device: `adb devices` listed no emulator, and Docker is not installed, so integration tests were not run.

Security hardening already in the working tree (PKCE-only links, no `anon` table grants, profiles column-level update, pinned `supabase-js` 2.119.0 on Edge Functions, `describeError` logging, `allowBackup: false`, `RECORD_AUDIO` blocked) was left in place and re-checked by the existing tests. This pass fixed additional holes: scan deletion trusted a stored path, history search could break on a period, a bad offline draft blocked the queue, a cached analysis was returned without a schema check, a rate-limit failure could allow the request, a new chat was saved before the model replied, and account deletion did not revoke other devices’ refresh tokens.

## Feature status

| Area | Status | Evidence |
| --- | --- | --- |
| Auth screens, route guard, PKCE-only links | PASS | Existing Jest auth tests still pass. Device email links: NOT TESTED |
| i18n en/te/hi key parity | PASS | Included in the Jest run |
| Demo mode labelled; no invented confidence in the UI contract | PASS | Schema tests and result rendering. Cached server payload now re-validated (FIXED) |
| Scan capture, preview, analyse, result | PARTIAL | Unit tests PASS. Real signed-in camera scan: NOT TESTED |
| Image validation, compression, private bucket path | FIXED | Path ownership checks and orphan-upload cleanup. Device upload: NOT TESTED |
| History search | FIXED | Quoted PostgREST filter. Covered by `tests/utils.test.ts` |
| Offline scan queue | FIXED | A permanent failure no longer blocks later drafts. Device sync: NOT TESTED |
| Plants, disease library | PASS | Jest and PGlite. Live columns for migration 0005: BLOCKED until `db push` |
| Assistant | FIXED | Conversation row is created only after a model reply. Live function: BLOCKED until redeploy |
| Reminders | NOT TESTED | Code and unit tests exist. No notification was fired on a device |
| Account deletion | PARTIAL | Server now revokes refresh tokens, then deletes the user. Device and live function: NOT TESTED / BLOCKED |
| Edge Functions auth, ownership, rate limit, errors | PASS | Deno 72 passed. Deployed copies are stale: BLOCKED |
| Database RLS and grants | PASS | PGlite, 115 tests. Live project: BLOCKED (two migrations pending) |
| `analyze-plant` AI contract | PASS | Fixtures reject confidence claims. No live model call was made |
| Profile photo, plant photo, Google sign-in | NOT IMPLEMENTED | Intentional |
| EAS / store build | NOT IMPLEMENTED | `eas.json` has no project id. No paid build was run |
| Docker integration (`npm run test:integration`) | BLOCKED | `docker` is not on PATH |
| Emulator flows | NOT TESTED | `adb devices` showed no device. No second Expo server was started |

## Bug list

### P0 — scan delete could follow a stored path outside the owner’s folder

- **Severity:** P0 (security). New forges are blocked because scans are server-written, but a row created before that change could still store another user’s object path. `delete-scan` passed that path to Storage `remove`.
- **Root cause:** The handler trusted `scans.storage_path` after checking only `user_id`.
- **Files:** `supabase/functions/delete-scan/index.ts`, `supabase/functions/_shared/paths.ts`, `supabase/functions/_shared/storageCleanup.ts`
- **Fix:** Delete the object only when the path is under that user’s UUID folder and every segment is a safe name. Any other path is left in place and the scan row is still redacted. Account image cleanup refuses a non-UUID prefix and does not follow `.` or `..`.
- **Verification:** `tests/security.paths.test.ts`. Deno type-check passed. Not deployed.

### P1 — history search treated `.` as filter syntax

- **Severity:** P1. A search such as `leaf.spot` was interpolated into a PostgREST `or` filter. A period is reserved, so the request could fail or change meaning. Row Level Security still limited rows to the signed-in user.
- **Root cause:** `listScansPage` built `column.ilike.%term%` without quoting the value.
- **Files:** `src/services/scans.ts`, `tests/utils.test.ts`
- **Fix:** `scanSearchFilter` quotes the value after the existing character cleanup.
- **Verification:** Jest assertion for `leaf.spot` and for a term that also contains commas and parentheses.

### P1 — one bad offline draft blocked the queue

- **Severity:** P1. `PROMPT_REJECTED`, a rejected image, or a deleted plant stopped the loop and was retried on every reconnect, uploading again and consuming rate limit. Later drafts waited.
- **Root cause:** `useOfflineSync` treated every non-AI error as “stop and retry later”.
- **Files:** `src/hooks/useOfflineSync.ts`, `src/services/offlineSyncPolicy.ts`, `src/services/offline.ts`, `src/services/scans.ts`, `app/(tabs)/history.tsx`
- **Fix:** Permanent failures stay in the draft list with an existing translated error and the queue continues. A missing plant is tried once without the link. AI failures still drop the draft because a scan row exists. Uploads that never become a scan (`IMAGE_NOT_FOUND`, `UNAUTHORIZED`, `INVALID_JSON`, and the codes already listed) are removed from storage.
- **Verification:** `tests/offline.sync.test.ts`, `tests/offline.queue.test.ts`. On-device sync: NOT TESTED.

### P1 — cached analysis was returned without a schema check

- **Severity:** P1. A completed scan returned `scan_results.payload` as stored. An extra field such as a confidence score would be included. The app schema strips unknown fields before display; the function itself did not.
- **Root cause:** The idempotent cache path did not call `analyzePlantResponseSchema`.
- **Files:** `supabase/functions/analyze-plant/handler.ts`, `supabase/functions/tests/analyze-plant-handler_test.ts`
- **Fix:** Parse before returning `cached: true`. Unexpected fields are dropped. A payload that does not validate is not returned; the image is analyzed again. Log lines include schema paths only.
- **Verification:** Two new Deno tests passed (72 total).

### P1 — rate-limit check failed open

- **Severity:** P1. If `check_and_increment_usage` returned no boolean `allowed`, the request continued.
- **Root cause:** `enforceRateLimit` only rejected `allowed === false`.
- **Files:** `supabase/functions/_shared/rateLimit.ts`, `supabase/functions/_shared/usageDecision.ts`, `tests/security.paths.test.ts`
- **Fix:** Anything other than boolean `true` is a 500. A normal `allowed: false` is still 429.
- **Verification:** Jest cases for `true`, `false`, empty, and a string. The SQL function itself is unchanged and still covered by `npm run test:db`.

### P1 — new chat was saved before the model replied

- **Severity:** P1. An AI error left an empty conversation.
- **Root cause:** `agricultural-assistant` inserted the conversation, then called the model.
- **Files:** `supabase/functions/agricultural-assistant/index.ts`
- **Fix:** For a new chat, insert the conversation only after a reply exists. An existing conversation is still checked under RLS before the model is called.
- **Verification:** `npm run typecheck:edge` passed. No live function call.

### P1 — account deletion left other devices’ refresh tokens

- **Severity:** P1. `auth.admin.deleteUser` removes the user. Refresh tokens on other phones were not explicitly revoked first.
- **Root cause:** `delete-account` deleted rows and the auth user without `signOut` global.
- **Files:** `supabase/functions/delete-account/index.ts`
- **Fix:** After the row cleanup and before `deleteUser`, revoke refresh tokens with the caller’s JWT (`signOut` global). A sign-out failure is logged with `describeError` and deletion still proceeds. Access tokens already issued cannot be invalidated by this API; they expire on their own. The profile is removed with the auth user, and plant/scan rows reference that profile, so those tokens cannot read or create data after deletion succeeds.
- **Verification:** Deno type-check. Not called against a live project. Device delete-account: NOT TESTED.

### Logging

Catch paths in `delete-scan`, `delete-account`, `analyze-plant` (`store.ts` and the AI catch) now log through `describeError` (name and message, 300 characters, no stack).

## Commands and results

| Command | Result |
| --- | --- |
| `npm run typecheck` | Exit 0. No errors |
| `npm run lint` | Exit 0. No errors or warnings printed |
| `npm test -- --ci --maxWorkers=2` | Exit 0. 33 suites, 234 tests, 0 failed |
| `npm run test:db` | Exit 0. 2 suites, 115 tests, 0 failed (PGlite, no Docker) |
| `npm run typecheck:edge` | Exit 0. `deno check` of all four functions and their tests |
| `npm run test:edge` | Exit 0. 72 passed, 0 failed (mocked AI, no provider key used) |
| `npx expo-doctor` | Exit 0. 20/20 checks passed |
| `npx expo install --check` | Exit 0. “Dependencies are up to date” |
| `npm audit` | Exit 1. 22 moderate, 0 high, 0 critical. Not modified. See below |
| `npm run test:integration` | Not run. `docker` is not recognized |
| `adb devices -l` | “List of devices attached” and no device. SDK `platform-tools\adb.exe` |
| `npx expo export -p android --output-dir <temp>` | Exit 0. One Hermes bundle, about 6.5 MB, 2013 modules. Temp directory deleted |

`npm audit` roots are transitive: `minimatch` (GHSA-g3hv-75wg-m249, moderate) and `glob` (GHSA-3g3m-2fjr-6pw4, moderate), pulled in by Expo fingerprint tooling and Jest 30. The suggested fixes downgrade `expo` to 52.0.49 or `jest` to 29.7.0. Those downgrades were not applied. `npm audit fix --force` was not run.

Secret-pattern scan of the Hermes bundle: `service_role`, `OPENAI_API_KEY`, and `GEMINI_API_KEY` did not occur. The byte sequences `sk-` and `sb_secret_` occurred inside bundled library bytecode, not as a standalone key assignment. The export directory was deleted. Environment values were not printed.

## Production readiness

Not ready to treat the live project as matching this repo.

The owner must approve and run these. They were not run here:

```powershell
npx supabase migration list
npx supabase db push
npx supabase functions deploy analyze-plant agricultural-assistant delete-scan delete-account
```

Pending migrations: `20260101000005_app_fields.sql` and `20261118174606_security_hardening_2.sql`. Do not reset or delete production data. Optional `--include-seed` only upserts the disease library.

After deploy, confirm each function without a token returns `401` and `"code":"UNAUTHORIZED"`. In Authentication → URL Configuration add `agrivision://**` and, for Expo Go only, the `exp://…/--/**` address from `npm start`. Email confirmations and the minimum password length of 8 must stay on. Remove `storage` from exposed API schemas if it is still listed.

Still required before a store release, and not done in this pass:

- A signed-in scan on a phone (camera → upload → `analyze-plant` → result with no confidence figure, demo banner only when demo mode is on).
- Email confirmation and password reset opened on the same device that requested them.
- A reminder that actually fires, and the denied-permission message.
- Delete account on a device, including a second confirmation.
- Privacy policy and terms reviewed by the owner (`legal.*` in the locale files). They are drafts.
- `npm run test:integration` after Docker Desktop is installed.
- EAS project setup. Do not start a paid build without approval: `npx eas-cli@latest build --platform android --profile preview`.

Left as-is (P2, not a broken core flow):

- `expo-camera` is still a dependency and an `app.json` plugin, but no screen imports `CameraView`. Capture uses `expo-image-picker`. Android `RECORD_AUDIO` is blocked. The iOS microphone purpose string is still present.
- `npm audit` moderate findings above.
- Disease library text is English only.
- Web `Alert.alert` does not confirm sign-out or delete (known, mobile uses the system dialog).
- No CI workflow.

Profile photo, a separate plant photo, and Google sign-in remain NOT IMPLEMENTED.
