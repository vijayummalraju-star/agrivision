# AgriVision AI — independent audit

> **Historical report from November 2026.** Parts are out of date (for example, Google sign-in, profile photos and CI now exist). See the README and `docs/` for the current state.

Date: 19 Nov 2026. Machine: Windows, PowerShell, repo `C:\Users\yashwitha\agri`.
This pass read the source and re-ran the checks below. It did not treat the previous write-up in this file as evidence. It did not commit, push, deploy, or write to a live database.

No confidence percentage is claimed for the product. Status words are only: PASS, FAIL, FIXED, PARTIAL, BLOCKED, NOT TESTED, NOT IMPLEMENTED.

PASS means the current code and the automated test that covers it succeeded in this pass. It does not mean a phone or the live Supabase project was exercised.

## Executive summary

TypeScript, ESLint, Jest, PGlite, Edge type-check, and Deno tests passed after the three code fixes in this pass. `expo-doctor` is 20/20. `npx expo install --check` reports dependencies up to date. An Android JavaScript bundle exported (2013 modules, one 6.5 MB Hermes file) and the export directory was deleted after a string scan.

Three defects were confirmed in the current tree and fixed here:

1. Signup, resend, and password-reset emails rewrote every non-`exp` / non-`agrivision` URL to `agrivision://`, including a public `https://` origin.
2. `analyze-plant` incremented the hourly allowance before deciding the request was only a cached result, an in-progress scan, a missing plant, or a file that is not an image.
3. A new assistant chat could still be left empty when the model replied and the message insert then failed.

The live project was not queried. Docker is not installed. `adb devices` listed no emulator or phone. Email links, a signed-in camera scan, a firing reminder, and delete-account were not run on a device. Those remain NOT TESTED. The app is not ready to treat production as matching this repo.

## Fixes in this pass

### Email links kept a public web origin

- **Severity:** P1. `emailRedirectUrl` returned `agrivision://…` for every URL whose scheme was not `exp`, `exps`, or `agrivision`. `Linking.createURL` on web, and a universal link, is `http:` or `https:`. A deployed origin would have been replaced with a custom scheme the browser cannot open. Loopback `http://127.0.0.1` and `https://localhost` were already replaced, and that part is still correct.
- **Files:** `src/utils/authLinks.ts`, `src/services/auth.ts`, `tests/authLinks.test.ts`
- **Fix:** `http` and `https` are kept when the host is not loopback (`localhost`, `127.0.0.1`, `::1`, `0.0.0.0`). Loopback web and Expo Go URLs still become `agrivision://`.
- **Verification:** Jest `emailRedirectUrl` cases, including `https://agrivision.example/login` and `http://192.168.1.20:8081/reset-password`. Full Jest run: 243 passed.

### Cached and rejected scans no longer spend the rate limit

- **Severity:** P1. `enforceRateLimit` ran before the cache, in-progress, plant, and image checks. A second request for a finished scan incremented usage. A user already over the limit received 429 instead of the saved result. A double-tap on a scan that is still processing could receive 429 instead of 409. A missing plant or a non-image also consumed a slot and did not call the model.
- **Files:** `supabase/functions/analyze-plant/handler.ts`, `supabase/functions/tests/analyze-plant-handler_test.ts`
- **Fix:** The allowance is incremented only after those checks, immediately before the scan is marked processing and the model is called. A normal over-limit request is still 429 and creates no scan row.
- **Verification:** Deno tests, including “repeating the same request” (`rateLimitCalls.length === 1`) and “a cached result is returned when the user is already over the rate limit”. `npm run test:edge`: 74 passed, 0 failed.

### A failed message insert removes the chat it just created

- **Severity:** P1. The conversation row was created only after the model replied, but if `chat_messages` insert then failed, that new empty conversation stayed.
- **Files:** `supabase/functions/agricultural-assistant/index.ts`
- **Fix:** If this request created the conversation and the message insert fails, that conversation is deleted for the same user. A rollback error is logged with `describeError` and the original insert error is still returned. An existing conversation is not deleted.
- **Verification:** `npm run typecheck:edge` passed. There is no Deno test that simulates a failed message insert. This path was not called against a live function.

## Feature status

| Area | Status | Evidence in this pass |
| --- | --- | --- |
| Auth screens, route guard, PKCE-only links | PASS | `tests/authLinks.test.ts` is in the Jest run (243 passed). `createSessionFromLink` exchanges only a query `code`. `access_token`, `refresh_token`, and `token_hash` are ignored. Device email open: NOT TESTED |
| Email redirect for a public `http(s)` origin | FIXED | Jest cases above. Loopback web (`expo start --web` on localhost) still uses `agrivision://` so a phone can open it. That localhost web flow was not opened in a browser |
| i18n en/te/hi key parity | PASS | `tests/i18n.locales.test.ts` is part of the passing Jest run |
| Demo mode labelled; UI contract has no confidence field | PASS | Result rendering reads `analyzePlantResponseSchema`. Deno fixtures reject a confidence claim. Demo banner is rendered only when `EXPO_PUBLIC_DEMO_MODE` is true. No live model call |
| Scan capture, preview, analyse, result | PARTIAL | Handler tests and Jest scan tests passed. Real signed-in camera scan: NOT TESTED |
| Image validation, compression, private bucket path | PASS | Path ownership tests passed inside Jest. Upload path is `{userId}/{unique}_scan.jpg`. Client re-encodes to JPEG. Device upload: NOT TESTED |
| History search | PASS | `scanSearchFilter` quotes the value. Covered by `tests/utils.test.ts` in the passing Jest run. Not sent to a live PostgREST |
| Offline scan queue | PASS | `tests/offline.sync.test.ts` and `tests/offline.queue.test.ts` are in the passing Jest run. `useOfflineSync` keeps a permanent failure and continues. Device sync: NOT TESTED |
| Plants, disease library | PASS | Jest and PGlite (115). Live columns: NOT TESTED |
| Assistant | PARTIAL | Empty-conversation rollback is in the source. Type-check passed. No test forces a failed insert. Live function: NOT TESTED |
| Reminders | NOT TESTED | `nextOccurrence` is covered by `tests/reminders.test.ts` (Jest passed). No notification was fired on a device |
| Account deletion | PARTIAL | `delete-account` revokes refresh tokens with `signOut(jwt, "global")`, then `deleteUser`. Access tokens already issued still expire on their own. Not called on a device or a live project |
| Edge Functions auth, ownership, rate limit, errors | PASS | Deno 74 passed, mocked AI, no provider key used. Deployed copies: NOT TESTED |
| Database RLS and grants | PASS | PGlite, 115 tests. Live project: NOT TESTED |
| `analyze-plant` AI contract | PASS | Fixtures and handler tests. Cached payload is parsed with `analyzePlantResponseSchema` before it is returned. No live model call |
| Scan delete path ownership | PASS | Latest `delete_scan_cascade` (`20261118174606_security_hardening_2.sql`) does not delete `storage.objects` from the stored path. The Edge Function deletes an object only when `scanImageDeletion` says the path is under that user’s UUID folder. Jest `tests/security.paths.test.ts` passed. Not deployed |
| Rate limit fails closed | PASS | `usageAllowsRequest` returns null unless `allowed` is a boolean. Jest cases passed. The SQL function is covered by `npm run test:db` |
| Profile photo, plant photo, Google sign-in | NOT IMPLEMENTED | No screen or auth provider for them |
| EAS / store build | NOT IMPLEMENTED | `eas.json` has profiles and no project id. No paid build was run. The Android JS export is not a store build |
| Docker integration (`npm run test:integration`) | BLOCKED | `docker` is not recognized |
| Emulator and device flows | NOT TESTED | `adb devices -l` printed “List of devices attached” and no device |

## Previously reported issues, re-checked

These were in the previous text of this file. The conclusions below are from reading the current code and from the commands in this pass.

- **Scan delete following a stored path.** Closed in this repo. See the table row above. The older function body in `20260101000003_functions.sql` did delete by `storage_path`; later migrations replace that function. A database that has not applied `20261118174606_security_hardening_2.sql` would still have the old body. This pass did not inspect the live database.
- **History search and a period.** `sanitizeSearchTerm` leaves `.` in the text, and `scanSearchFilter` wraps it in quotes. Jest passed.
- **One bad offline draft blocking the queue.** `classifyOfflineScanError` returns `stop-retrying` for permanent client and request errors, `drop` for `AI_*`, and `retry-without-plant` once for `PLANT_NOT_FOUND`. The hook continues after `stop-retrying`. Jest passed. Not observed on a device.
- **Cached analysis without a schema check.** The completed-scan branch calls `analyzePlantResponseSchema.safeParse`. A failure is logged as schema paths only and the image is analyzed again. Deno tests passed. This pass also stopped that branch from consuming the rate limit.
- **Rate-limit check failing open.** `usageAllowsRequest` still treats a missing or non-boolean `allowed` as unusable, and `enforceRateLimit` throws. Jest and the SQL tests passed.
- **New chat saved before the model replied.** The insert is still after `completeChat`. This pass added a rollback when the following message insert fails.
- **Account deletion and other devices’ refresh tokens.** `admin.auth.admin.signOut(jwt, "global")` is called after row cleanup and before `deleteUser`. A sign-out failure is logged and deletion continues. Not executed live. Already-issued access tokens are not revoked by this API.

## Commands and results

| Command | Result |
| --- | --- |
| `npm run typecheck` | Exit 0 |
| `npm run lint` | Exit 0. No error or warning lines after the env-name load line |
| `npm test -- --ci --maxWorkers=2` | Exit 0. 33 suites, 243 tests, 0 failed. Jest also printed that a worker was force-exited. The suite result is still pass. `--detectOpenHandles` was not run |
| `npm run test:db` | Exit 0. 2 suites, 115 tests, 0 failed (PGlite) |
| `npm run typecheck:edge` | Exit 0 |
| `npm run test:edge` | Exit 0. 74 passed, 0 failed (33 AI-provider, 38 analyze-plant handler, 3 error helper) |
| `npx expo-doctor` | Exit 0. 20/20. The CLI installed `expo-doctor@1.21.8` for the run |
| `npx expo install --check` | Exit 0. “Dependencies are up to date” |
| `npm audit` JSON metadata | 22 moderate, 0 high, 0 critical. Not modified. See below |
| `npm run test:integration` | Not run. `docker` is not recognized |
| `adb devices -l` | “List of devices attached” and no device |
| `npx expo export -p android --output-dir <temp>` | Exit 0. 2013 modules, one Hermes bundle, 6.5 MB. Temp directory deleted |

`npm audit` roots are transitive: `minimatch` (moderate, glob amplification) and `glob` (moderate), pulled in by Expo fingerprint tooling and Jest 30. `npm audit fix --force` was not run. Downgrading `expo` or `jest` to clear them was not applied.

Secret-pattern scan of the Hermes bundle: the strings `service_role`, `OPENAI_API_KEY`, and `GEMINI_API_KEY` occurred 0 times. The export directory was deleted. Environment values were not printed.

## Production readiness

Not ready to treat a live project as matching this repo. This pass did not run `supabase migration list`, `db push`, or `functions deploy`.

Before production is expected to match the repo, the owner has to apply the migrations in `supabase/migrations` (without resetting data) and deploy `analyze-plant`, `agricultural-assistant`, `delete-scan`, and `delete-account`. After deploy, confirm each function without a token returns `401` and `"code":"UNAUTHORIZED"`. In Authentication → URL Configuration, `agrivision://**` must be allowed. A non-loopback web origin used for email links must be allowed too. Email confirmation and the minimum password length of 8 must stay on.

Still required before a store release, and not done in this pass:

- A signed-in scan on a phone (camera → upload → `analyze-plant` → result with no confidence figure, demo banner only when demo mode is on).
- Email confirmation and password reset opened on the same device that requested them.
- A reminder that actually fires, and the denied-permission message.
- Delete account on a device, including a second confirmation.
- Privacy policy and terms reviewed by the owner (`legal.*` in the locale files). They were not reviewed as legal text in this pass.
- `npm run test:integration` after Docker Desktop is installed.
- EAS project setup. Do not start a paid build without approval.

Left as-is:

- `expo-camera` is a dependency and an `app.json` plugin. No screen imports it. Capture uses `expo-image-picker`. Android `RECORD_AUDIO` is in `blockedPermissions`, and the camera plugin sets `recordAudioAndroid: false`. The iOS microphone purpose string is still present.
- `npm audit` moderate findings above.
- Disease library text is English only.
- Web `Alert.alert` does not confirm sign-out or delete. Mobile uses the system dialog.
- No CI workflow.
- Jest force-exited a worker after the suite passed. The open handle was not identified.

Profile photo, a separate plant photo, and Google sign-in remain NOT IMPLEMENTED.
